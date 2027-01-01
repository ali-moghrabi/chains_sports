import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Model } from 'mongoose';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { AdminService } from '../src/features/admin/admin.service.js';
import { Session } from '../src/features/auth/schemas/session.schema.js';
import { User } from '../src/features/auth/schemas/user.schema.js';
import { EmailStatus } from '../src/features/email/email.schema.js';
import { EmailService } from '../src/features/email/email.service.js';
import { Settings } from '../src/features/settings/schemas/settings.schema.js';

const sendMail = vi.hoisted(() => vi.fn());
vi.mock('nodemailer', () => ({ createTransport: () => ({ sendMail }) }));

// Runs against the database in .env. It puts the real settings back at the end.
const TAG = `t${randomUUID().slice(0, 8)}`;
const GOOD = {
  whatsapp: '03 123 456',
  emailOnConfirm: true,
  emailOnCancel: false,
  ordersOpen: true,
  closedMessage: ' Back soon ',
  minOrder: 2000,
};
const EMAIL = { to: 'maya@example.com', subject: 'Hello', html: '<p>Hi</p>' };

let app: NestExpressApplication;
let users: Model<User>;
let settings: Model<Settings>;
let status: Model<EmailStatus>;
let before: [Settings | null, EmailStatus | null];
let admin: string;
let shopper: string;
let address = 0;

const call = (method: 'get' | 'post' | 'put', path: string, cookie = '') =>
  request(app.getHttpServer())
    [method](`/api${path}`)
    .set('X-Forwarded-For', `198.51.100.${address}`)
    .set('Cookie', cookie);

async function person(role: 'customer' | 'admin') {
  const response = await call('post', '/auth/signup')
    .send({ name: TAG, email: `${randomUUID()}@${TAG}.example.com`, password: 'hold-the-cross' })
    .expect(201);
  if (role === 'admin') await users.updateOne({ _id: response.body.user.id }, { role });
  return (response.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
}

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  users = app.get(getModelToken(User.name));
  settings = app.get(getModelToken(Settings.name));
  status = app.get(getModelToken(EmailStatus.name));
  before = [await settings.findById('store').lean(), await status.findById('store').lean()];
  [shopper, admin] = [await person('customer'), await person('admin')];
});
beforeEach(async () => {
  address++;
  sendMail.mockReset().mockResolvedValue({});
  vi.spyOn(app.get(AdminService), 'isUnlocked').mockResolvedValue(true);
  await settings.deleteMany({});
  await status.deleteMany({});
});
afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await settings.deleteMany({});
  await status.deleteMany({});
  if (before[0]) await settings.collection.insertOne(before[0] as never);
  if (before[1]) await status.collection.insertOne(before[1] as never);
  const mine = await users.find({ name: TAG }).distinct('_id');
  await app.get<Model<Session>>(getModelToken(Session.name)).deleteMany({ user: { $in: mine } });
  await users.deleteMany({ _id: { $in: mine } });
  await app?.close();
});

describe('settings', () => {
  it('starts with the store’s own number and open for orders', async () => {
    expect((await call('get', '/settings').expect(200)).body).toEqual({
      whatsapp: '+96171262186',
      ordersOpen: true,
      closedMessage: '',
      minOrder: 0,
    });
  });

  it('is for admins only, and the store never sees the email switches', async () => {
    for (const cookie of ['', shopper]) {
      const code = cookie ? 403 : 401;
      await call('get', '/admin/settings', cookie).expect(code);
      await call('put', '/admin/settings', cookie).send(GOOD).expect(code);
      await call('post', '/admin/settings/test-email', cookie).expect(code);
    }
    await call('put', '/admin/settings', admin).send(GOOD).expect(200);
    const seen = await call('get', '/settings').expect(200);
    expect(seen.body).toEqual({ whatsapp: '+9613123456', ordersOpen: true, closedMessage: 'Back soon', minOrder: 2000 });
  });

  it('saves clean values', async () => {
    const saved = (await call('put', '/admin/settings', admin).send(GOOD).expect(200)).body.settings;
    expect(saved).toMatchObject({ whatsapp: '+9613123456', emailOnCancel: false });
    expect((await call('get', '/admin/settings', admin).expect(200)).body).toEqual({
      settings: saved,
      emailAddress: 'store@example.com',
      emailProblem: null,
    });
  });

  it.each([
    ['whatsapp', 'call me'],
    ['orderEmails', ['a@example.com']],
    ['minOrder', -1],
    ['minOrder', 10.5],
    ['ordersOpen', 'yes'],
    ['closedMessage', 'x'.repeat(201)],
    ['changedBy', 'someone'],
  ])('refuses %s = %j', async (name, value) => {
    await call('put', '/admin/settings', admin).send({ ...GOOD, [name]: value }).expect(400);
  });
});

describe('emails', () => {
  it('sends a test to the store’s own address', async () => {
    await call('post', '/admin/settings/test-email', admin).expect(204);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0]).toMatchObject({ from: { address: 'store@example.com' }, to: 'store@example.com' });
  });

  it('says what is wrong when Gmail refuses', async () => {
    sendMail.mockRejectedValue(Object.assign(new Error(), { code: 'EAUTH', responseCode: 535 }));
    const response = await call('post', '/admin/settings/test-email', admin).expect(424);
    expect(response.body.message).toContain('app password');
  });

  it('shows the last failure in the dashboard until a test goes out', async () => {
    const email = app.get(EmailService);
    sendMail.mockRejectedValueOnce(Object.assign(new Error(), { responseCode: 550, response: '550 No such user' }));
    await email.sendLater(EMAIL);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect((await call('get', '/admin/settings', admin)).body.emailProblem.text).toContain('No such user');
    await call('post', '/admin/settings/test-email', admin).expect(204);
    expect((await call('get', '/admin/settings', admin)).body.emailProblem).toBeNull();
  });
});
