import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';
import { rawExtractionSchemaFor } from '@shared/validation/extractionSchemas.ts';
import type { AiField } from '@shared/validation/extractionSchemas.ts';

const CODE_FENCE = /^```(?:json)?\s*([\s\S]*?)\s*```$/;
const MAX_ISSUES_LISTED = 3;

export type ParsedAnswer =
  | { readonly ok: true; readonly aiFields: Array<AiField> }
  | { readonly ok: false; readonly complaint: string };

const stripCodeFence = (answer: string): string => {
  const trimmed = answer.trim();
  return CODE_FENCE.exec(trimmed)?.[1] ?? trimmed;
};

export const parseModelAnswer = (kind: DocumentKind, answer: string): ParsedAnswer => {
  let json: unknown = null;
  try {
    json = JSON.parse(stripCodeFence(answer));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { ok: false, complaint: `The answer was not valid JSON (${detail}).` };
  }
  const parsed = rawExtractionSchemaFor(kind).safeParse(json);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .slice(0, MAX_ISSUES_LISTED)
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    return { ok: false, complaint: `The JSON did not match the required shape (${issues}).` };
  }
  const aiFields = DOCUMENT_DEFINITIONS[kind].fields.map((field) => {
    const raw = parsed.data.fields[field.name];
    return {
      name: field.name,
      value: raw?.value?.trim() ?? '',
      confidence: raw?.confidence ?? 'low',
      reason: raw?.reason ?? null,
      quote: raw?.quote ?? null,
    } satisfies AiField;
  });
  return { ok: true, aiFields };
};
