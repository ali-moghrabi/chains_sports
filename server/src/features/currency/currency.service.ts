import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Currency } from './schemas/currency.schema.js';

const ID = 'store';

@Injectable()
export class CurrencyService {
  private readonly logger = new Logger(CurrencyService.name);

  constructor(@InjectModel(Currency.name) private readonly currency: Model<Currency>) {}

  async get(): Promise<{ lbpRate: number | null; changedAt: Date | null }> {
    const found = await this.currency.findById(ID).lean();
    return { lbpRate: found?.lbpRate ?? null, changedAt: found?.updatedAt ?? null };
  }

  async save(lbpRate: number | null, adminId: string) {
    await this.currency.updateOne({ _id: ID }, { lbpRate, changedBy: adminId }, { upsert: true });
    this.logger.log(`Admin ${adminId} set the LBP rate to ${lbpRate ?? 'off'}`);
    return this.get();
  }
}
