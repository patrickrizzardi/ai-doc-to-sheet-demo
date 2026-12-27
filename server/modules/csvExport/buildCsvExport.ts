import type { CsvResult } from '@shared/validation/actionResults.ts';
import { buildCsvRow, serializeCsvRow } from '@shared/validation/csvRow.ts';
import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import { exportRequestSchema } from '@shared/validation/extractionSchemas.ts';
import { reviewFields } from '@shared/validation/reviewFields.ts';

export const buildCsvExport = (request: unknown): CsvResult => {
  const parsed = exportRequestSchema.safeParse(request);
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    return {
      ok: false,
      message: `The export request is not valid (${issue?.path.join('.') ?? 'body'}: ${issue?.message ?? 'unreadable'}).`,
    };
  }
  const { kind, aiFields, values, editedNames } = parsed.data;
  const reviews = reviewFields({ kind, values, aiFields, editedNames });
  return {
    ok: true,
    fileName: DOCUMENT_DEFINITIONS[kind].csvFileName,
    csv: serializeCsvRow(buildCsvRow(kind, values, reviews)),
  };
};
