/** "Grips & Straps" becomes "grips-straps", and "Déluge" becomes "deluge". */
export const toSlug = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** The separate words of some texts, in the form they are searched by. Only holds a-z and 0-9. */
export const toWords = (...texts: string[]): string[] => [
  ...new Set(texts.flatMap((text) => toSlug(text).split('-')).filter(Boolean)),
];
