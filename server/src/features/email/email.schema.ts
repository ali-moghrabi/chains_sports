import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** Whether order emails arrive at the moment, so a problem shows in the dashboard and not only in the logs. */
@Schema({ collection: 'email_status' })
export class EmailStatus {
  /** Always "store". */
  @Prop({ type: String })
  _id: string;

  /** null: the last email went out. */
  @Prop({ type: String, default: null })
  problem: string | null;

  @Prop({ type: Date, required: true })
  at: Date;
}

export const EmailStatusSchema = SchemaFactory.createForClass(EmailStatus);
