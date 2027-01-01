import type { ConfigService } from '@nestjs/config';
import type { Model } from 'mongoose';
import { createTransport } from 'nodemailer';
import { type Env, validateEnv } from '../src/config/env.js';
import type { EmailStatus } from '../src/features/email/email.schema.js';
import { EmailService } from '../src/features/email/email.service.js';

vi.mock('nodemailer', () => ({ createTransport: vi.fn() }));

// No email leaves and no database is needed: this pretends to be Gmail.
const REQUIRED = { MONGODB_URI: 'mongodb://x/y', JWT_SECRET: 'j'.repeat(32), ORDERS_SECRET: 'o'.repeat(32) };
const GMAIL = { GMAIL_USER: 'store@gmail.com', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop' };
const EMAIL = { to: 'maya@example.com', subject: 'Hello', html: '<p>Hi</p>', text: 'Hi' };

const sendMail = vi.fn();
function service(raw: object) {
  const env = validateEnv({ ...REQUIRED, ...raw });
  const config = { get: (name: keyof Env) => env[name] } as unknown as ConfigService<Env, true>;
  return new EmailService(config, {} as Model<EmailStatus>);
}
beforeEach(() => {
  sendMail.mockReset().mockResolvedValue({});
  vi.mocked(createTransport).mockReset().mockReturnValue({ sendMail } as never);
});
afterEach(() => vi.restoreAllMocks());

it('sends from the Gmail account', async () => {
  const email = service(GMAIL);
  await email.send(EMAIL);
  expect(vi.mocked(createTransport).mock.calls[0][0]).toMatchObject({
    secure: true,
    auth: { user: 'store@gmail.com', pass: 'abcdefghijklmnop' },
  });
  expect(sendMail).toHaveBeenCalledWith({ from: { name: 'Chains Sports', address: 'store@gmail.com' }, ...EMAIL });
  expect(email.address).toBe('store@gmail.com');
});

it('has no address until both values are filled in, and still starts with old Brevo lines', async () => {
  for (const half of [{}, { GMAIL_USER: 'store@gmail.com' }, { BREVO_API_KEY: 'xkeysib-old', EMAIL_FROM: 'a@example.com' }]) {
    expect(service(half).address).toBeNull();
    await expect(service(half).send(EMAIL)).rejects.toThrow('GMAIL_USER');
  }
});

it('refuses the account’s own password at startup', () => {
  expect(() => service({ ...GMAIL, GMAIL_APP_PASSWORD: 'MyPassword123!' })).toThrow('app password');
});

// What nodemailer really throws in each case.
it.each([
  ['a refused login', { code: 'EAUTH', responseCode: 535, response: '535 5.7.8 bad' }, 'refused the login', false],
  ['too many logins', { code: 'EAUTH', responseCode: 454, response: '454 4.7.0 many' }, 'Try again later', true],
  ['the daily limit', { code: 'EMESSAGE', responseCode: 550, response: '550 5.4.5 Daily limit' }, 'limit is reached', false],
  ['a blocked port', { code: 'ETIMEDOUT', command: 'CONN', message: 'Connection timeout' }, 'Render', true],
  ['silence after sending', { code: 'ETIMEDOUT', command: 'CONN', message: 'Timeout' }, 'broke off', false],
])('explains %s, and only tries again when that is safe', async (_, error, words, again) => {
  sendMail.mockRejectedValue(Object.assign(new Error(), error));
  const failure = await service(GMAIL).send(EMAIL).catch((caught: unknown) => caught);
  expect(failure).toMatchObject({ message: expect.stringContaining(words), again });
});
