const FORMULA_STARTS = new Set(['=', '+', '-', '@', '\t', '\r']);
const NUMBER_PATTERN = /^-?\d+(?:\.\d+)?$/;
const NEEDS_QUOTES_PATTERN = /[",\r\n]/;
const LINE_BREAK = '\r\n';

const guardAgainstFormula = (cell: string): string => {
  const first = cell.charAt(0);
  const isFormulaLike = FORMULA_STARTS.has(first) && !NUMBER_PATTERN.test(cell);
  return isFormulaLike ? `'${cell}` : cell;
};

const quoteCell = (cell: string): string => {
  const guarded = guardAgainstFormula(cell);
  return NEEDS_QUOTES_PATTERN.test(guarded) ? `"${guarded.replaceAll('"', '""')}"` : guarded;
};

export const serializeCsv = (
  header: ReadonlyArray<string>,
  rows: ReadonlyArray<ReadonlyArray<string>>,
): string =>
  [header, ...rows].map((row) => row.map((cell) => quoteCell(cell)).join(',')).join(LINE_BREAK) +
  LINE_BREAK;
