import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, type Types } from 'mongoose';
import { User } from './user.schema.js';

/** One document per signed-in browser. Deleting it signs that browser out. */
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Session {
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true, index: true })
  user: Types.ObjectId;

  /** MongoDB deletes the document by itself soon after this time. */
  @Prop({ type: Date, required: true, expires: 0 })
  expiresAt: Date;
}

export const SessionSchema = SchemaFactory.createForClass(Session);
