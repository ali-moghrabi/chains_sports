import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
import type { Env } from '../../config/env.js';
import { SecretBox } from '../admin/secret-box.js';
import type { Order } from './schemas/order.schema.js';

export type Contact = { name: string; phone: string; region: string; city: string; address: string; note: string };
type Sealed = Omit<Order, 'seal' | 'createdAt'>;

/**
 * The only place that knows ORDERS_SECRET.
 * - Contact details are encrypted, not hashed, because the shop has to read them to deliver.
 * - Orders are signed with a keyed hash, so a price or status changed directly in the database is noticed.
 * - Phone numbers are hashed for searching. The key keeps anyone from trying all numbers against it.
 */
@Injectable()
export class OrderVault {
  private readonly logger = new Logger(OrderVault.name);
  private readonly box: SecretBox;
  private readonly sealKey: Buffer;
  private readonly phoneKey: Buffer;

  constructor(config: ConfigService<Env, true>) {
    const secret = config.get('ORDERS_SECRET', { infer: true });
    const key = (purpose: string) => Buffer.from(hkdfSync('sha256', secret, '', purpose, 32));
    this.box = new SecretBox(secret, 'chains-sports order contact v1');
    this.sealKey = key('chains-sports order seal v1');
    this.phoneKey = key('chains-sports order phone v1');
  }

  hideContact = (contact: Contact, number: string): string => this.box.seal(JSON.stringify(contact), number);

  /** null when it can't be read, which means ORDERS_SECRET is not the one the order was made with. */
  readContact({ contact, number }: Pick<Order, 'contact' | 'number'>): Contact | null {
    try {
      return JSON.parse(this.box.open(contact, number)) as Contact;
    } catch {
      this.logger.error(`Can't read the contact details of order ${number}. Was ORDERS_SECRET changed?`);
      return null;
    }
  }

  hashPhone = (phone: string): string => createHmac('sha256', this.phoneKey).update(phone).digest('base64url');

  seal(order: Sealed): string {
    // Written out field by field and in a fixed order, so the same order always gives the same text.
    const text = JSON.stringify([
      order.number,
      String(order.user),
      order.requestId,
      order.status,
      order.version,
      order.items.map((item) => [
        String(item.product),
        item.slug,
        item.name,
        item.size,
        item.color,
        item.photo,
        item.soldAs,
        item.price,
        item.quantity,
        item.weightKg,
        item.taken,
      ]),
      order.subtotal,
      order.delivery,
      order.lbpRate,
      order.contact,
      order.phoneHash,
      order.cancelReason,
      order.history.map(({ status, at, by, side, delivery }) => [status, at.toISOString(), String(by), side, delivery]),
    ]);
    return createHmac('sha256', this.sealKey).update(text).digest('base64url');
  }

  isIntact(order: Order): boolean {
    const expected = Buffer.from(this.seal(order));
    const found = Buffer.from(order.seal);
    const intact = expected.length === found.length && timingSafeEqual(expected, found);
    if (!intact) this.logger.error(`Order ${order.number} was changed outside the store, or ORDERS_SECRET was`);
    return intact;
  }
}
