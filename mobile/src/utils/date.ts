import { endOfMonth, format, isValid, parseISO, startOfMonth } from 'date-fns';

export const nowIso = () => new Date().toISOString();

export const monthKey = (date = new Date()) => format(date, 'yyyy-MM');

export const toMonthRange = (date = new Date()) => ({
  start: startOfMonth(date).toISOString(),
  end: endOfMonth(date).toISOString(),
});

export const safeDate = (value: string | Date) => {
  const date = typeof value === 'string' ? parseISO(value) : value;
  return isValid(date) ? date : new Date();
};

export const readableDate = (value: string | Date) =>
  format(safeDate(value), 'dd MMM yyyy');

export const monthLabel = (value: string | Date) =>
  format(safeDate(value), 'MMM yyyy');

