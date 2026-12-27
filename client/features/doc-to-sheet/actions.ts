'use server';

import { z } from 'zod';

import { costExamples } from '@server/modules/pricing/index.ts';
import {
  loadSampleInvoice,
  readPastedText,
  readPdfDocument,
} from '@server/modules/documents/index.ts';
import { runExtraction } from '@server/modules/extraction/index.ts';
import { getProvider } from '@server/modules/providers/index.ts';
import type { PdfAttachment } from '@server/modules/providers/index.ts';
import type {
  CheckResult,
  CostExamples,
  ExtractResult,
  LoadedDocument,
  ReadDocumentResult,
} from '@shared/validation/actionResults.ts';
import { DOCUMENT_KINDS } from '@shared/validation/documentSchemas.ts';
import { aiFieldSchema, providerIdSchema } from '@shared/validation/extractionSchemas.ts';
import { valuesOfAiFields } from '@shared/validation/aiFieldValues.ts';
import { reviewFields } from '@shared/validation/reviewFields.ts';

const extractFormSchema = z.object({
  kind: z.enum(DOCUMENT_KINDS),
  provider: providerIdSchema,
  text: z.string().min(1),
});

const checkRequestSchema = z.strictObject({
  kind: z.enum(DOCUMENT_KINDS),
  aiFields: z.array(aiFieldSchema),
});

const textEntriesOf = (formData: FormData): Record<string, string> =>
  Object.fromEntries(
    [...formData.entries()].filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );

export const readDocument = async (formData: FormData): Promise<ReadDocumentResult> => {
  const file = formData.get('file');
  if (file instanceof File && file.size > 0) {
    return readPdfDocument(new Uint8Array(await file.arrayBuffer()), file.name);
  }
  const pastedText = formData.get('text');
  return readPastedText(typeof pastedText === 'string' ? pastedText : '');
};

export const loadSampleDocument = async (): Promise<LoadedDocument> =>
  Promise.resolve(loadSampleInvoice());

export const extractFields = async (formData: FormData): Promise<ExtractResult> => {
  const parsed = extractFormSchema.safeParse(textEntriesOf(formData));
  if (!parsed.success) {
    const detail = `The extract request is not valid: ${parsed.error.issues[0]?.message ?? 'unreadable'}`;
    return { ok: false, problem: { kind: 'rejected', provider: 'mock', seconds: null, detail } };
  }
  const { kind, provider, text } = parsed.data;
  const lookup = getProvider(provider);
  if (!lookup.ok) {
    return { ok: false, problem: lookup.problem };
  }
  const file = formData.get('file');
  const pdf: PdfAttachment | null =
    provider !== 'mock' && file instanceof File && file.size > 0
      ? {
          fileName: file.name,
          base64: Buffer.from(await file.arrayBuffer()).toString('base64'),
        }
      : null;
  return runExtraction({ adapter: lookup.adapter, kind, documentText: text, pdf });
};

export const checkFields = async (request: unknown): Promise<CheckResult> => {
  const parsed = checkRequestSchema.safeParse(request);
  if (!parsed.success) {
    return {
      ok: false,
      message: `The check request is not valid: ${parsed.error.issues[0]?.message ?? 'unreadable'}`,
    };
  }
  const { kind, aiFields } = parsed.data;
  const values = valuesOfAiFields(aiFields);
  return Promise.resolve({
    ok: true,
    values,
    reviews: reviewFields({ kind, values, aiFields, editedNames: [] }),
  });
};

export const getCostExamples = async (): Promise<CostExamples> => Promise.resolve(costExamples());
