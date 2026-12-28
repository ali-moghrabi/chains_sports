import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, type Types } from 'mongoose';
import { Session } from '../../auth/schemas/session.schema.js';
import { User } from '../../auth/schemas/user.schema.js';

/** Proof that an admin entered an authenticator code in this browser. */
@Schema({ collection: 'admin_sessions' })
export class AdminSession {
  /** SHA-256 of the cookie, so a copy of the database holds no working cookies. */
  @Prop({ type: String, required: true, unique: true })
  tokenHash: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true, index: true })
  user: Types.ObjectId;

  /** The login it belongs to. It stops working when that login ends. */
  @Prop({ type: SchemaTypes.ObjectId, ref: Session.name, required: true })
  loginSession: Types.ObjectId;

  @Prop({ type: Date, required: true })
  lastUsedAt: Date;

  /** MongoDB deletes the document by itself soon after this time. */
  @Prop({ type: Date, required: true, expires: 0 })
  expiresAt: Date;
}

export const AdminSessionSchema = SchemaFactory.createForClass(AdminSession);
