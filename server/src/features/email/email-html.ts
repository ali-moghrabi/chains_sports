/** Names of customers and products end up in emails, so nothing in them may count as HTML. */
export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

// The colors of the website.
export const INK = '#0b0b0b';
export const BRAND = '#f5b800';
export const CHALK = '#f6f5f0';
export const STEEL = '#5f5f5a';
export const LINE = '#e3e0d8';
/** For headings. Apps that can't load the website's font use a heavy one of their own. */
export const DISPLAY = `font-family:Archivo,'Arial Black',Arial,sans-serif;font-weight:800;font-stretch:125%;text-transform:uppercase;letter-spacing:-0.02em`;

/** A table that only places things, so screen readers don't announce it as one. */
export const table = (rows: string, style = ''): string =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${style}">${rows}</table>`;

export const button = (label: string, href: string): string =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${BRAND}" style="background:${BRAND}"><a href="${escapeHtml(href)}" style="display:inline-block;padding:16px 28px;color:${INK};font-size:16px;line-height:20px;font-weight:bold;text-decoration:none">${escapeHtml(label)}</a></td></tr></table>`;

type Page = {
  title: string;
  /** What the inbox shows after the subject. */
  preview: string;
  /** Rows of the 600 px wide table, as ready HTML: everything from outside must have gone through escapeHtml. */
  rows: string;
  /** Why someone gets this email, as ready HTML. */
  footer?: string;
};

/**
 * The frame of every email: the black bar with the name on top, and the small print below. Tables and
 * inline styles, because many email apps understand nothing newer.
 */
export const emailPage = ({ title, preview, rows, footer = '' }: Page): string => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no"><title>${escapeHtml(title)}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap');
:root{color-scheme:light only}
@media (min-width:560px){.pad{padding-left:40px!important;padding-right:40px!important}.big{font-size:50px!important}}
</style>
<!--[if mso]><style>*{font-family:Arial,sans-serif!important}</style><![endif]-->
</head>
<body style="margin:0;padding:0;background:${CHALK};color:${INK};font-family:Archivo,Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;color:${CHALK}">${escapeHtml(preview)}${'&#847;&zwnj;&nbsp;'.repeat(60)}</div>
${table(`<tr><td align="center" style="padding:0">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
${table(
  `<tr><td class="pad" bgcolor="${INK}" style="background:${INK};padding:22px 24px;${DISPLAY};font-size:20px;line-height:24px;color:#ffffff">Chains <span style="color:${BRAND}">Sports</span></td></tr>
${rows}
<tr><td class="pad" style="padding:26px 24px 40px;font-size:14px;line-height:21px;color:${STEEL}">${footer ? `${footer}<br>` : ''}Chains Sports, Lebanon</td></tr>`,
  `max-width:600px;margin:0 auto`,
)}
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>`, `background:${CHALK}`)}
</body></html>`;

type Row = { label: string; value: string };
type Note = { title: string; text: string; rows?: Row[]; button?: { label: string; href: string } };

/** A plain message, for the shop's own team. */
export function emailHtml({ title, text, rows = [], button: link }: Note): string {
  const lines = rows.map(
    ({ label, value }) =>
      `<tr><td style="padding:12px 16px 12px 0;border-top:1px solid ${LINE};vertical-align:top">${escapeHtml(label)}</td>` +
      `<td align="right" style="padding:12px 0;border-top:1px solid ${LINE};vertical-align:top;font-weight:bold;white-space:nowrap">${escapeHtml(value)}</td></tr>`,
  );
  return emailPage({
    title,
    preview: text,
    rows: `<tr><td class="pad" bgcolor="#ffffff" style="background:#ffffff;padding:32px 24px;font-size:16px;line-height:24px">
<h1 style="margin:0 0 10px;font-size:24px;line-height:30px">${escapeHtml(title)}</h1>
<p style="margin:0 0 24px">${escapeHtml(text)}</p>
${lines.length ? table(lines.join(''), 'margin-bottom:28px') : ''}
${link ? button(link.label, link.href) : ''}
</td></tr>`,
  });
}
