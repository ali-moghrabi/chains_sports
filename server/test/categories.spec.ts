import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Model } from 'mongoose';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { AdminService } from '../src/features/admin/admin.service.js';
import { AuthService } from '../src/features/auth/auth.service.js';
import type { AdminCategory, StoreCategory } from '../src/features/categories/categories.service.js';
import { Category } from '../src/features/categories/schemas/category.schema.js';

// Runs against the database in .env. Every category it makes has this word in its name and is deleted.
const TAG = `t${randomUUID().slice(0, 8)}`;

let app: NestExpressApplication;
let categories: Model<Category>;

const http = () => request(app.getHttpServer());
const save = (name: string, more: object = {}) => ({ name: `${TAG} ${name}`, visible: true, ...more });
const post = (body: object) => http().post('/api/admin/categories').send(body);
const put = (id: string, body: object) => http().put(`/api/admin/categories/${id}`).send(body);
const add = async (name: string, more?: object): Promise<AdminCategory> =>
  (await post(save(name, more)).expect(201)).body.category;
const listed = async (): Promise<AdminCategory[]> =>
  (await http().get('/api/admin/categories').expect(200)).body.categories.filter((c: AdminCategory) => c.name.startsWith(TAG));
const inStore = async (): Promise<StoreCategory[]> =>
  (await http().get('/api/categories').expect(200)).body.categories.filter((c: StoreCategory) => c.name.startsWith(TAG));

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  categories = app.get(getModelToken(Category.name));
});
beforeEach(() => {
  // admin.spec.ts tests the real login and code. Here every request comes from an open dashboard.
  const user = { id: '0123456789abcdef01234567', name: 'Rami', email: 'rami@example.com', role: 'admin' as const };
  vi.spyOn(app.get(AuthService), 'getSession').mockResolvedValue({ id: 'login', user });
  vi.spyOn(app.get(AdminService), 'isUnlocked').mockResolvedValue(true);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await categories.deleteMany({ name: { $regex: `^${TAG}` } });
});
afterAll(() => app?.close());

it('keeps guests out of every admin route, and lets them read the store list', async () => {
  const { id } = await add('Grips');
  vi.restoreAllMocks();
  await http().get('/api/admin/categories').expect(401);
  await post(save('Rings')).expect(401);
  await http().put('/api/admin/categories/order').send({ ids: [id] }).expect(401);
  await put(id, save('Rings')).expect(401);
  await http().delete(`/api/admin/categories/${id}`).expect(401);
  expect(await inStore()).toHaveLength(1);
});

describe('web addresses', () => {
  it('makes one from the name, and keeps it when the name changes', async () => {
    const made = await add('  Grips &  Coach’s Straps ');
    expect(made).toMatchObject({ name: `${TAG} Grips & Coach’s Straps`, slug: `${TAG}-grips-coachs-straps` });
    const { body } = await put(made.id, save('Hand gear', { slug: made.slug })).expect(200);
    expect(body.category).toMatchObject({ name: `${TAG} Hand gear`, slug: made.slug });
  });

  it('finds a free one when the same name is used in another place', async () => {
    const girls = await add('Girls');
    const first = await add('Leotards');
    const second = await add('Leotards', { parent: girls.id });
    expect(second.slug).toBe(`${girls.slug}-${first.slug}`);
    // Saving it again without an address must not count its own address as taken.
    const { body } = await put(second.id, save('Leotards', { parent: girls.id })).expect(200);
    expect(body.category.slug).toBe(second.slug);
  });

  it('refuses one that is taken or badly written', async () => {
    const { slug } = await add('Grips');
    expect((await post(save('Rings', { slug })).expect(409)).body.message).toMatch(/web address/);
    for (const bad of ['a b', '../admin', 'a--b', '-a', 'é']) await post(save('Rings', { slug: bad })).expect(400);
  });

  it('asks for one when the name has no English letters', async () => {
    const { body } = await post({ name: 'قفازات', visible: true }).expect(400);
    expect(body.message).toMatch(/English letters/);
  });
});

it('refuses bad input', async () => {
  for (const body of [{}, save('Rings', { visible: 'yes' }), save('Rings', { position: 3 }), { name: ' ', visible: true }, { name: { $ne: 1 }, visible: true }]) {
    await post(body).expect(400);
  }
  await put('nonsense', save('Rings')).expect(400);
  await put('0123456789abcdef01234567', save('Rings')).expect(404);
  await http().delete('/api/admin/categories/0123456789abcdef01234567').expect(404);
});

it('refuses the same name twice in one place, even sent together', async () => {
  const results = await Promise.all([
    post(save('Grips', { slug: `${TAG}-a` })),
    post({ name: `${TAG} GRIPS`, visible: true, slug: `${TAG}-b` }),
  ]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
});

it('allows one level of subcategories', async () => {
  const main = await add('Clothing');
  const other = await add('Equipment');
  const sub = await add('Leotards', { parent: main.id });
  await post(save('Long sleeve', { parent: sub.id })).expect(400);
  await put(main.id, save('Clothing', { parent: other.id })).expect(409);
  await put(other.id, save('Equipment', { parent: other.id })).expect(400);
  await post(save('Rings', { parent: '0123456789abcdef01234567' })).expect(400);
});

it('keeps the chosen order, and puts new and moved ones last', async () => {
  const main = await add('Main');
  const [a, b, c] = [await add('A', { parent: main.id }), await add('B', { parent: main.id }), await add('C', { parent: main.id })];
  const names = async () => (await listed()).filter((x) => x.parent === main.id).map((x) => x.name.slice(-1)).join('');
  const order = (ids: string[]) => http().put('/api/admin/categories/order').send({ parent: main.id, ids });

  await order([c.id, a.id, b.id]).expect(204);
  expect(await names()).toBe('CAB');
  await put(c.id, save('C', { parent: main.id, slug: c.slug })).expect(200);
  expect(await names()).toBe('CAB');

  const d = await add('D');
  await put(d.id, save('D', { parent: main.id })).expect(200);
  expect(await names()).toBe('CABD');

  // A list from a page opened before D arrived would lose D's place.
  await order([a.id, b.id, c.id]).expect(409);
  await order([a.id, b.id, c.id, main.id]).expect(409);
  expect(await names()).toBe('CABD');
});

it('shows shoppers only visible categories, and nothing under a hidden one', async () => {
  const shown = await add('Clothing');
  const leotards = await add('Leotards', { parent: shown.id });
  await add('Coming soon', { parent: shown.id, visible: false });
  const hidden = await add('Hidden', { visible: false });
  await add('Under hidden', { parent: hidden.id });

  const { id, name, slug } = leotards;
  expect(await inStore()).toEqual([{ id: shown.id, name: shown.name, slug: shown.slug, children: [{ id, name, slug }] }]);
  expect(await listed()).toHaveLength(5);
});

it('deletes a category only once it has no subcategories', async () => {
  const main = await add('Clothing');
  const sub = await add('Leotards', { parent: main.id });
  await http().delete(`/api/admin/categories/${main.id}`).expect(409);
  await http().delete(`/api/admin/categories/${sub.id}`).expect(204);
  await http().delete(`/api/admin/categories/${main.id}`).expect(204);
  expect(await listed()).toEqual([]);
});
