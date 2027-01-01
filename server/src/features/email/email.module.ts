import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EmailStatus, EmailStatusSchema } from './email.schema.js';
import { EmailService } from './email.service.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: EmailStatus.name, schema: EmailStatusSchema }])],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
