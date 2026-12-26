import { z } from 'zod';

import { DOCUMENT_KINDS, fieldDefinitionsOf } from './documentSchemas.ts';
import type { DocumentKind } from './documentSchemas.ts';
import { PROVIDER_IDS } from './providerCatalog.ts';

export const CONFIDENCE_LEVELS = ['high', 'low'] as const;

export type Confidence = (typeof CONFIDENCE_LEVELS)[number];

const rawFieldSchema = z.strictObject({
  value: z.string().nullable(),
  confidence: z.enum(CONFIDENCE_LEVELS),
  reason: z.string().nullable(),
  quote: z.string().nullable(),
});

export type RawField = z.infer<typeof rawFieldSchema>;

export interface RawExtraction {
  readonly fields: Readonly<Record<string, RawField>>;
}

export const rawExtractionSchemaFor = (kind: DocumentKind): z.ZodType<RawExtraction> =>
  z.strictObject({
    fields: z.strictObject(
      Object.fromEntries(fieldDefinitionsOf(kind).map((field) => [field.name, rawFieldSchema])),
    ),
  });

export const aiFieldSchema = z.strictObject({
  name: z.string(),
  value: z.string(),
  confidence: z.enum(CONFIDENCE_LEVELS),
  reason: z.string().nullable(),
  quote: z.string().nullable(),
});

export type AiField = z.infer<typeof aiFieldSchema>;

export const exportRequestSchema = z.strictObject({
  kind: z.enum(DOCUMENT_KINDS),
  aiFields: z.array(aiFieldSchema),
  values: z.record(z.string(), z.string()),
  editedNames: z.array(z.string()),
});

export type ExportRequest = z.infer<typeof exportRequestSchema>;

export const providerIdSchema = z.enum(PROVIDER_IDS);
