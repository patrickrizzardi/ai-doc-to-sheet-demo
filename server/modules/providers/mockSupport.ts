import { daysInMonth, formatCents } from '@shared/validation/fieldValidators.ts';

export interface Found {
  readonly value: string;
  readonly quote: string;
  readonly confidence?: 'high' | 'low';
  readonly reason?: string;
}

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];
const MONTH_DISPLAY_NAMES = MONTH_NAMES.map(
  (name) => `${name.charAt(0).toUpperCase()}${name.slice(1)}`,
);
const DAY_FIRST_DATE = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MONTH_NAME_DATE = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\.?,?\s+(\d{4})$/i;
const MONTH_NAME_DAY_DATE = /^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i;
const AMOUNT_AT_LINE_END = /([\d,]*\d\.\d{2})\s*$/;
const MONTH_COUNT = 12;
const TWO_DIGIT_YEAR_BASE = 2000;
const MILLISECONDS_PER_DAY = 86_400_000;
const FIRST_DAY_OF_MONTH = 1;

export interface ParsedDate {
  readonly iso: string;
  readonly isAmbiguous: boolean;
}

const padTwo = (value: number): string => String(value).padStart(2, '0');

const isoOf = (year: number, month: number, day: number): string =>
  `${year}-${padTwo(month)}-${padTwo(day)}`;

const monthNumberOf = (name: string): number | null => {
  const lowered = name.toLowerCase();
  const index = MONTH_NAMES.findIndex(
    (month) => month === lowered || month.startsWith(lowered.slice(0, 3)),
  );
  return index === -1 || lowered.length < 3 ? null : index + 1;
};

const fromNumericParts = (match: RegExpExecArray): ParsedDate => {
  const [first, second, yearText] = [Number(match[1]), Number(match[2]), match[3] ?? ''];
  const year = yearText.length === 2 ? TWO_DIGIT_YEAR_BASE + Number(yearText) : Number(yearText);
  if (second > MONTH_COUNT) {
    return { iso: isoOf(year, first, second), isAmbiguous: false };
  }
  return { iso: isoOf(year, second, first), isAmbiguous: first <= MONTH_COUNT };
};

export const parseLooseDate = (raw: string): ParsedDate | null => {
  const trimmed = raw.trim();
  if (ISO_DATE.test(trimmed)) {
    return { iso: trimmed, isAmbiguous: false };
  }
  const numeric = DAY_FIRST_DATE.exec(trimmed);
  if (numeric !== null) {
    return fromNumericParts(numeric);
  }
  const dayFirst = DAY_MONTH_NAME_DATE.exec(trimmed);
  const monthFirst = MONTH_NAME_DAY_DATE.exec(trimmed);
  const [day, monthName, year] =
    dayFirst === null
      ? [monthFirst?.[2], monthFirst?.[1], monthFirst?.[3]]
      : [dayFirst[1], dayFirst[2], dayFirst[3]];
  const month = monthName === undefined ? null : monthNumberOf(monthName);
  if (day === undefined || year === undefined || month === null) {
    return null;
  }
  return { iso: isoOf(Number(year), month, Number(day)), isAmbiguous: false };
};

export const lastDayOfMonthOf = (iso: string): { readonly iso: string; readonly label: string } => {
  const [year = 0, month = 1] = iso.split('-').map(Number);
  const day = daysInMonth(year, month);
  return { iso: isoOf(year, month, day), label: `${day} ${MONTH_DISPLAY_NAMES[month - 1] ?? ''}` };
};

export const addDaysTo = (iso: string, days: number): string => {
  const [year = 0, month = FIRST_DAY_OF_MONTH, day = FIRST_DAY_OF_MONTH] = iso
    .split('-')
    .map(Number);
  const moved = new Date(Date.UTC(year, month - 1, day) + days * MILLISECONDS_PER_DAY);
  return isoOf(moved.getUTCFullYear(), moved.getUTCMonth() + 1, moved.getUTCDate());
};

export const collapseSpaces = (line: string): string => line.replace(/\s+/g, ' ').trim();

export const linesOf = (text: string): Array<string> =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');

export const labelledValue = (lines: ReadonlyArray<string>, label: RegExp): Found | null => {
  for (const line of lines) {
    const match = label.exec(line);
    const value = match?.[1]?.trim();
    if (value !== undefined && value !== '') {
      return { value, quote: collapseSpaces(line) };
    }
  }
  return null;
};

export const amountLine = (lines: ReadonlyArray<string>, label: RegExp): Found | null => {
  for (const line of lines) {
    const amount = label.test(line) ? AMOUNT_AT_LINE_END.exec(line)?.[1] : undefined;
    if (amount !== undefined) {
      const cents = Math.round(Number(amount.replaceAll(',', '')) * 100);
      return { value: formatCents(cents), quote: collapseSpaces(line) };
    }
  }
  return null;
};

export const titleCaseShouting = (line: string): string =>
  line
    .split(' ')
    .map((word) =>
      word.length > 3 && word === word.toUpperCase() && /^[A-Z]+$/.test(word)
        ? `${word.charAt(0)}${word.slice(1).toLowerCase()}`
        : word,
    )
    .join(' ');

const CURRENCY_CODE = /\b(GBP|USD|EUR|CAD|AUD|CHF|JPY|SEK|NOK|DKK|INR)\b/;
const CURRENCY_SYMBOLS: ReadonlyArray<readonly [string, string]> = [
  ['£', 'GBP'],
  ['€', 'EUR'],
  ['$', 'USD'],
];

export const currencyIn = (lines: ReadonlyArray<string>): Found | null => {
  for (const line of lines) {
    const code = CURRENCY_CODE.exec(line)?.[1];
    if (code !== undefined) {
      return { value: code, quote: collapseSpaces(line) };
    }
  }
  for (const line of lines) {
    const symbol = CURRENCY_SYMBOLS.find(([character]) => line.includes(character));
    if (symbol !== undefined) {
      return { value: symbol[1], quote: collapseSpaces(line) };
    }
  }
  return null;
};
