import { Controller, Get } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Model } from 'mongoose';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { generate } from 'otplib';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { AdminMfa } from '../src/features/admin/schemas/admin-mfa.schema.js';
import { AdminSession } from '../src/features/admin/schemas/admin-session.schema.js';
import { Session } from '../src/features/auth/schemas/session.schema.js';
import { User } from '../src/features/auth/schemas/user.schema.js';

// Stands in for a future admin feature. It has no guard of its own on purpose.
@Controller('admin/products')
class ProductsController {
  @Get()
  list() {
    return { products: [] };
  }
}

// Runs against the database in .env. Every account it makes uses this domain and is deleted.
const DOMAIN = `${randomUUID()}.test.example.com`;
const password = 'hold-the-cross';

let app: NestExpressApplication;
let users: Model<User>;
let sessions: Model<Session>;
let mfa: Model<AdminMfa>;
let adminSessions: Model<AdminSession>;
let address = 0;

const call = (method: 'get' | 'post', path: string, cookie = '') =>
  request(app.getHttpServer())
    [method](`/api${path}`)
    .set('X-Forwarded-For', `198.51.100.${address}`)
    .set('Cookie', cookie);
const cookieOf = (response: request.Response) =>
  (response.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
const products = (cookie?: string) => call('get', '/admin/products', cookie);

const script = async (action: string, email: string) =>
  (await promisify(execFile)(process.execPath, ['scripts/admin.mjs', action, email], { env: process.env })).stdout;
const setupCodeIn = (output: string) => /Setup code:\s+(\S+)/.exec(output)![1];
/** The app's code now, or a number of 30-second steps away. */
const codeOf = (secret: string, steps = 0) =>
  generate({ secret, epoch: Math.floor(Date.now() / 1000) + steps * 30 });
const wrongCodeFor = async (secret: string) => {
  const near = await Promise.all([-2, -1, 0, 1, 2].map((steps) => codeOf(secret, steps)));
  return ['000000', '111111', '222222', '333333', '444444', '555555'].find((code) => !near.includes(code))!;
};

async function customer() {
  const email = `${randomUUID()}@${DOMAIN}`;
  const response = await call('post', '/auth/signup').send({ name: 'Rami', email, password }).expect(201);
  return { email, id: response.body.user.id as string, login: cookieOf(response) };
}

async function newAdmin() {
  const account = await customer();
  return { ...account, setupCode: setupCodeIn(await script('make', account.email)) };
}

/** An admin whose app is connected, using the code of the previous 30 seconds. */
async function connectedAdmin() {
  const account = await newAdmin();
  const { setupCode, login } = account;
  const { body } = await call('post', '/admin/mfa/setup', login).send({ setupCode }).expect(200);
  const secret = body.secret as string;
  const response = await call('post', '/admin/mfa/setup/finish', login)
    .send({ setupCode, code: await codeOf(secret, -1) })
    .expect(204);
  return { ...account, secret, uri: body.uri as string, open: `${login}; ${cookieOf(response)}`, response };
}

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule], controllers: [ProductsController] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  users = app.get(getModelToken(User.name));
  sessions = app.get(getModelToken(Session.name));
  mfa = app.get(getModelToken(AdminMfa.name));
  adminSessions = app.get(getModelToken(AdminSession.name));
});
beforeEach(() => void address++);
afterAll(async () => {
  const made = await users.find({ email: { $regex: `@${DOMAIN}$` } }).distinct('_id');
  await Promise.all([sessions, mfa, adminSessions].map((model) => (model as Model<unknown>).deleteMany({ user: { $in: made } })));
  await users.deleteMany({ _id: { $in: made } });
  await app?.close();
});

describe('who gets in', () => {
  it('refuses guests and customers on every admin route', async () => {
    const { login } = await customer();
    for (const [method, path] of [
      ['get', '/admin/products'],
      ['get', '/ADMIN/products'],
      ['get', '/admin/access'],
      ['post', '/admin/mfa/setup'],
      ['post', '/admin/mfa/setup/finish'],
      ['post', '/admin/unlock'],
      ['post', '/admin/lock'],
    ] as const) {
      await call(method, path).expect(401);
      await call(method, path, login).expect(403);
    }
  });

  it('refuses an admin who has only logged in with a password', async () => {
    const { login, setupCode } = await newAdmin();
    await products(login).expect(403);
    expect((await call('get', '/admin/access', login)).body).toMatchObject({ access: 'setup', user: { role: 'admin' } });
    // Knowing the setup code is not enough either, until a code from the app confirms it.
    await call('post', '/admin/mfa/setup', login).send({ setupCode }).expect(200);
    await products(login).expect(403);
  });

  it('opens after the authenticator app is connected', async () => {
    const { open, response, uri, email } = await connectedAdmin();
    await products(open).expect(200);
    expect((await call('get', '/admin/access', open)).body.access).toBe('open');
    expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly; SameSite=Lax/);
    expect(decodeURIComponent(uri)).toContain(`Chains Sports Admin:${email}`);
  });

  it('leaves the shop open to guests', async () => {
    await call('get', '/auth/me').expect(200);
  });
});

describe('connecting the app', () => {
  it('needs the setup code, so a stolen password cannot connect its own app', async () => {
    const { login, setupCode } = await newAdmin();
    await call('post', '/admin/mfa/setup', login).send({ setupCode: 'AAAA-AAAA-AAAA-AAAA' }).expect(400);
    await call('post', '/admin/mfa/setup', login).send({ setupCode: setupCode.toLowerCase().replaceAll('-', ' ') }).expect(200);
  });

  it('refuses an expired setup code, and one that was already used', async () => {
    const late = await newAdmin();
    await mfa.updateOne({ user: late.id }, { setupExpiresAt: new Date(Date.now() - 1000) });
    await call('post', '/admin/mfa/setup', late.login).send({ setupCode: late.setupCode }).expect(400);

    const { login, setupCode } = await connectedAdmin();
    await call('post', '/admin/mfa/setup', login).send({ setupCode }).expect(400);
  });

  it('stores neither the key nor the setup code as plain text', async () => {
    const { id, secret, setupCode } = await connectedAdmin();
    const waiting = await newAdmin();
    const stored = JSON.stringify(await mfa.find({ user: { $in: [id, waiting.id] } }).lean());
    for (const text of [secret, setupCode, waiting.setupCode, waiting.setupCode.replaceAll('-', '')]) {
      expect(stored).not.toContain(text);
    }
  });
});

describe('unlocking', () => {
  it('accepts each code once, even when two requests race', async () => {
    const { login, secret } = await connectedAdmin();
    const code = await codeOf(secret);
    const results = await Promise.all([1, 2].map(() => call('post', '/admin/unlock', login).send({ code })));
    expect(results.map((r) => r.status).sort()).toEqual([204, 400]);
    await call('post', '/admin/unlock', login).send({ code }).expect(400);
  });

  it('stops guessing after 5 wrong codes, even with the right one or all at once', async () => {
    const { id, login, secret } = await connectedAdmin();
    const wrong = await wrongCodeFor(secret);
    const results = await Promise.all(
      Array.from({ length: 12 }, () => call('post', '/admin/unlock', login).send({ code: wrong })),
    );
    expect(results.filter((r) => r.status === 400)).toHaveLength(5);
    expect(results.filter((r) => r.status === 429)).toHaveLength(7);
    await call('post', '/admin/unlock', login).send({ code: await codeOf(secret) }).expect(429);

    await mfa.updateOne({ user: id }, { attemptsResetAt: new Date(Date.now() - 1000) });
    await call('post', '/admin/unlock', login).send({ code: await codeOf(secret) }).expect(204);
  });

  it('rejects codes that are not 6 digits', async () => {
    const { login } = await connectedAdmin();
    for (const code of ['12345', 'abcdef', { $ne: null }, undefined]) {
      await call('post', '/admin/unlock', login).send({ code }).expect(400);
    }
  });
});

describe('when access ends', () => {
  it('ends when the dashboard is locked', async () => {
    const { open } = await connectedAdmin();
    await call('post', '/admin/lock', open).expect(204);
    await products(open).expect(403);
  });

  it('ends at logout', async () => {
    const { open } = await connectedAdmin();
    await call('post', '/auth/logout', open).expect(204);
    await products(open).expect(401);
  });

  it('ends after an hour without use, and after 8 hours', async () => {
    const { id, open } = await connectedAdmin();
    await adminSessions.updateOne({ user: id }, { lastUsedAt: new Date(Date.now() - 61 * 60_000) });
    await products(open).expect(403);
    await adminSessions.updateOne({ user: id }, { lastUsedAt: new Date(), expiresAt: new Date(Date.now() - 1000) });
    await products(open).expect(403);
  });

  it('does not carry over to another login or another admin', async () => {
    const first = await connectedAdmin();
    const second = await connectedAdmin();
    const adminCookie = first.open.split('; ')[1];
    await products(`${second.login}; ${adminCookie}`).expect(403);
    const again = await call('post', '/auth/login').send({ email: first.email, password }).expect(200);
    await products(`${cookieOf(again)}; ${adminCookie}`).expect(403);
  });
});

describe('the admin script', () => {
  it('takes admin access away at once', async () => {
    const { email, open } = await connectedAdmin();
    await script('remove', email);
    await products(open).expect(403);
    expect((await call('get', '/auth/me', open)).body.user.role).toBe('customer');
  });

  it('replaces a lost phone, and never by accident', async () => {
    const { email, open, login, secret } = await connectedAdmin();
    expect(await script('make', email)).toContain('already an admin');
    await products(open).expect(200);

    const setupCode = setupCodeIn(await script('reset', email));
    await products(open).expect(403);
    await call('post', '/admin/unlock', login).send({ code: await codeOf(secret) }).expect(400);
    await call('post', '/admin/mfa/setup', login).send({ setupCode }).expect(200);
  });

  it('explains an unknown email', async () => {
    await expect(script('make', `nobody@${DOMAIN}`)).rejects.toThrow(/Sign up on the website first/);
  });
});
