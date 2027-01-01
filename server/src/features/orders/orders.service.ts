import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { mongo, type Model, type QueryFilter, Types } from 'mongoose';
import { randomInt } from 'node:crypto';
import { toPhone } from '../../common/phone.js';
import type { AuthUser } from '../auth/auth.service.js';
import { User } from '../auth/schemas/user.schema.js';
import { CurrencyService } from '../currency/currency.service.js';
import { onlyStored } from '../photos/photos.service.js';
import { StockService } from '../products/stock.service.js';
import { available, StoreProductsService } from '../products/store-products.service.js';
import { SettingsService } from '../settings/settings.service.js';
import type { ListOrdersDto, OrderItemDto, PlaceOrderDto, QuoteDto, StoreCancelDto } from './dto/order.dto.js';
import { OrderEmails } from './order-emails.js';
import { type Contact, OrderVault } from './order-vault.js';
import { Order, type OrderEvent, type OrderItem, type OrderStatus } from './schemas/order.schema.js';

const PAGE_SIZE = 20;
/** Orders of one customer that may wait for the shop at the same time. Stops anyone from flooding it. */
const MOST_PENDING = 5;
// No 0/O or 1/I/L, which are easy to mix up on the phone.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

type Stored = Order & { _id: Types.ObjectId };
type Side = OrderEvent['side'];

/** What the customer may see of an order. */
export type CustomerOrder = {
  number: string;
  status: OrderStatus;
  version: number;
  placedAt: Date;
  items: Omit<OrderItem, 'product' | 'taken' | 'weightKg'>[];
  subtotal: number;
  delivery: number | null;
  total: number | null;
  lbpRate: number | null;
  contact: Contact | null;
  cancelReason: string;
  cancelledBy: Side | null;
};

export type AdminOrder = Omit<CustomerOrder, 'items'> & {
  items: Omit<OrderItem, 'product' | 'taken'>[];
  account: { name: string; email: string } | null;
  history: { status: OrderStatus; at: Date; side: Side; delivery: number | null }[];
  /** false: something was changed outside this server, so the amounts can't be trusted. */
  intact: boolean;
};

export type OrderRow = {
  number: string;
  status: OrderStatus;
  placedAt: Date;
  name: string | null;
  place: string | null;
  photos: string[];
  /** Pieces, not different products. */
  count: number;
  subtotal: number;
  delivery: number | null;
  lbpRate: number | null;
};

/** What a checkout has to correct before the order can be placed. */
export type ItemChange = Pick<OrderItemDto, 'slug' | 'size' | 'color'> & { price: number | null; available: number };

const newNumber = () => `CS-${Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('')}`;
const totalOf = ({ subtotal, delivery }: Pick<Order, 'subtotal' | 'delivery'>) =>
  delivery === null ? null : subtotal + delivery;
const isDuplicate = (error: unknown): error is mongo.MongoServerError =>
  error instanceof mongo.MongoServerError && error.code === 11000;

@Injectable()
export class OrdersService implements OnModuleInit {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectModel(Order.name) private readonly orders: Model<Order>,
    @InjectModel(User.name) private readonly users: Model<User>,
    private readonly products: StoreProductsService,
    private readonly stock: StockService,
    private readonly currency: CurrencyService,
    private readonly vault: OrderVault,
    private readonly settings: SettingsService,
    private readonly emails: OrderEmails,
  ) {}

  async onModuleInit() {
    await this.orders.init();
  }

  // The customer's side

  /** Names, prices and weights come from the products. The browser only says which ones and how many. */
  async place(dto: PlaceOrderDto, user: AuthUser): Promise<CustomerOrder> {
    const { requestId, items: wanted, ...contact } = dto;
    // The same checkout sent twice, such as after a lost connection, is one order.
    const again = await this.orders.findOne({ user: user.id, requestId }).lean<Stored>();
    if (again) return this.toCustomer(again);

    const { ordersOpen, closedMessage, minOrder } = await this.settings.get();
    if (!ordersOpen) throw new ConflictException(closedMessage || 'We’re not taking orders at the moment. Please try again later.');

    if ((await this.orders.countDocuments({ user: user.id, status: 'pending' })) >= MOST_PENDING) {
      throw new HttpException(
        `You have ${MOST_PENDING} orders waiting for their delivery price. We’ll answer those first.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const [items, { lbpRate }] = await Promise.all([this.priceItems(wanted), this.currency.get()]);
    const subtotal = items.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
    if (subtotal < minOrder) {
      throw new ConflictException(`The smallest order we deliver is $${(minOrder / 100).toFixed(2)}, without delivery.`);
    }
    const number = newNumber();
    const order = {
      number,
      user: new Types.ObjectId(user.id),
      requestId,
      status: 'pending' as const,
      version: 1,
      items,
      subtotal,
      delivery: null,
      lbpRate,
      contact: this.vault.hideContact(contact, number),
      phoneHash: this.vault.hashPhone(contact.phone),
      cancelReason: '',
      history: [this.event('pending', user, 'customer', null)],
    };
    try {
      const made = await this.orders.create({ ...order, seal: this.vault.seal(order) });
      this.logger.log(`User ${user.id} placed order ${number}`);
      const stored = made.toObject<Stored>();
      void this.emails.tell('placed', stored);
      return this.toCustomer(stored);
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      // Both copies of a double click got this far. The other one made the order.
      const made = await this.orders.findOne({ user: user.id, requestId }).lean<Stored>();
      if (!made) throw error;
      return this.toCustomer(made);
    }
  }

  async listMine(user: AuthUser, page: number) {
    const filter = { user: user.id };
    const [total, found] = await Promise.all([this.orders.countDocuments(filter), this.page(filter, page)]);
    return {
      orders: found.map(({ number, status, createdAt, items, subtotal, delivery, lbpRate }) => ({
        number,
        status,
        placedAt: createdAt,
        items: items.map(({ name, photo, quantity }) => ({ name, photo, quantity })),
        subtotal,
        delivery,
        lbpRate,
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  }

  countWaiting(user: AuthUser): Promise<number> {
    return this.orders.countDocuments({ user: user.id, status: 'quoted' });
  }

  async lastContact(user: AuthUser): Promise<Contact | null> {
    const last = await this.orders.findOne({ user: user.id }).sort({ createdAt: -1 }).select('number contact').lean<Stored>();
    return last && this.vault.readContact(last);
  }

  async getMine(number: string, user: AuthUser): Promise<CustomerOrder> {
    return this.toCustomer(await this.find({ number, user: user.id }));
  }

  /** The customer agrees to the delivery price they were shown. Only now the order is final. */
  async confirm(number: string, version: number, user: AuthUser): Promise<CustomerOrder> {
    const order = await this.find({ number, user: user.id });
    // Pressed twice, or the first answer got lost on the way.
    if (order.status === 'confirmed' && order.version === version + 1) return this.toCustomer(order);
    const confirmed = await this.change(order, version, ['quoted'], 'confirmed', user, 'customer');
    void this.emails.tell('confirmed', confirmed);
    void this.emails.thank(confirmed, user.email);
    return this.toCustomer(confirmed);
  }

  async cancelMine(number: string, version: number, user: AuthUser): Promise<CustomerOrder> {
    const order = await this.find({ number, user: user.id });
    if (order.status === 'cancelled' && order.version === version + 1) return this.toCustomer(order);
    const cancelled = await this.cancel(order, version, ['pending', 'quoted'], user, 'customer');
    void this.emails.tell('cancelled', cancelled);
    return this.toCustomer(cancelled);
  }

  // The shop's side

  async list({ status, search = '', page }: ListOrdersDto) {
    const filter = this.filter(status, search.trim());
    const [total, pending, quoted, found] = await Promise.all([
      this.orders.countDocuments(filter),
      this.orders.countDocuments({ status: 'pending' }),
      this.orders.countDocuments({ status: 'quoted' }),
      this.page(filter, page),
    ]);
    return {
      orders: found.map((order) => this.toRow(order)),
      waiting: { pending, quoted },
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  }

  async get(number: string): Promise<AdminOrder> {
    return this.toAdmin(await this.find({ number }));
  }

  /** Sets the delivery price, or changes it while the customer hasn't agreed yet. Keeps the products aside. */
  async quote(number: string, { version, delivery }: QuoteDto, admin: AuthUser): Promise<AdminOrder> {
    const order = await this.find({ number });
    this.check(order, version, ['pending', 'quoted']);
    const more = { delivery, lbpRate: (await this.currency.get()).lbpRate };
    if (order.status === 'quoted') {
      return this.toAdmin(await this.change(order, version, ['quoted'], 'quoted', admin, 'store', more));
    }

    // The stock comes first. If the server stops in between, a few pieces are missing from the count,
    // which is better than selling pieces that aren't there.
    const result = await this.stock.take(order.items);
    if ('short' in result) {
      const { name, size, color, quantity } = order.items[result.short];
      const what = [name, color, size && `size ${size}`].filter(Boolean).join(', ');
      throw new ConflictException(`There aren’t ${quantity} left of ${what}. Correct its stock, or cancel this order.`);
    }
    const items = order.items.map((item, i) => ({ ...item, taken: result.taken[i] }));
    try {
      return this.toAdmin(await this.change(order, version, ['pending'], 'quoted', admin, 'store', { ...more, items }));
    } catch (error) {
      await this.stock.giveBack(order.items, result.taken);
      throw error;
    }
  }

  async deliver(number: string, version: number, admin: AuthUser): Promise<AdminOrder> {
    return this.toAdmin(
      await this.change(await this.find({ number }), version, ['confirmed'], 'delivered', admin, 'store'),
    );
  }

  async cancelByStore(number: string, { version, reason }: StoreCancelDto, admin: AuthUser): Promise<AdminOrder> {
    const order = await this.find({ number });
    return this.toAdmin(
      await this.cancel(order, version, ['pending', 'quoted', 'confirmed'], admin, 'store', { cancelReason: reason }),
    );
  }

  // Shared

  private async cancel(
    order: Stored,
    version: number,
    from: OrderStatus[],
    by: AuthUser,
    side: Side,
    more: Partial<Order> = {},
  ): Promise<Stored> {
    const cancelled = await this.change(order, version, from, 'cancelled', by, side, more);
    // Only the one request that cancelled it gets here, so nothing is given back twice.
    await this.stock.giveBack(order.items, order.items.map(({ taken }) => taken));
    return cancelled;
  }

  private check(order: Stored, version: number, from: OrderStatus[]): void {
    if (order.version !== version || !from.includes(order.status)) throw this.moved();
    if (!this.vault.isIntact(order)) {
      throw new ConflictException('There’s a problem with this order, so it can’t be changed. Please contact the store.');
    }
  }

  /**
   * The only way an order changes. It asks the database for exactly the order that was checked, by
   * its seal, so when two people act at the same moment only the first one counts.
   */
  private async change(
    order: Stored,
    version: number,
    from: OrderStatus[],
    status: OrderStatus,
    by: AuthUser,
    side: Side,
    more: Partial<Order> = {},
  ): Promise<Stored> {
    this.check(order, version, from);
    const next: Stored = { ...order, ...more, status, version: version + 1 };
    next.history = [...order.history, this.event(status, by, side, next.delivery)];
    next.seal = this.vault.seal(next);
    const { modifiedCount } = await this.orders.updateOne(
      { _id: order._id, seal: order.seal },
      { $set: { ...more, status, version: next.version, history: next.history, seal: next.seal } },
    );
    if (!modifiedCount) throw this.moved();
    this.logger.log(`${side === 'store' ? 'Admin' : 'User'} ${by.id} changed order ${order.number} to ${status}`);
    return next;
  }

  private moved() {
    return new ConflictException('This order changed a moment ago. Check it again before you answer.');
  }

  private event(status: OrderStatus, by: AuthUser, side: Side, delivery: number | null): OrderEvent {
    return { status, at: new Date(), by: new Types.ObjectId(by.id), side, delivery };
  }

  /** Looks up each product as it is now. Anything that differs from what the shopper saw stops the order. */
  private async priceItems(wanted: OrderItemDto[]): Promise<OrderItem[]> {
    const products = new Map(
      (await this.products.forOrder([...new Set(wanted.map(({ slug }) => slug))])).map((product) => [product.slug, product]),
    );
    const changes: ItemChange[] = [];
    const items = wanted.flatMap(({ slug, size, color, quantity, price: seen }): OrderItem[] => {
      const product = products.get(slug);
      const variant = product?.variants.find((one) => one.size === size && one.color === color);
      if (!product || !variant) {
        changes.push({ slug, size, color, price: null, available: 0 });
        return [];
      }
      const price = variant.price ?? product.price;
      const left = available(variant);
      if (price !== seen || quantity > left) changes.push({ slug, size, color, price, available: left });
      return [
        {
          product: product._id,
          slug,
          name: product.name,
          size,
          color,
          photo: onlyStored(product.photos)[0] ?? null,
          soldAs: product.soldAs,
          price,
          quantity,
          weightKg: product.weightKg,
          taken: 0,
        },
      ];
    });
    if (changes.length) {
      throw new ConflictException({
        message: 'Prices or stock changed while you were ordering. We updated your order, so please check it again.',
        changes,
      });
    }
    return items;
  }

  private filter(status: OrderStatus | undefined, search: string): QueryFilter<Order> {
    const base = status ? { status } : {};
    if (!search) return base;
    const phone = toPhone(search);
    const number = search.toUpperCase().replace(/^(CS)?[\s-]*/, 'CS-');
    // A string on both sides, so nothing typed here can become a database command.
    return { ...base, $or: [{ number }, ...(phone ? [{ phoneHash: this.vault.hashPhone(phone) }] : [])] };
  }

  private page(filter: QueryFilter<Order>, page: number): Promise<Stored[]> {
    return this.orders
      .find(filter)
      .select('number status createdAt items subtotal delivery lbpRate contact')
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean<Stored[]>()
      .exec();
  }

  private async find(filter: QueryFilter<Order>): Promise<Stored> {
    const order = await this.orders.findOne(filter).lean<Stored>();
    if (!order) throw new NotFoundException('We can’t find that order');
    return order;
  }

  /** Names every field on purpose, so a private one added to orders later doesn't reach customers by itself. */
  private toCustomer(order: Stored): CustomerOrder {
    return {
      number: order.number,
      status: order.status,
      version: order.version,
      placedAt: order.createdAt,
      items: order.items.map(({ slug, name, size, color, photo, soldAs, price, quantity }) => ({
        slug,
        name,
        size,
        color,
        photo,
        soldAs,
        price,
        quantity,
      })),
      subtotal: order.subtotal,
      delivery: order.delivery,
      total: totalOf(order),
      lbpRate: order.lbpRate,
      contact: this.vault.readContact(order),
      cancelReason: order.cancelReason,
      cancelledBy: order.status === 'cancelled' ? (order.history.at(-1)?.side ?? null) : null,
    };
  }

  private async toAdmin(order: Stored): Promise<AdminOrder> {
    const customer = this.toCustomer(order);
    return {
      ...customer,
      items: customer.items.map((item, i) => ({ ...item, weightKg: order.items[i].weightKg })),
      account: await this.accountOf(order),
      history: order.history.map(({ status, at, side, delivery }) => ({ status, at, side, delivery })),
      intact: this.vault.isIntact(order),
    };
  }

  private async accountOf({ user }: Stored): Promise<AdminOrder['account']> {
    const found = await this.users.findById(user).select('name email').lean();
    return found && { name: found.name, email: found.email };
  }

  private toRow(order: Stored): OrderRow {
    const contact = this.vault.readContact(order);
    return {
      number: order.number,
      status: order.status,
      placedAt: order.createdAt,
      name: contact?.name ?? null,
      place: contact && `${contact.city}, ${contact.region}`,
      photos: order.items.flatMap(({ photo }) => (photo ? [photo] : [])).slice(0, 3),
      count: order.items.reduce((sum, { quantity }) => sum + quantity, 0),
      subtotal: order.subtotal,
      delivery: order.delivery,
      lbpRate: order.lbpRate,
    };
  }
}
