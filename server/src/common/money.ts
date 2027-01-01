const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** 2550 becomes "$25.50". */
export const formatUsd = (cents: number): string => usd.format(cents / 100);

/** 2550 at 89,500 pounds a dollar becomes "LBP 2,282,000". The same rounding as on the website. */
export const formatLbp = (cents: number, rate: number): string =>
  `LBP ${(cents && Math.max(1000, Math.round((cents * rate) / 100_000) * 1000)).toLocaleString('en-US')}`;
