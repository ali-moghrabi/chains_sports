import { Controller, Get, UseGuards } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import type { Model } from 'mongoose';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { AuthGuard, CurrentUser } from '../src/features/auth/auth.guard.js';
import { AuthModule } from '../src/features/auth/auth.module.js';
import type { AuthUser } from '../src/features/auth/auth.service.js';
import { Session } from '../src/features/auth/schemas/session.schema.js';
import { User } from '../src/features/auth/schemas/user.schema.js';

// Stands in for a future feature, such as orders, that needs a signed-in user.
@Controller('members-only')
class MembersOnlyController {
  @Get()
  @UseGuards(AuthGuard)
  read(@CurrentUser() user: AuthUser) {
    return { email: user.email };
  }
}

// Runs against the database in .env. Every account it makes uses this domain and is deleted.
const DOMAIN = `${randomUUID()}.test.example.com`;
const password = 'hold-the-cross';
const newEmail = () => `${randomUUID()}@${DOMAIN}`;

let app: NestExpressApplication;
let users: Model<User>;
let sessions: Model<Session>;
// Each test gets its own visitor address, so tests don't share the attempt limit.
let address = 0;
const call = (method: 'get' | 'post', path: string) =>
  request(app.getHttpServer())[method](`/api${path}`).set('X-Forwarded-For', `203.0.113.${address}`);
const signup = (email: string) => call('post', '/auth/signup').send({ name: 'Rami', email, password });
const cookieOf = (response: request.Response) => {
  const header = (response.headers['set-cookie'] as unknown as string[])[0];
  return { header, pair: header.split(';')[0] };
};

beforeAll(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule, AuthModule],
    controllers: [MembersOnlyController],
  }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  users = app.get(getModelToken(User.name));
  sessions = app.get(getModelToken(Session.name));
});
beforeEach(() => void address++);
afterAll(async () => {
  const made = await users.find({ email: { $regex: `@${DOMAIN}$` } }).distinct('_id');
  await sessions.deleteMany({ user: { $in: made } });
  await users.deleteMany({ _id: { $in: made } });
  await app?.close();
});

describe('sign-up', () => {
  it('creates the account, signs in, and never returns the password', async () => {
    const email = newEmail();
    const response = await signup(`  ${email.toUpperCase()} `).expect(201);
    expect(response.body).toEqual({ user: { id: expect.any(String), name: 'Rami', email, role: 'customer' } });
    expect(cookieOf(response).header).toMatch(/HttpOnly; SameSite=Lax/);

    const stored = await users.findOne({ email }).select('+passwordHash').orFail();
    expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
    const me = await call('get', '/auth/me').set('Cookie', cookieOf(response).pair).expect(200);
    expect(me.body.user.email).toBe(email);
  });

  it('allows one account per email, even when two requests race', async () => {
    const email = newEmail();
    const results = await Promise.all([signup(email), signup(email.toUpperCase())]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it.each([
    ['a blank name', { name: '  ' }],
    ['a bad email', { email: 'nope' }],
    ['a short password', { password: '1234567' }],
    ['a role of their own choice', { role: 'admin' }],
    ['a non-text email', { email: { $ne: null } }],
  ])('rejects %s', async (_, change) => {
    await call('post', '/auth/signup')
      .send({ name: 'Rami', email: newEmail(), password, ...change })
      .expect(400);
  });
});

describe('login', () => {
  it('gives the same answer for a wrong password and an unknown email', async () => {
    const email = newEmail();
    await signup(email);
    const wrong = await call('post', '/auth/login').send({ email, password: 'wrong-password' }).expect(401);
    const unknown = await call('post', '/auth/login').send({ email: newEmail(), password }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.headers['set-cookie']).toBeUndefined();
  });

  it('keeps the cookie after the browser closes only with "remember"', async () => {
    const email = newEmail();
    await signup(email);
    const brief = await call('post', '/auth/login').send({ email, password }).expect(200);
    const kept = await call('post', '/auth/login').send({ email, password, remember: true }).expect(200);
    expect(cookieOf(brief).header).not.toMatch(/Expires/);
    const expires = Date.parse(/Expires=([^;]+)/.exec(cookieOf(kept).header)![1]);
    expect((expires - Date.now()) / 86_400_000).toBeCloseTo(30, 1);
  });

  it('blocks repeated guesses at one account from different addresses', async () => {
    const email = newEmail();
    for (let i = 0; i < 10; i++) {
      address++;
      await call('post', '/auth/login').send({ email, password }).expect(401);
    }
    address++;
    await call('post', '/auth/login').send({ email, password }).expect(429);
    await call('post', '/auth/login').send({ email: newEmail(), password }).expect(401);
  });
});

describe('sessions', () => {
  it('ends on the server at logout, so a copied cookie stops working', async () => {
    const cookie = cookieOf(await signup(newEmail())).pair;
    await call('get', '/members-only').set('Cookie', cookie).expect(200);
    await call('post', '/auth/logout').set('Cookie', cookie).expect(204);
    await call('get', '/members-only').set('Cookie', cookie).expect(401);
    expect((await call('get', '/auth/me').set('Cookie', cookie)).body).toEqual({ user: null });
  });

  it('stops working once expired', async () => {
    const response = await signup(newEmail());
    await sessions.updateMany({ user: response.body.user.id }, { expiresAt: new Date(Date.now() - 1000) });
    await call('get', '/members-only').set('Cookie', cookieOf(response).pair).expect(401);
  });

  it('treats guests and forged cookies as signed out', async () => {
    const [name, token] = cookieOf(await signup(newEmail())).pair.split('=');
    const [, body] = token.split('.');
    const unsigned = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${body}.`;
    for (const cookie of ['', `${name}=junk`, `${name}=${unsigned}`, `${name}=${token.slice(0, -4)}AAAA`]) {
      await call('get', '/members-only').set('Cookie', cookie).expect(401);
    }
    await call('post', '/auth/logout').expect(204);
  });
});

describe('server settings', () => {
  it('sends security headers and hides the framework', async () => {
    const { headers } = await call('get', '/auth/me').expect(200);
    expect(headers['content-security-policy']).toBe("default-src 'none';frame-ancestors 'none'");
    expect(headers['x-powered-by']).toBeUndefined();
  });

  it('refuses oversized requests', async () => {
    await call('post', '/auth/login').send({ email: 'a'.repeat(200_000), password }).expect(413);
  });
});
