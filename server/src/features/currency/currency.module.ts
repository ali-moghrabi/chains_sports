import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminCurrencyController, CurrencyController } from './currency.controller.js';
import { CurrencyService } from './currency.service.js';
import { Currency, CurrencySchema } from './schemas/currency.schema.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: Currency.name, schema: CurrencySchema }])],
  controllers: [CurrencyController, AdminCurrencyController],
  providers: [CurrencyService],
  exports: [CurrencyService],
})
export class CurrencyModule {}
