import type { FieldFormat } from './documentSchemas.ts';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const AMOUNT_PATTERN = /^(-?)((?:\d{1,3}(?:,\d{3})+|\d+))(?:\.(\d{1,2}))?$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FEBRUARY = 2;
const MONTHS_PER_YEAR = 12;
const CENTS_PER_UNIT = 100;
const LEAP_YEAR_CYCLE = 4;
const CENTURY = 100;
const LEAP_CENTURY_CYCLE = 400;
const THIRTY_DAY_MONTHS = new Set([4, 6, 9, 11]);
const DAYS_IN_LONG_MONTH = 31;
const DAYS_IN_SHORT_MONTH = 30;
const DAYS_IN_FEBRUARY = 28;
const DAYS_IN_LEAP_FEBRUARY = 29;
const ORDINAL_TEENS_START = 11;
const ORDINAL_TEENS_END = 13;
const ORDINAL_SUFFIXES: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' };
const TEN = 10;

const isLeapYear = (year: number): boolean =>
  (year % LEAP_YEAR_CYCLE === 0 && year % CENTURY !== 0) || year % LEAP_CENTURY_CYCLE === 0;

export const daysInMonth = (year: number, month: number): number => {
  if (month === FEBRUARY) {
    return isLeapYear(year) ? DAYS_IN_LEAP_FEBRUARY : DAYS_IN_FEBRUARY;
  }
  return THIRTY_DAY_MONTHS.has(month) ? DAYS_IN_SHORT_MONTH : DAYS_IN_LONG_MONTH;
};

const ordinalOf = (day: number): string => {
  const isTeen = day % CENTURY >= ORDINAL_TEENS_START && day % CENTURY <= ORDINAL_TEENS_END;
  const suffix = isTeen ? 'th' : (ORDINAL_SUFFIXES[day % TEN] ?? 'th');
  return `${day}${suffix}`;
};

const padTwo = (value: number): string => String(value).padStart(2, '0');

const dateProblemOf = (value: string): string | null => {
  const match = ISO_DATE_PATTERN.exec(value);
  if (match === null) {
    return 'Enter the date as YYYY-MM-DD, for example 2025-02-28.';
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (month < 1 || month > MONTHS_PER_YEAR) {
    return `There is no month ${month}. Enter a real date as YYYY-MM-DD, for example 2025-02-28.`;
  }
  const lastDay = daysInMonth(year, month);
  if (day < 1 || day > lastDay) {
    const monthName = MONTH_NAMES[month - 1] ?? '';
    const complaint =
      day < 1
        ? `There is no day ${day} in ${monthName}.`
        : `${monthName} has no ${ordinalOf(day)}.`;
    return `${complaint} Enter a real date as YYYY-MM-DD, for example ${year}-${padTwo(month)}-${padTwo(lastDay)}.`;
  }
  return null;
};

export const parseAmountToCents = (value: string): number | null => {
  const match = AMOUNT_PATTERN.exec(value.trim());
  if (match === null) {
    return null;
  }
  const [, sign, wholePart, fraction] = match;
  const whole = Number((wholePart ?? '').replaceAll(',', ''));
  const cents = Number((fraction ?? '').padEnd(2, '0'));
  const total = whole * CENTS_PER_UNIT + cents;
  return sign === '-' ? -total : total;
};

export const formatCents = (cents: number): string => {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(cents);
  const whole = Math.floor(absolute / CENTS_PER_UNIT);
  return `${sign}${whole}.${padTwo(absolute % CENTS_PER_UNIT)}`;
};

export const formatCentsForDisplay = (cents: number): string => {
  const plain = formatCents(cents);
  const [whole = '', fraction = ''] = plain.split('.');
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${fraction}`;
};

export const fieldProblemOf = (format: FieldFormat, value: string): string | null => {
  const trimmed = value.trim();
  switch (format) {
    case 'date':
      return dateProblemOf(trimmed);
    case 'amount':
      return parseAmountToCents(trimmed) === null
        ? 'Enter an amount such as 1180.00, with at most two decimals.'
        : null;
    case 'currency':
      return CURRENCY_PATTERN.test(trimmed)
        ? null
        : 'Use a three-letter currency code in capitals, such as GBP or USD.';
    case 'email':
      return EMAIL_PATTERN.test(trimmed)
        ? null
        : 'Enter an email address such as name@example.com.';
    case 'text':
      return trimmed === '' ? 'This field cannot be empty.' : null;
    default:
      return null;
  }
};

export const normalizeFieldValue = (format: FieldFormat, value: string): string => {
  const trimmed = value.trim();
  if (format === 'amount') {
    const cents = parseAmountToCents(trimmed);
    return cents === null ? trimmed : formatCents(cents);
  }
  return format === 'currency' ? trimmed.toUpperCase() : trimmed;
};
