import { DOCUMENT_DEFINITIONS } from './documentSchemas.ts';
import type { DocumentKind } from './documentSchemas.ts';
import type { FieldReview } from './reviewFields.ts';
import { serializeCsv } from '../utils/csv.ts';

export const NEEDS_REVIEW_COLUMN = 'needs_review';
const REVIEW_NAME_SEPARATOR = '; ';

export interface CsvRow {
  readonly header: ReadonlyArray<string>;
  readonly cells: ReadonlyArray<string>;
  readonly flaggedNames: ReadonlyArray<string>;
}

export const buildCsvRow = (
  kind: DocumentKind,
  values: Readonly<Record<string, string>>,
  reviews: ReadonlyArray<FieldReview>,
): CsvRow => {
  const { fields } = DOCUMENT_DEFINITIONS[kind];
  const flaggedNames = fields
    .filter((field) =>
      reviews.some((review) => review.name === field.name && review.status === 'flag'),
    )
    .map((field) => field.name);
  return {
    header: [...fields.map((field) => field.name), NEEDS_REVIEW_COLUMN],
    cells: [
      ...fields.map((field) => values[field.name] ?? ''),
      flaggedNames.join(REVIEW_NAME_SEPARATOR),
    ],
    flaggedNames,
  };
};

export const serializeCsvRow = (row: CsvRow): string => serializeCsv(row.header, [row.cells]);
