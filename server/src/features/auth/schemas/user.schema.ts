import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export const USER_ROLES = ['customer', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

@Schema({ timestamps: true })
export class User {
  @Prop({ type: String, required: true, trim: true, maxlength: 80 })
  name: string;

  /** Always trimmed and in lower case. The unique index allows one account per email. */
  @Prop({ type: String, required: true, trim: true, lowercase: true, unique: true })
  email: string;

  /** Left out of every query unless it asks with `.select('+passwordHash')`. */
  @Prop({ type: String, required: true, select: false })
  passwordHash: string;

  /** Only scripts/admin.mjs changes this. No route may accept it from a request. */
  @Prop({ type: String, enum: USER_ROLES, required: true, default: 'customer' })
  role: UserRole;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);
