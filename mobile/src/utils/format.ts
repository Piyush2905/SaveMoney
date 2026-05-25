import { CURRENCIES } from '../constants/currencies';

export const formatCurrency = (amount: number, currencyCode = 'USD') => {
  const currency = CURRENCIES.find((item) => item.code === currencyCode);
  const symbol = currency?.symbol ?? '$';
  return `${symbol}${amount.toFixed(2)}`;
};

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export const toNumber = (value: string | number) => {
  if (typeof value === 'number') {
    return value;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const normalizeText = (value: string) => value.trim().toLowerCase();

