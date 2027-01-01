/**
 * "03 123 456", "+961 3 123456" and "009613123456" all become "+9613123456". Numbers from other
 * countries need their country code. null: not a phone number.
 */
export function toPhone(text: string): string | null {
  const typed = text.trim();
  if (!/^\+?[\d\s().-]+$/.test(typed)) return null;
  let digits = typed.replace(/\D/g, '');
  const international = typed.startsWith('+') || digits.startsWith('00');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (international && !digits.startsWith('961')) return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  // Someone may write the country code without a plus.
  if (international || (digits.startsWith('961') && digits.length > 8)) digits = digits.slice(3);
  digits = digits.replace(/^0/, '');
  return /^[1-9]\d{6,7}$/.test(digits) ? `+961${digits}` : null;
}
