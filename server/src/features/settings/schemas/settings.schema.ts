import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, type Types } from 'mongoose';
import { User } from '../../auth/schemas/user.schema.js';

/** The store's one settings document. The defaults count until an admin saves the page for the first time. */
@Schema({ collection: 'settings', timestamps: { createdAt: false, updatedAt: true } })
export class Settings {
  /** Always "store", so there can only be one. */
  @Prop({ type: String })
  _id: string;

  /** Where customers write to, with its country code, such as "+96171262186". */
  @Prop({ type: String, required: true, default: '+96171262186' })
  whatsapp: string;

  /** New orders are always emailed. These two can be turned off. */
  @Prop({ type: Boolean, default: true })
  emailOnConfirm: boolean;

  @Prop({ type: Boolean, default: true })
  emailOnCancel: boolean;

  @Prop({ type: Boolean, default: true })
  ordersOpen: boolean;

  /** What shoppers read while ordering is paused. Empty: a standard text. */
  @Prop({ type: String, default: '' })
  closedMessage: string;

  /** The least an order must come to without delivery, in US cents. 0: no minimum. */
  @Prop({ type: Number, default: 0, min: 0 })
  minOrder: number;

  @Prop({ type: SchemaTypes.ObjectId, ref: User.name })
  changedBy?: Types.ObjectId;

  updatedAt?: Date;
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);
