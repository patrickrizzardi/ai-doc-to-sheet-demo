import { expect, test } from 'bun:test';

import { fieldProblemOf, formatCentsForDisplay, parseAmountToCents } from './fieldValidators.ts';

const dateCases: ReadonlyArray<readonly [string, string | null]> = [
  ['2025-02-28', null],
  ['2024-02-29', null],
  ['2025-02-31', 'February has no 31st. Enter a real date as YYYY-MM-DD, for example 2025-02-28.'],
  ['2025-02-29', 'February has no 29th. Enter a real date as YYYY-MM-DD, for example 2025-02-28.'],
  ['2025-04-31', 'April has no 31st. Enter a real date as YYYY-MM-DD, for example 2025-04-30.'],
  ['2025-13-01', 'There is no month 13. Enter a real date as YYYY-MM-DD, for example 2025-02-28.'],
  ['17/03/25', 'Enter the date as YYYY-MM-DD, for example 2025-02-28.'],
];

test.each(dateCases)('High: the date %s is judged as a real calendar date', (value, expected) => {
  expect(fieldProblemOf('date', value)).toBe(expected);
});

const amountCases: ReadonlyArray<readonly [string, number | null]> = [
  ['1180.00', 118_000],
  ['1,108.00', 110_800],
  ['0.5', 50],
  ['-12.30', -1230],
  ['12.345', null],
  ['12,34', null],
  ['', null],
  ['abc', null],
];

test.each(amountCases)('High: the amount "%s" is read as exact cents', (value, expected) => {
  expect(parseAmountToCents(value)).toBe(expected);
});

test('High: cents are shown with thousands separators and two decimals', () => {
  expect(formatCentsForDisplay(110_800)).toBe('1,108.00');
  expect(formatCentsForDisplay(5)).toBe('0.05');
});
