import { expect, test } from 'bun:test';
import * as fc from 'fast-check';

import { assertProperty } from './assertProperty.ts';
import { serializeCsv } from './csv.ts';

const parseCsv = (text: string): Array<Array<string>> => {
  const rows: Array<Array<string>> = [[]];
  let cell = '';
  let isQuoted = false;
  for (let position = 0; position < text.length; position += 1) {
    const character = text.charAt(position);
    const row = rows.at(-1) ?? [];
    if (isQuoted) {
      if (character === '"' && text.charAt(position + 1) === '"') {
        cell += '"';
        position += 1;
      } else if (character === '"') {
        isQuoted = false;
      } else {
        cell += character;
      }
    } else if (character === '"') {
      isQuoted = true;
    } else if (character === ',') {
      row.push(cell);
      cell = '';
    } else if (character === '\r' && text.charAt(position + 1) === '\n') {
      row.push(cell);
      cell = '';
      rows.push([]);
      position += 1;
    } else {
      cell += character;
    }
  }
  return rows.slice(0, -1);
};

test('High: a cell with commas, quotes or line breaks survives a round trip, apart from the formula guard', async () => {
  await assertProperty(
    fc.property(
      fc.array(fc.string({ unit: 'binary' }), { minLength: 1, maxLength: 8 }),
      (cells) => {
        const [header = []] = parseCsv(serializeCsv(['column'], [cells]));
        expect(header).toEqual(['column']);
        const [, row = []] = parseCsv(serializeCsv(['column'], [cells]));
        return (
          row.length === cells.length &&
          row.every((parsed, index) => parsed === cells[index] || parsed === `'${cells[index]}`)
        );
      },
    ),
  );
});

test('High: text a spreadsheet would run as a formula is made inert, and plain numbers are left alone', () => {
  const csv = serializeCsv(['a', 'b', 'c'], [['=HYPERLINK("http://x")', '-12.50', '@sum']]);
  expect(csv).toBe(`a,b,c\r\n"'=HYPERLINK(""http://x"")",-12.50,'@sum\r\n`);
});
