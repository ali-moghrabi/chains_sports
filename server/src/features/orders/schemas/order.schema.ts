import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, type Types } from 'mongoose';
import { User } from '../../auth/schemas/user.schema.js';
import { Product, SOLD_AS } from '../../products/schemas/product.schema.js';

/**
 * pending: the shop still has to set the delivery price.
 * quoted: the shop accepted the order with a delivery price, and the customer still has to agree.
 * confirmed: both agreed. delivered and cancelled are the two ends.
 */
export const ORDER_STATUSES = ['pending', 'quoted', 'confirmed', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** A copy of what was ordered, so later changes to the product never change an order. */
@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: SchemaTypes.ObjectId, ref: Product.name, required: true })
  product: Types.ObjectId;

  @Prop({ type: String, required: true })
  slug: string;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, default: null })
  size: string | null;

  @Prop({ type: String, default: null })
  color: string | null;

  @Prop({ type: String, default: null })
  photo: string | null;

  @Prop({ type: String, enum: SOLD_AS, required: true })
  soldAs: (typeof SOLD_AS)[number];

  /** For one, in US cents. */
  @Prop({ type: Number, required: true, min: 1 })
  price: number;

  @Prop({ type: Number, required: true, min: 1 })
  quantity: number;

  /** For one. null when the product has no weight filled in. */
  @Prop({ type: Number, default: null })
  weightKg: number | null;

  /** How many came off the product's stock for this order, to give back if it is cancelled. */
  @Prop({ type: Number, required: true, default: 0 })
  taken: number;
}

@Schema({ _id: false })
export class OrderEvent {
  @Prop({ type: String, enum: ORDER_STATUSES, required: true })
  status: OrderStatus;

  @Prop({ type: Date, required: true })
  at: Date;

  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  by: Types.ObjectId;

  @Prop({ type: String, enum: ['customer', 'store'], required: true })
  side: 'customer' | 'store';

  /** The delivery price at that moment, in US cents. */
  @Prop({ type: Number, default: null })
  delivery: number | null;
}

@Schema({ timestamps: true })
export class Order {
  /** Random, such as CS-7K4M2QXP, so it tells nobody how many orders there are. */
  @Prop({ type: String, required: true, unique: true })
  number: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  user: Types.ObjectId;

  /** Made by the browser for each checkout. The same one twice gives the same order. */
  @Prop({ type: String, required: true })
  requestId: string;

  @Prop({ type: String, enum: ORDER_STATUSES, required: true })
  status: OrderStatus;

  /** Goes up with every change. An answer to an older version is refused. */
  @Prop({ type: Number, required: true })
  version: number;

  @Prop({ type: [SchemaFactory.createForClass(OrderItem)], required: true })
  items: OrderItem[];

  /** In US cents, like every amount here. */
  @Prop({ type: Number, required: true, min: 1 })
  subtotal: number;

  /** null until the shop has set it. */
  @Prop({ type: Number, default: null, min: 0 })
  delivery: number | null;

  /** The LBP rate the customer sees and agrees to. It stays when the shop's rate changes later. */
  @Prop({ type: Number, default: null })
  lbpRate: number | null;

  /** Name, phone and address, encrypted. Only OrderVault can read it. */
  @Prop({ type: String, required: true })
  contact: string;

  /** A keyed hash of the phone number, to find a customer's orders without storing the number itself. */
  @Prop({ type: String, required: true })
  phoneHash: string;

  @Prop({ type: String, default: '' })
  cancelReason: string;

  @Prop({ type: [SchemaFactory.createForClass(OrderEvent)], required: true })
  history: OrderEvent[];

  /** A keyed hash of everything above. It stops matching when anything is changed outside this server. */
  @Prop({ type: String, required: true })
  seal: string;

  createdAt: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

OrderSchema.index({ user: 1, requestId: 1 }, { unique: true });
// A customer's own orders, and the dashboard's lists, newest first.
OrderSchema.index({ user: 1, createdAt: -1 });
OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ phoneHash: 1, createdAt: -1 });
