export interface MetaRow {
  readonly label: string;
  readonly value: string;
}

export interface TableRow {
  readonly description: string;
  readonly amount: string;
}

export type SourceBlock =
  | { readonly kind: 'title'; readonly text: string }
  | { readonly kind: 'address'; readonly text: string }
  | { readonly kind: 'meta'; readonly rows: ReadonlyArray<MetaRow> }
  | { readonly kind: 'table'; readonly rows: ReadonlyArray<TableRow> }
  | { readonly kind: 'paragraph'; readonly text: string };

const META_LINE = /^([A-Za-z][A-Za-z .#]{0,24}):\s+(\S.*)$/;
const TABLE_LINE = /^(.*\S)\s+(-?[\d,]+\.\d{2})$/;

const lineKindOf = (line: string): 'meta' | 'table' | 'text' => {
  if (META_LINE.test(line)) {
    return 'meta';
  }
  return TABLE_LINE.test(line) ? 'table' : 'text';
};

const metaRowOf = (line: string): MetaRow => {
  const [, label = '', value = ''] = META_LINE.exec(line) ?? [];
  return { label: `${label}:`, value };
};

const tableRowOf = (line: string): TableRow => {
  const [, description = '', amount = ''] = TABLE_LINE.exec(line) ?? [];
  return { description, amount };
};

const appendLine = (blocks: Array<SourceBlock>, line: string): void => {
  const lineKind = lineKindOf(line);
  const last = blocks.at(-1);
  if (lineKind === 'meta') {
    const row = metaRowOf(line);
    if (last?.kind === 'meta') {
      blocks[blocks.length - 1] = { kind: 'meta', rows: [...last.rows, row] };
      return;
    }
    blocks.push({ kind: 'meta', rows: [row] });
    return;
  }
  if (lineKind === 'table') {
    const row = tableRowOf(line);
    if (last?.kind === 'table') {
      blocks[blocks.length - 1] = { kind: 'table', rows: [...last.rows, row] };
      return;
    }
    blocks.push({ kind: 'table', rows: [row] });
    return;
  }
  blocks.push({ kind: 'paragraph', text: line });
};

export const sourceBlocksOf = (text: string): Array<SourceBlock> => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
  const blocks: Array<SourceBlock> = [];
  const [first, second, ...rest] = lines;
  if (first === undefined) {
    return blocks;
  }
  blocks.push({ kind: 'title', text: first });
  if (second !== undefined && lineKindOf(second) === 'text') {
    blocks.push({ kind: 'address', text: second });
  } else if (second !== undefined) {
    appendLine(blocks, second);
  }
  for (const line of rest) {
    appendLine(blocks, line);
  }
  return blocks;
};

const LABEL_PREFIX = /^[^:]{1,30}:\s*(\S.*)$/;
const TRAILING_AMOUNT = /\s(-?[\d,]+\.\d{2})$/;

export const highlightTargetOf = (quote: string): string =>
  LABEL_PREFIX.exec(quote)?.[1] ?? TRAILING_AMOUNT.exec(quote)?.[1] ?? quote;

export interface TextPart {
  readonly text: string;
  readonly isMarked: boolean;
}

const firstHitIn = (
  text: string,
  targets: ReadonlyArray<string>,
): { readonly target: string; readonly start: number } | undefined =>
  targets
    .map((target) => ({ target, start: text.indexOf(target) }))
    .filter((hit) => hit.target !== '' && hit.start >= 0)
    .sort((first, second) => first.start - second.start)[0];

export const markedPartsOf = (text: string, targets: ReadonlyArray<string>): Array<TextPart> => {
  const hit = firstHitIn(text, targets);
  if (hit === undefined) {
    return text === '' ? [] : [{ text, isMarked: false }];
  }
  const before: Array<TextPart> =
    hit.start > 0 ? [{ text: text.slice(0, hit.start), isMarked: false }] : [];
  return [
    ...before,
    { text: hit.target, isMarked: true },
    ...markedPartsOf(text.slice(hit.start + hit.target.length), targets),
  ];
};
