import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { SaveSettingsDto } from './dto/settings.dto.js';
import { Settings } from './schemas/settings.schema.js';

const ID = 'store';

export type StoreSettings = Omit<Settings, '_id' | 'changedBy' | 'updatedAt'> & { changedAt: Date | null };
/** What everyone may know. The email switches are not in it. */
export type PublicSettings = Pick<StoreSettings, 'whatsapp' | 'ordersOpen' | 'closedMessage' | 'minOrder'>;

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(@InjectModel(Settings.name) private readonly settings: Model<Settings>) {}

  async get(): Promise<StoreSettings> {
    // Not lean(), so a value that was never saved comes out as its default.
    const found = (await this.settings.findById(ID)) ?? new this.settings({ _id: ID });
    const { whatsapp, emailOnConfirm, emailOnCancel, ordersOpen, closedMessage, minOrder, updatedAt } = found;
    return {
      whatsapp,
      emailOnConfirm,
      emailOnCancel,
      ordersOpen,
      closedMessage,
      minOrder,
      changedAt: updatedAt ?? null,
    };
  }

  /** Names every field on purpose, so a private setting added later doesn't reach the store by itself. */
  async getPublic(): Promise<PublicSettings> {
    const { whatsapp, ordersOpen, closedMessage, minOrder } = await this.get();
    return { whatsapp, ordersOpen, closedMessage, minOrder };
  }

  async save(dto: SaveSettingsDto, adminId: string): Promise<StoreSettings> {
    await this.settings.updateOne({ _id: ID }, { $set: { ...dto, changedBy: adminId } }, { upsert: true });
    this.logger.log(`Admin ${adminId} changed the settings`);
    return this.get();
  }
}
