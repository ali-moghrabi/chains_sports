import { formatLbp, formatUsd } from '../../common/money.js';
import { BRAND, button, DISPLAY, emailPage, escapeHtml, INK, LINE, STEEL, table } from '../email/email-html.js';
import type { Contact } from './order-vault.js';
import type { Order, OrderItem } from './schemas/order.schema.js';

type Content = {
  order: Pick<Order, 'number' | 'items' | 'subtotal' | 'delivery' | 'lbpRate'>;
  contact: Pick<Contact, 'name' | 'city' | 'region'> | null;
  /** The website's address, without a slash at the end. */
  site: string;
  whatsapp: string;
};

/** The same steps as on the order page. */
const STEPS = ['Ordered', 'Delivery price', 'Confirmed', 'Delivered'];
const DONE = 3;

const details = ({ quantity, color, size }: OrderItem) =>
  [`Quantity ${quantity}`, color, size && `Size ${size}`].filter(Boolean).join(', ');

/**
 * What the customer gets once their order is final. The phone number and the street stay out of it, as
 * in every email: orders keep them encrypted, and an account's email address was never checked.
 */
export function orderConfirmedEmail({ order, contact, site, whatsapp }: Content) {
  const { number, items, subtotal, lbpRate } = order;
  const delivery = order.delivery ?? 0;
  const total = subtotal + delivery;
  const firstName = contact?.name.trim().split(/\s+/)[0];
  const thanks = firstName ? `Thank you, ${firstName}.` : 'Thank you.';
  const text = `${thanks} We’re getting your order ready${contact ? ` for ${contact.city}` : ''}. Pay in cash when it arrives.`;
  const page = `${site}/orders/${number}`;
  const chat = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi, I have a question about my order ${number}.`)}`;

  const lbp = (cents: number, style = `font-size:14px;color:${STEEL}`) =>
    lbpRate && cents ? `<br><span style="font-weight:normal;${style}">${formatLbp(cents, lbpRate)}</span>` : '';
  const heading = (words: string) => `<h2 style="margin:0;font-size:22px;line-height:28px">${words}</h2>`;
  const right = 'padding-left:12px;font-weight:bold;white-space:nowrap;vertical-align:top';

  const steps = STEPS.map((step, i) => {
    const color = i < DONE ? BRAND : '#4a4a46';
    return (
      `<td width="25%" style="padding:0 ${i === STEPS.length - 1 ? 0 : 6}px 0 0;vertical-align:top">` +
      table(`<tr><td height="10" bgcolor="${color}" style="background:${color};font-size:0;line-height:10px">&nbsp;</td></tr>`) +
      `<p style="margin:10px 0 0;font-size:13px;line-height:17px;color:${i < DONE ? '#ffffff' : '#b9b8b0'}">${step}</p></td>`
    );
  }).join('');

  const products = items
    .map((item) => {
      const photo = item.photo
        ? `<img src="${escapeHtml(item.photo)}" width="76" height="76" alt="" style="display:block;width:76px;height:76px;object-fit:cover;border:0">`
        : '&nbsp;';
      return `<tr><td width="76" style="width:76px;padding:18px 0;border-bottom:1px solid ${LINE};vertical-align:top">${table(
        `<tr><td width="76" height="76" bgcolor="#e8e6de" style="width:76px;height:76px;background:#e8e6de">${photo}</td></tr>`,
      )}</td>
<td style="padding:18px 0 18px 16px;border-bottom:1px solid ${LINE};vertical-align:top;word-break:break-word"><strong>${escapeHtml(item.name)}</strong><br><span style="font-size:15px;color:${STEEL}">${escapeHtml(details(item))}</span></td>
<td align="right" style="padding-top:18px;padding-bottom:18px;border-bottom:1px solid ${LINE};${right}">${formatUsd(item.price * item.quantity)}${lbp(item.price * item.quantity)}</td></tr>`;
    })
    .join('');

  const sum = (label: string, cents: number, words = formatUsd(cents)) =>
    `<tr><td style="padding-top:16px;vertical-align:top">${label}</td><td align="right" style="padding-top:16px;${right}">${words}${lbp(cents)}</td></tr>`;

  const rows = `<tr><td class="pad" bgcolor="${INK}" style="background:${INK};padding:36px 24px 40px;color:#ffffff;font-size:17px;line-height:26px">
<h1 class="big" style="margin:0 0 18px;${DISPLAY};font-size:35px;line-height:1.02">Your order is <span style="color:${BRAND}">confirmed</span></h1>
<p style="margin:0 0 30px">${escapeHtml(text)}</p>
${table(`<tr>${steps}</tr>`, 'margin-bottom:32px')}
${button('View your order', page)}
</td></tr>
<tr><td class="pad" bgcolor="#ffffff" style="background:#ffffff;padding:34px 24px 30px;font-size:16px;line-height:23px">
${heading('What you ordered')}
<p style="margin:4px 0 6px;font-size:15px;color:${STEEL}">Order ${number}</p>
${table(products)}
${table(sum('Products', subtotal) + sum('Delivery', delivery, delivery ? undefined : 'Free'))}
</td></tr>
<tr><td class="pad" bgcolor="${BRAND}" style="background:${BRAND};padding:24px;color:${INK}">
${table(`<tr><td style="font-size:17px;line-height:23px;font-weight:bold;vertical-align:middle">To pay in cash on&nbsp;delivery</td>
<td align="right" style="padding-left:12px;font-size:32px;line-height:36px;font-weight:bold;white-space:nowrap">${formatUsd(total)}${lbp(total, `font-size:15px;line-height:20px;color:${INK}`)}</td></tr>`)}
</td></tr>
<tr><td class="pad" bgcolor="#ffffff" style="background:#ffffff;padding:34px 24px 38px;font-size:16px;line-height:24px">
${
  contact
    ? `${heading('Delivery to')}
<p style="margin:8px 0 30px"><strong>${escapeHtml(contact.name)}</strong><br>${escapeHtml(`${contact.city}, ${contact.region}`)}<br><span style="font-size:15px;color:${STEEL}">Your full address and phone number are on your order page.</span></p>`
    : ''
}
${heading('Something not right?')}
<p style="margin:8px 0 0">Tell us before we send it: <a href="${escapeHtml(chat)}" style="color:${INK};font-weight:bold;text-decoration:underline">message us on WhatsApp</a>.</p>
</td></tr>`;

  const both = (cents: number) => `${formatUsd(cents)}${lbpRate && cents ? ` (${formatLbp(cents, lbpRate)})` : ''}`;
  return {
    subject: `Your order ${number} is confirmed`,
    html: emailPage({
      title: 'Your order is confirmed',
      preview: `${formatUsd(total)} to pay in cash when it arrives.`,
      rows,
      footer: 'You got this email because you ordered from our website.',
    }),
    // For apps that show no HTML. Spam filters also trust an email more when it has both.
    text: [
      'YOUR ORDER IS CONFIRMED',
      text,
      `Order ${number}`,
      items.map((item) => `${item.name}\n${details(item)}: ${both(item.price * item.quantity)}`).join('\n\n'),
      `Products: ${both(subtotal)}\nDelivery: ${delivery ? both(delivery) : 'Free'}\nTo pay in cash on delivery: ${both(total)}`,
      ...(contact ? [`Delivery to: ${contact.name}, ${contact.city}, ${contact.region}`] : []),
      `See your order: ${page}`,
      `Something not right? Message us on WhatsApp: ${chat}`,
      'Chains Sports, Lebanon',
    ].join('\n\n'),
  };
}
