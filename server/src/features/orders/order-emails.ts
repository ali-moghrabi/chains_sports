import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { formatUsd as money } from '../../common/money.js';
import type { Env } from '../../config/env.js';
import { emailHtml } from '../email/email-html.js';
import { EmailService } from '../email/email.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { orderConfirmedEmail } from './order-confirmed-email.js';
import { OrderVault } from './order-vault.js';
import type { Order } from './schemas/order.schema.js';

type News = 'placed' | 'confirmed' | 'cancelled';

/**
 * Tells the shop by email what a customer did, and the customer that their order is final. The phone number and the street address stay out of it:
 * they are encrypted in the database, and an email would leave a readable copy in every inbox.
 */
@Injectable()
export class OrderEmails {
  private readonly logger = new Logger(OrderEmails.name);
  private readonly site: string;

  constructor(
    config: ConfigService<Env, true>,
    private readonly settings: SettingsService,
    private readonly email: EmailService,
    private readonly vault: OrderVault,
  ) {
    this.site = config.get('SITE_URL', { infer: true }).replace(/\/+$/, '');
  }

  /** Not awaited by the orders, so a slow email never makes a customer wait. */
  async tell(news: News, order: Order): Promise<void> {
    try {
      const { emailOnConfirm, emailOnCancel } = await this.settings.get();
      if ((news === 'confirmed' && !emailOnConfirm) || (news === 'cancelled' && !emailOnCancel)) return;
      // Without Gmail there is nothing to try. The settings page says that it is missing.
      const to = this.email.address;
      if (!to) return;
      await this.email.sendLater({ to, ...this.write(news, order) });
    } catch (error) {
      this.logger.error(`No email about order ${order.number}`, error);
    }
  }

  /** Tells the customer that their order is final. Not awaited either. */
  async thank(order: Order, to: string): Promise<void> {
    try {
      if (!this.email.address) return;
      const { whatsapp } = await this.settings.get();
      const contact = this.vault.readContact(order);
      await this.email.sendLater({ to, ...orderConfirmedEmail({ order, contact, site: this.site, whatsapp }) });
    } catch (error) {
      this.logger.error(`The customer got no email about order ${order.number}`, error);
    }
  }

  private write(news: News, { number, contact, items, subtotal, delivery }: Order) {
    const customer = this.vault.readContact({ number, contact });
    // On one line, because it goes into the subject.
    const name = customer?.name.replace(/\s+/g, ' ') ?? 'A customer';
    const place = customer ? `${customer.city}, ${customer.region}` : 'an unknown place';
    const words = {
      placed: {
        subject: `New order ${number} from ${name}`,
        title: `New order from ${name}`,
        text: `Delivery to ${place}. Set the delivery price so the customer can confirm the order.`,
        button: 'Set the delivery price',
      },
      confirmed: {
        subject: `${name} confirmed order ${number}`,
        title: `${name} confirmed the order`,
        text: `It’s final now. Get it ready for delivery to ${place}.`,
        button: 'Open the order',
      },
      cancelled: {
        subject: `${name} cancelled order ${number}`,
        title: `${name} cancelled the order`,
        text: 'Don’t send it. The products are back in stock.',
        button: 'Open the order',
      },
    }[news];
    return {
      subject: words.subject,
      html: emailHtml({
        title: words.title,
        text: words.text,
        rows: [
          { label: 'Order', value: number },
          ...items.map(({ name: product, color, size, quantity, price }) => ({
            label: `${quantity} x ${[product, color, size && `size ${size}`].filter(Boolean).join(', ')}`,
            value: money(price * quantity),
          })),
          { label: 'Products', value: money(subtotal) },
          { label: 'Delivery', value: delivery === null ? 'Not priced yet' : delivery ? money(delivery) : 'Free' },
          ...(delivery === null ? [] : [{ label: 'Total', value: money(subtotal + delivery) }]),
        ],
        button: { label: words.button, href: `${this.site}/admin/orders/${number}` },
      }),
    };
  }
}
