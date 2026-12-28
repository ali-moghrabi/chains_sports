import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Model } from 'mongoose';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { AdminService } from '../src/features/admin/admin.service.js';
import { AuthService } from '../src/features/auth/auth.service.js';
import { Category } from '../src/features/categories/schemas/category.schema.js';
import { PhotosService } from '../src/features/photos/photos.service.js';
import type { AdminProduct, ProductPage } from '../src/features/products/products.service.js';
import { Product } from '../src/features/products/schemas/product.schema.js';

// Runs against the database in .env. Everything it makes has this word in its name and is deleted.
const TAG = `t${randomUUID().slice(0, 8)}`;

let app: NestExpressApplication;
let categories: Model<Category>;
let products: Model<Product>;
let category: string;

const http = () => request(app.getHttpServer());
const body = (name: string, more: object = {}) => ({
  name: `${TAG} ${name}`,
  category,
  description: '',
  price: 2500,
  soldAs: 'piece',
  photos: [],
  colors: [],
  sizes: [],
  variants: [{}],
  sizeGuide: '',
  audiences: [],
  levels: [],
  apparatus: [],
  material: '',
  care: '',
  figCertified: false,
  featured: false,
  visible: true,
  ...more,
});
const post = (data: object) => http().post('/api/admin/products').send(data);
const put = (id: string, data: object) => http().put(`/api/admin/products/${id}`).send(data);
const add = async (name: string, more?: object): Promise<AdminProduct> =>
  (await post(body(name, more)).expect(201)).body.product;
const find = async (search: string, more: object = {}): Promise<ProductPage> =>
  (await http().get('/api/admin/products').query({ search: `${TAG} ${search}`, ...more }).expect(200)).body;
const names = async (search: string, more?: object) =>
  (await find(search, more)).products.map((product) => product.name.replace(`${TAG} `, ''));
const addCategory = async (name: string, parent: string | null = null) =>
  (await http().post('/api/admin/categories').send({ name: `${TAG} ${name}`, parent, visible: true }).expect(201)).body
    .category.id as string;
const upload = async () => {
  const photo = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#f5b800' } }).jpeg().toBuffer();
  return (await http().post('/api/admin/photos').attach('photo', photo, 'photo.jpg').expect(201)).body.name as string;
};

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  categories = app.get(getModelToken(Category.name));
  products = app.get(getModelToken(Product.name));
});
beforeEach(async () => {
  // admin.spec.ts tests the real login and code. Here every request comes from an open dashboard.
  const user = { id: '0123456789abcdef01234567', name: 'Rami', email: 'rami@example.com', role: 'admin' as const };
  vi.spyOn(app.get(AuthService), 'getSession').mockResolvedValue({ id: 'login', user });
  vi.spyOn(app.get(AdminService), 'isUnlocked').mockResolvedValue(true);
  category = await addCategory('Everything');
});
afterEach(async () => {
  vi.restoreAllMocks();
  const mine = { name: { $regex: `^${TAG}` } };
  const photos = (await products.find(mine).lean()).flatMap((product) => product.photos);
  await app.get(PhotosService).remove(photos);
  await products.deleteMany(mine);
  await categories.deleteMany(mine);
});
afterAll(() => app?.close());

it('keeps guests out of every product and photo route', async () => {
  const { id } = await add('Grips');
  vi.restoreAllMocks();
  await http().get('/api/admin/products').expect(401);
  await http().get(`/api/admin/products/${id}`).expect(401);
  await post(body('Rings')).expect(401);
  await put(id, body('Rings')).expect(401);
  await http().post('/api/admin/products/delete').send({ ids: [id] }).expect(401);
  await http().post('/api/admin/photos').attach('photo', Buffer.from('x'), 'x.jpg').expect(401);
  expect(await products.exists({ _id: id })).toBeTruthy();
});

describe('saving', () => {
  it('stores sizes, colors, stock and prices, and gives them back in order', async () => {
    const made = await add('Leotard', {
      code: ' leo-1 ' + TAG,
      sizes: ['S', 'M'],
      colors: [{ name: 'Black', hex: '#000000' }],
      variants: [
        { size: 'M', color: 'Black', price: 3000, stock: 2 },
        { size: 'S', color: 'Black', stock: 5 },
      ],
      audiences: ['girls'],
      apparatus: ['floor', 'uneven-bars'],
      weightKg: 0.25,
    }).catch(() => null);
    // A space inside a code is refused.
    expect(made).toBeNull();

    const { id } = await add('Leotard', {
      code: `leo-${TAG}`,
      sizes: ['S', 'M'],
      colors: [{ name: 'Black', hex: '#000000' }],
      variants: [
        { size: 'M', color: 'Black', price: 3000, stock: 2 },
        { size: 'S', color: 'Black', stock: 5 },
      ],
      weightKg: 0.25,
    });
    const { product } = (await http().get(`/api/admin/products/${id}`).expect(200)).body;
    expect(product).toMatchObject({
      slug: `${TAG}-leotard`,
      code: `LEO-${TAG.toUpperCase()}`,
      category,
      weightKg: 0.25,
      variants: [
        { size: 'S', color: 'Black', price: null, stock: 5 },
        { size: 'M', color: 'Black', price: 3000, stock: 2 },
      ],
    });
    expect(product).not.toHaveProperty('searchWords');
    expect((await find('leotard')).products[0]).toMatchObject({ priceFrom: 2500, priceTo: 3000, stock: 7 });
  });

  it('clears fields that were emptied', async () => {
    const { id } = await add('Mat', { code: `MAT-${TAG}`, lengthCm: 200 });
    const { product } = (await put(id, body('Mat')).expect(200)).body;
    expect(product).toMatchObject({ code: null, lengthCm: null });
    expect((await http().get(`/api/admin/products/${id}`)).body.product).toMatchObject({ code: null, lengthCm: null });
  });

  it('refuses variants that do not match the sizes and colors', async () => {
    await post(body('A', { sizes: ['S', 'M'], variants: [{ size: 'S' }] })).expect(400);
    await post(body('B', { variants: [{}, {}] })).expect(400);
    await post(body('C', { sizes: ['S', 's'], variants: [{ size: 'S' }, { size: 's' }] })).expect(400);
  });

  it.each([
    ['price', 0],
    ['price', 12.5],
    ['category', '0123456789abcdef01234567'],
    ['photos', ['../../.env']],
    ['photos', [`${randomUUID()}.webp`]],
    ['apparatus', ['sofa']],
    ['variants', [{ stock: -1 }]],
    ['role', 'admin'],
  ])('refuses a wrong %s: %j', async (field, value) => {
    await post(body('Wrong', { [field]: value })).expect(400);
  });

  it('refuses a product code or web address that is taken, and allows many without a code', async () => {
    await add('First', { code: TAG });
    await add('Second');
    await add('Third');
    expect((await post(body('Copy', { code: TAG })).expect(409)).body.message).toMatch(/product code/);
    expect((await post(body('Copy', { slug: `${TAG}-first` })).expect(409)).body.message).toMatch(/web address/);
    expect((await add('First')).slug).toBe(`${TAG}-first-2`);
  });
});

describe('finding', () => {
  it('matches the start of every word, in any order and any spelling of accents', async () => {
    await add('Déluge Leather Grips', { colors: [{ name: 'Sand', hex: '#ccbb99' }], variants: [{ color: 'Sand' }] });
    await add('Leather Bag');
    expect(await names('leath')).toEqual(['Leather Bag', 'Déluge Leather Grips']);
    expect(await names('GRI déLU')).toEqual(['Déluge Leather Grips']);
    expect(await names('sand')).toEqual(['Déluge Leather Grips']);
    expect(await names('eather')).toEqual([]);
    expect(await names('grips bag')).toEqual([]);
  });

  it('treats special characters as plain text', async () => {
    await add('Grips');
    const { body: page } = await http().get('/api/admin/products').query({ search: '.*' }).expect(200);
    expect(page.total).toBe(0);
    await http().get('/api/admin/products?search[$ne]=x').expect(400);
  });

  it('filters by category with its subcategories, and finds products by category name', async () => {
    const girls = await addCategory('Girls');
    const leotards = await addCategory('Leotards', girls);
    await add('Aurora', { category: leotards });
    await add('Chalk');
    expect(await names('', { category: girls })).toEqual(['Aurora']);
    expect(await names('', { category: leotards })).toEqual(['Aurora']);
    expect(await names('leot')).toEqual(['Aurora']);
    expect(await names('chalk', { category: girls })).toEqual([]);
  });

  it('gives pages, and the last one when asked for one past it', async () => {
    for (let n = 1; n <= 25; n++) await add(`Item ${n}`);
    expect(await find('item')).toMatchObject({ total: 25, page: 1, pages: 2 });
    expect(await names('item', { page: 2 })).toEqual(['Item 1']);
    expect(await names('item', { page: 9 })).toEqual(['Item 1']);
  });
});

describe('deleting', () => {
  it('deletes only the chosen products, and can be repeated', async () => {
    const [a, b] = [await add('A'), await add('B'), await add('Kept')];
    const remove = () => http().post('/api/admin/products/delete').send({ ids: [a.id, b.id] }).expect(200);
    expect((await remove()).body).toEqual({ deleted: 2 });
    expect((await remove()).body).toEqual({ deleted: 0 });
    expect(await names('')).toEqual(['Kept']);
    await http().post('/api/admin/products/delete').send({ ids: [] }).expect(400);
  });

  it('refuses to delete a category that has products', async () => {
    const { id } = await add('Grips');
    const answer = await http().delete(`/api/admin/categories/${category}`).expect(409);
    expect(answer.body.message).toBe('It still has 1 product. Move or delete it first.');
    await http().post('/api/admin/products/delete').send({ ids: [id] }).expect(200);
    await http().delete(`/api/admin/categories/${category}`).expect(204);
  });
});

describe('photos', () => {
  it('are made smaller, shown to everyone, and deleted when no longer used', async () => {
    const [first, second] = [await upload(), await upload()];
    const { id } = await add('Bag', { photos: [first, second] });
    const shown = await http().get(`/api/photos/${first}`).expect(200).expect('Content-Type', 'image/webp');
    expect(await sharp(shown.body).metadata()).toMatchObject({ width: 1600, height: 800, format: 'webp' });

    await put(id, body('Bag', { photos: [second] })).expect(200);
    await http().get(`/api/photos/${first}`).expect(404);
    await http().get(`/api/photos/${second}`).expect(200);
    await http().post('/api/admin/products/delete').send({ ids: [id] }).expect(200);
    await http().get(`/api/photos/${second}`).expect(404);
  });

  it('refuses files that are not photos', async () => {
    const send = (text: string, name: string) => http().post('/api/admin/photos').attach('photo', Buffer.from(text), name);
    await send('hello', 'fake.jpg').expect(400);
    await send('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>', 'drawing.svg').expect(400);
    await http().get('/api/photos/..%2f.env').expect(404);
  });
});
