import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Model } from 'mongoose';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { toPhone } from '../src/common/phone.js';
import { configureApp } from '../src/configure-app.js';
import { AdminService } from '../src/features/admin/admin.service.js';
import { Session } from '../src/features/auth/schemas/session.schema.js';
import { User } from '../src/features/auth/schemas/user.schema.js';
import { Category } from '../src/features/categories/schemas/category.schema.js';
import { Currency } from '../src/features/currency/schemas/currency.schema.js';
import { EmailService } from '../src/features/email/email.service.js';
import { Settings } from '../src/features/settings/schemas/settings.schema.js';
import { Order } from '../src/features/orders/schemas/order.schema.js';
import { Product } from '../src/features/products/schemas/product.schema.js';

// Runs against the database in .env, with real logins. Everything it makes carries this word and is deleted.
const TAG = `t${randomUUID().slice(0, 8)}`;
const CONTACT = {
  name: 'Maya Haddad',
  phone: '03 123 456',
  region: 'Beirut',
  city: 'Hamra',
  address: 'Makdisi street, Cedar building, floor 3',
  note: '',
};

let app: NestExpressApplication;
let users: Model<User>;
let orders: Model<Order>;
let products: Model<Product>;
let categories: Model<Category>;
let currency: Model<Currency>;
let settings: Model<Settings>;
let rateBefore: Currency | null;
let settingsBefore: Settings | null;
let address = 0;

const call = (method: 'get' | 'post' | 'put', path: string, cookie = '') =>
  request(app.getHttpServer())
    [method](`/api${path}`)
    .set('X-Forwarded-For', `192.0.2.${address}`)
    .set('Cookie', cookie);

async function person(role: 'customer' | 'admin' = 'customer') {
  const response = await call('post', '/auth/signup')
    .send({ name: TAG, email: `${randomUUID()}@${TAG}.example.com`, password: 'hold-the-cross' })
    .expect(201);
  const id = response.body.user.id as string;
  if (role === 'admin') await users.updateOne({ _id: id }, { role });
  return { id, cookie: (response.headers['set-cookie'] as unknown as string[])[0].split(';')[0] };
}

let made = 0;
async function product(more: object = {}) {
  const category = await categories.findOneAndUpdate(
    { slug: TAG },
    { name: TAG, slug: TAG, visible: true, parent: null, position: 0 },
    { upsert: true, returnDocument: 'after' },
  );
  return products.create({
    name: `${TAG} Grips`,
    slug: `${TAG}-${made++}`,
    category: category._id,
    price: 2500,
    weightKg: 0.5,
    variants: [{ size: null, color: null, price: null, stock: 5 }],
    ...more,
  });
}
type Made = Awaited<ReturnType<typeof product>>;

const item = ({ slug, price }: Made, more: object = {}) => ({ slug, price, size: null, color: null, quantity: 2, ...more });
const checkout = (items: object[], more: object = {}) => ({ requestId: randomUUID(), items, ...CONTACT, ...more });
const place = (cookie: string, body: object) => call('post', '/orders', cookie).send(body);
const answer = (cookie: string, number: string, action: string, body: object, area = '') =>
  call('post', `${area}/orders/${number}/${action}`, cookie).send(body);
const byAdmin = (cookie: string, number: string, action: string, body: object) =>
  answer(cookie, number, action, body, '/admin');
const stockOf = async ({ _id }: Made) => (await products.findById(_id).orFail()).variants[0].stock;

let shopper: { id: string; cookie: string };
let admin: { id: string; cookie: string };

/** A new order for two of a product, already with a delivery price when `delivery` is given. */
async function order(delivery?: number, of?: Made) {
  const bought = of ?? (await product());
  const { number } = (await place(shopper.cookie, checkout([item(bought)])).expect(201)).body.order;
  if (delivery !== undefined) await byAdmin(admin.cookie, number, 'quote', { version: 1, delivery }).expect(200);
  return { number: number as string, bought };
}

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  users = app.get(getModelToken(User.name));
  orders = app.get(getModelToken(Order.name));
  products = app.get(getModelToken(Product.name));
  categories = app.get(getModelToken(Category.name));
  currency = app.get(getModelToken(Currency.name));
  settings = app.get(getModelToken(Settings.name));
  rateBefore = await currency.findById('store').lean();
  settingsBefore = await settings.findById('store').lean();
});
beforeEach(async () => {
  address++;
  await settings.deleteOne({ _id: 'store' });
  vi.spyOn(app.get(EmailService), 'sendLater').mockResolvedValue();
  // admin.spec.ts tests the authenticator code. Here an admin has always entered it.
  vi.spyOn(app.get(AdminService), 'isUnlocked').mockResolvedValue(true);
  [shopper, admin] = await Promise.all([person(), person('admin')]);
});
afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  const mine = await users.find({ name: TAG }).distinct('_id');
  await orders.deleteMany({ user: { $in: mine } });
  await app.get<Model<Session>>(getModelToken(Session.name)).deleteMany({ user: { $in: mine } });
  await users.deleteMany({ _id: { $in: mine } });
  await products.deleteMany({ slug: { $regex: `^${TAG}` } });
  await categories.deleteMany({ slug: TAG });
  await currency.deleteOne({ _id: 'store' });
  if (rateBefore) await currency.collection.insertOne(rateBefore as never);
  await settings.deleteOne({ _id: 'store' });
  if (settingsBefore) await settings.collection.insertOne(settingsBefore as never);
  await app?.close();
});

describe('who may do what', () => {
  it('only takes orders from signed-in shoppers', async () => {
    const bought = await product();
    await place('', checkout([item(bought)])).expect(401);
    for (const path of ['/orders', '/orders/waiting', '/orders/last-contact', '/orders/CS-AAAAAAAA']) {
      await call('get', path).expect(401);
    }
  });

  it('hides an order from every other customer', async () => {
    const { number } = await order(500);
    const other = await person();
    await call('get', `/orders/${number}`, other.cookie).expect(404);
    await answer(other.cookie, number, 'confirm', { version: 2 }).expect(404);
    await answer(other.cookie, number, 'cancel', { version: 2 }).expect(404);
    expect((await call('get', '/orders', other.cookie).expect(200)).body.orders).toEqual([]);
    expect((await call('get', '/orders/last-contact', other.cookie).expect(200)).body.contact).toBeNull();
    expect((await call('get', `/orders/${number}`, shopper.cookie).expect(200)).body.order.status).toBe('quoted');
  });

  it('keeps customers out of the shop’s side', async () => {
    const { number } = await order();
    await call('get', '/admin/orders', shopper.cookie).expect(403);
    await call('get', `/admin/orders/${number}`, shopper.cookie).expect(403);
    await byAdmin(shopper.cookie, number, 'quote', { version: 1, delivery: 0 }).expect(403);
    await byAdmin(shopper.cookie, number, 'deliver', { version: 1 }).expect(403);
    await byAdmin(shopper.cookie, number, 'cancel', { version: 1, reason: '' }).expect(403);
    await call('put', '/admin/currency', shopper.cookie).send({ lbpRate: 1000 }).expect(403);
  });
});

describe('placing an order', () => {
  it('takes names, prices and weights from the products', async () => {
    const bought = await product({ variants: [{ size: 'S', color: null, price: 3100, stock: null }], sizes: ['S'] });
    const { body } = await place(shopper.cookie, checkout([item(bought, { size: 'S', price: 3100, quantity: 3 })])).expect(201);
    expect(body.order).toMatchObject({ status: 'pending', subtotal: 9300, delivery: null, total: null });
    expect(body.order.number).toMatch(/^CS-[A-Z0-9]{8}$/);
    expect(body.order.items[0]).toMatchObject({ name: `${TAG} Grips`, price: 3100, quantity: 3, size: 'S' });
    expect(body.order.contact.phone).toBe('+9613123456');
  });

  it('refuses a price the shopper made up, and says the right one', async () => {
    const bought = await product();
    const { body } = await place(shopper.cookie, checkout([item(bought, { price: 1 })])).expect(409);
    expect(body.changes).toEqual([{ slug: bought.slug, size: null, color: null, price: 2500, available: 5 }]);
    expect(await orders.countDocuments({ user: shopper.id })).toBe(0);
  });

  it('refuses fields that only the server may set', async () => {
    const bought = await product();
    for (const extra of [{ delivery: 0 }, { status: 'confirmed' }, { subtotal: 1 }, { user: admin.id }]) {
      await place(shopper.cookie, checkout([item(bought)], extra)).expect(400);
    }
    await place(shopper.cookie, checkout([{ ...item(bought), name: 'Free' }])).expect(400);
  });

  it.each([
    ['no products', { items: [] }],
    ['the same product twice', { double: true }],
    ['a negative quantity', { quantity: -1 }],
    ['too many of one', { quantity: 11 }],
    ['half a piece', { quantity: 0.5 }],
    ['a region outside Lebanon', { region: 'Paris' }],
    ['a phone number that isn’t one', { phone: 'call me' }],
    ['a database command as phone', { phone: { $gt: '' } }],
    ['an empty address', { address: '   ' }],
  ])('refuses %s', async (_, { double, quantity, ...more }: Record<string, unknown>) => {
    const line = item(await product(), quantity ? { quantity } : {});
    await place(shopper.cookie, checkout(double ? [line, line] : [line], more)).expect(400);
  });

  it('refuses hidden products, deleted ones and more than there are', async () => {
    const hidden = await product({ visible: false });
    const few = await product({ variants: [{ size: null, color: null, price: null, stock: 1 }] });
    const { body } = await place(
      shopper.cookie,
      checkout([item(hidden), item(few), { ...item(few), slug: 'never-existed' }]),
    ).expect(409);
    expect(body.changes.map((change: { available: number }) => change.available)).toEqual([0, 1, 0]);
  });

  it('makes one order when the same checkout arrives several times at once', async () => {
    const body = checkout([item(await product())]);
    const answers = await Promise.all([1, 2, 3, 4].map(() => place(shopper.cookie, body)));
    expect(answers.map(({ status }) => status)).toEqual([201, 201, 201, 201]);
    expect(new Set(answers.map((response) => response.body.order.number)).size).toBe(1);
    expect(await orders.countDocuments({ user: shopper.id })).toBe(1);
  });

  it('stops a customer who already has 5 orders waiting', async () => {
    const bought = await product();
    for (let i = 0; i < 5; i++) await order(undefined, bought);
    await place(shopper.cookie, checkout([item(bought)])).expect(429);
  });

  it('fills in the next order from the last one', async () => {
    await order();
    const { body } = await call('get', '/orders/last-contact', shopper.cookie).expect(200);
    expect(body.contact).toEqual({ ...CONTACT, phone: '+9613123456' });
  });
});

describe('agreeing on the delivery price', () => {
  it('needs the shop’s price first and the customer’s yes after it', async () => {
    const { number } = await order();
    await answer(shopper.cookie, number, 'confirm', { version: 1 }).expect(409);
    await byAdmin(admin.cookie, number, 'deliver', { version: 1 }).expect(409);

    const quoted = await byAdmin(admin.cookie, number, 'quote', { version: 1, delivery: 700 }).expect(200);
    expect(quoted.body.order).toMatchObject({ status: 'quoted', delivery: 700, total: 5700, version: 2 });
    expect((await call('get', '/orders/waiting', shopper.cookie)).body.waiting).toBe(1);

    const confirmed = await answer(shopper.cookie, number, 'confirm', { version: 2 }).expect(200);
    expect(confirmed.body.order).toMatchObject({ status: 'confirmed', total: 5700 });
    // Pressed twice: still fine, and nothing changes.
    expect((await answer(shopper.cookie, number, 'confirm', { version: 2 }).expect(200)).body.order.version).toBe(3);

    const delivered = await byAdmin(admin.cookie, number, 'deliver', { version: 3 }).expect(200);
    expect(delivered.body.order.history.map((event: { status: string; side: string }) => [event.status, event.side])).toEqual([
      ['pending', 'customer'],
      ['quoted', 'store'],
      ['confirmed', 'customer'],
      ['delivered', 'store'],
    ]);
  });

  it('never confirms a price the customer hasn’t seen', async () => {
    const { number } = await order(700);
    await byAdmin(admin.cookie, number, 'quote', { version: 2, delivery: 9900 }).expect(200);
    await answer(shopper.cookie, number, 'confirm', { version: 2 }).expect(409);
    expect((await orders.findOne({ number }).orFail()).status).toBe('quoted');
  });

  it('can’t change the price once the customer agreed', async () => {
    const { number } = await order(700);
    await answer(shopper.cookie, number, 'confirm', { version: 2 }).expect(200);
    await byAdmin(admin.cookie, number, 'quote', { version: 3, delivery: 9900 }).expect(409);
    await answer(shopper.cookie, number, 'cancel', { version: 3 }).expect(409);
  });

  it('lets only one of two opposite answers through', async () => {
    const { number } = await order(700);
    const answers = await Promise.all([
      answer(shopper.cookie, number, 'confirm', { version: 2 }),
      byAdmin(admin.cookie, number, 'cancel', { version: 2, reason: 'Sold in the shop' }),
    ]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
  });

  it.each([-1, 1.5, 1_000_001, '500', null])('refuses %s as a delivery price', async (delivery) => {
    const { number } = await order();
    await byAdmin(admin.cookie, number, 'quote', { version: 1, delivery }).expect(400);
  });
});

describe('stock', () => {
  it('goes down when the shop accepts and comes back once when the order is cancelled', async () => {
    const { number, bought } = await order();
    expect(await stockOf(bought)).toBe(5);
    await byAdmin(admin.cookie, number, 'quote', { version: 1, delivery: 700 }).expect(200);
    expect(await stockOf(bought)).toBe(3);
    await byAdmin(admin.cookie, number, 'quote', { version: 2, delivery: 800 }).expect(200);
    expect(await stockOf(bought)).toBe(3);
    await Promise.all([1, 2, 3].map(() => answer(shopper.cookie, number, 'cancel', { version: 3 })));
    expect(await stockOf(bought)).toBe(5);
  });

  it('gives the last pieces to one order only', async () => {
    const last = await product({ variants: [{ size: null, color: null, price: null, stock: 2 }] });
    const both = [await order(undefined, last), await order(undefined, last)];
    const answers = await Promise.all(
      both.map(({ number }) => byAdmin(admin.cookie, number, 'quote', { version: 1, delivery: 0 })),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await stockOf(last)).toBe(0);
  });

  it('puts back what it took when a later product is short', async () => {
    const [enough, short] = [await product(), await product()];
    const { number } = (await place(shopper.cookie, checkout([item(enough), item(short)])).expect(201)).body.order;
    await products.updateOne({ _id: short._id }, { 'variants.0.stock': 1 });
    await byAdmin(admin.cookie, number, 'quote', { version: 1, delivery: 0 }).expect(409);
    expect([await stockOf(enough), await stockOf(short)]).toEqual([5, 1]);
  });

  it('leaves products alone whose stock isn’t counted', async () => {
    const endless = await product({ variants: [{ size: null, color: null, price: null, stock: null }] });
    const { number } = await order(0, endless);
    await answer(shopper.cookie, number, 'cancel', { version: 2 }).expect(200);
    expect(await stockOf(endless)).toBeNull();
  });
});

describe('what the database holds', () => {
  it('has no readable name, phone or address', async () => {
    const { number } = await order(700);
    const stored = JSON.stringify(await orders.findOne({ number }).lean());
    for (const secret of ['Maya', 'Haddad', '3123456', '03 123 456', 'Hamra', 'Makdisi']) expect(stored).not.toContain(secret);
  });

  it.each([
    ['subtotal', { subtotal: 1 }],
    ['delivery price', { delivery: 0 }],
    ['item price', { 'items.0.price': 1 }],
    ['status', { status: 'confirmed' }],
  ])('notices a %s that was changed directly', async (_, change) => {
    const { number } = await order(700);
    await orders.updateOne({ number }, { $set: change });
    const { body } = await call('get', `/admin/orders/${number}`, admin.cookie).expect(200);
    expect(body.order.intact).toBe(false);
    await answer(shopper.cookie, number, 'confirm', { version: 2 }).expect(409);
    await byAdmin(admin.cookie, number, 'deliver', { version: 2 }).expect(409);
  });

  it('can’t show an address that was copied to another order', async () => {
    const [one, two] = [await order(), await order()];
    const { contact } = await orders.findOne({ number: one.number }).orFail();
    await orders.updateOne({ number: two.number }, { contact });
    const { body } = await call('get', `/admin/orders/${two.number}`, admin.cookie).expect(200);
    expect(body.order.contact).toBeNull();
  });
});

describe('the shop’s list', () => {
  it('finds an order by its number or by phone, and filters by status', async () => {
    const phone = `+4915${String(Date.now()).slice(-9)}`;
    const { number } = (await place(shopper.cookie, checkout([item(await product())], { phone })).expect(201)).body.order;
    const find = async (query: object) =>
      (await call('get', '/admin/orders', admin.cookie).query(query).expect(200)).body.orders.map(
        (row: { number: string }) => row.number,
      );
    expect(await find({ search: phone })).toEqual([number]);
    expect(await find({ search: number.slice(3).toLowerCase() })).toEqual([number]);
    expect(await find({ search: number, status: 'quoted' })).toEqual([]);
    await call('get', '/admin/orders?search[$ne]=x', admin.cookie).expect(400);
    await call('get', '/admin/orders?status[$ne]=x', admin.cookie).expect(400);
  });
});

describe('LBP', () => {
  it('shows the admin’s rate, and an order keeps the rate the customer agreed to', async () => {
    const save = (lbpRate: unknown) => call('put', '/admin/currency', admin.cookie).send({ lbpRate });
    await save(89_500).expect(200);
    expect((await call('get', '/currency').expect(200)).body).toEqual({ lbpRate: 89_500 });
    const { number } = await order(700);
    await save(100_000).expect(200);
    expect((await call('get', `/orders/${number}`, shopper.cookie)).body.order.lbpRate).toBe(89_500);
    await save(null).expect(200);
    expect((await call('get', '/currency')).body.lbpRate).toBeNull();
    for (const wrong of [0, -5, 89.5, '89500', undefined]) await save(wrong).expect(400);
  });
});

it.each([
  ['03 123 456', '+9613123456'],
  ['71-234-567', '+96171234567'],
  ['+961 71 234 567', '+96171234567'],
  ['0096171234567', '+96171234567'],
  ['96171234567', '+96171234567'],
  ['01 345 678', '+9611345678'],
  ['+33 6 12 34 56 78', '+33612345678'],
  ['12345', null],
  ['71 234 567 8999', null],
  ['', null],
])('reads the phone number %s', (typed, phone) => expect(toPhone(typed)).toBe(phone));

describe('settings', () => {
  const save = (more: object) => settings.updateOne({ _id: 'store' }, more, { upsert: true });

  it('takes no new orders while ordering is paused, and says why', async () => {
    const bought = await product();
    const body = checkout([item(bought)]);
    await place(shopper.cookie, body).expect(201);
    await save({ ordersOpen: false, closedMessage: 'Back on Monday' });
    const refused = await place(shopper.cookie, checkout([item(bought)])).expect(409);
    expect(refused.body.message).toBe('Back on Monday');
    // The first checkout sent again is still the order that was made before.
    await place(shopper.cookie, body).expect(201);
  });

  it('refuses orders under the minimum, without counting delivery', async () => {
    const bought = await product();
    await save({ minOrder: 5001 });
    await place(shopper.cookie, checkout([item(bought)])).expect(409);
    await save({ minOrder: 5000 });
    await place(shopper.cookie, checkout([item(bought)])).expect(201);
  });

  it('emails the store’s own address about a new order, once, without phone or street', async () => {
    const send = vi.mocked(app.get(EmailService).sendLater);
    const bought = await product({ name: `${TAG} <b>Grips</b>` });
    const body = checkout([item(bought)]);
    const { number } = (await place(shopper.cookie, body).expect(201)).body.order;
    await place(shopper.cookie, body).expect(201);
    await vi.waitFor(() => expect(send).toHaveBeenCalled());
    await new Promise((done) => setTimeout(done, 100));
    expect(send).toHaveBeenCalledTimes(1);
    const email = send.mock.calls[0][0];
    expect(email.to).toBe('store@example.com');
    expect(email.subject).toBe(`New order ${number} from Maya Haddad`);
    expect(email.html).toContain(`/admin/orders/${number}`);
    expect(email.html).toContain('&#60;b&#62;Grips');
    expect(email.html).not.toMatch(/<b>|Makdisi|3123456|123 456/);
  });

  it('emails when a customer confirms or cancels, unless that is off', async () => {
    const send = vi.mocked(app.get(EmailService).sendLater);
    const [first, second, third] = [await order(500), await order(500), await order(500)];
    await answer(shopper.cookie, first.number, 'confirm', { version: 2 }).expect(200);
    await answer(shopper.cookie, second.number, 'cancel', { version: 2 }).expect(200);
    const toShop = () => send.mock.calls.map(([email]) => email).filter(({ to, subject }) => to === 'store@example.com' && !subject.startsWith('New order'));
    await vi.waitFor(() => expect(toShop()).toHaveLength(2));
    expect(toShop().map(({ subject }) => subject).sort()).toEqual([
      `Maya Haddad cancelled order ${second.number}`,
      `Maya Haddad confirmed order ${first.number}`,
    ].sort());
    await save({ emailOnConfirm: false });
    await answer(shopper.cookie, third.number, 'confirm', { version: 2 }).expect(200);
    await new Promise((done) => setTimeout(done, 100));
    expect(toShop()).toHaveLength(2);
  });

  it('tells the customer once when their order is final, also when the shop wants no email', async () => {
    const send = vi.mocked(app.get(EmailService).sendLater);
    await save({ emailOnConfirm: false });
    const { number } = await order(500, await product({ name: `${TAG} <b>Grips</b>` }));
    const customer = (await users.findById(shopper.id).orFail()).email;
    const toCustomer = () => send.mock.calls.map(([email]) => email).filter(({ to }) => to === customer);
    expect(toCustomer()).toHaveLength(0);
    for (let press = 0; press < 2; press++) await answer(shopper.cookie, number, 'confirm', { version: 2 }).expect(200);
    await vi.waitFor(() => expect(toCustomer()).toHaveLength(1));
    await new Promise((done) => setTimeout(done, 100));
    expect(toCustomer()).toHaveLength(1);
    const { subject, html, text } = toCustomer()[0];
    expect(subject).toBe(`Your order ${number} is confirmed`);
    expect(html).toContain('&#60;b&#62;Grips');
    for (const body of [html, text!.replaceAll('<b>', '')]) {
      expect(body).toContain('$55.00');
      expect(body).toContain(`/orders/${number}`);
      expect(body).not.toMatch(/<b>Grips<|Makdisi|3123456|123 456/);
    }
  });

  it('keeps the order when its email fails', async () => {
    vi.mocked(app.get(EmailService).sendLater).mockRejectedValue(new Error('down'));
    const { number } = await order();
    await call('get', `/orders/${number}`, shopper.cookie).expect(200);
  });
});
