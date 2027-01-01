import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, type Types } from 'mongoose';
import { User } from '../../auth/schemas/user.schema.js';

/** The store's one currency setting. */
@Schema({ collection: 'currency', timestamps: { createdAt: false, updatedAt: true } })
export class Currency {
  /** Always "store", so there can only be one. */
  @Prop({ type: String })
  _id: string;

  /** How many Lebanese pounds one US dollar is. null: the store shows dollars only. */
  @Prop({ type: Number, default: null })
  lbpRate: number | null;

  @Prop({ type: SchemaTypes.ObjectId, ref: User.name })
  changedBy?: Types.ObjectId;

  updatedAt?: Date;
}

export const CurrencySchema = SchemaFactory.createForClass(Currency);
