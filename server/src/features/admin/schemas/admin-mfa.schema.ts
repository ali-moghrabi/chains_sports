import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';
import { User } from '../../auth/schemas/user.schema.js';

/** One admin's authenticator app. scripts/admin.mjs creates it, so keep the field names in step. */
@Schema({ collection: 'admin_mfa' })
export class AdminMfa {
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true, unique: true })
  user: Types.ObjectId;

  /** SHA-256 of the one-time setup code. Removed once the app is connected. */
  @Prop({ type: String })
  setupHash?: string;

  @Prop({ type: Date })
  setupExpiresAt?: Date;

  /** The key shared with the authenticator app, encrypted. */
  @Prop({ type: String })
  secret?: string;

  /** Set once a code from the app has been confirmed. */
  @Prop({ type: Date })
  enabledAt?: Date;

  /** The 30-second step of the last accepted code, so no code works twice. */
  @Prop({ type: Number, default: 0 })
  lastStep: number;

  @Prop({ type: Number, default: 0 })
  attempts: number;

  @Prop({ type: Date })
  attemptsResetAt?: Date;
}

export type AdminMfaDocument = HydratedDocument<AdminMfa>;
export const AdminMfaSchema = SchemaFactory.createForClass(AdminMfa);
