import type { ExtractResult, TokenUsage } from '@shared/validation/actionResults.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';

import type { PdfAttachment, ProviderAdapter } from '../providers/index.ts';
import { buildInstructions } from './buildInstructions.ts';
import { parseModelAnswer } from './parseModelAnswer.ts';

const MAX_ATTEMPTS = 2;
const MAX_COMPLAINT_ECHO = 400;

export interface ExtractionJob {
  readonly adapter: ProviderAdapter;
  readonly kind: DocumentKind;
  readonly documentText: string;
  readonly pdf: PdfAttachment | null;
}

const addUsage = (first: TokenUsage, second: TokenUsage): TokenUsage => ({
  inputTokens: first.inputTokens + second.inputTokens,
  outputTokens: first.outputTokens + second.outputTokens,
});

const correctionFor = (complaint: string): string =>
  `Your previous answer could not be used. ${complaint.slice(0, MAX_COMPLAINT_ECHO)} Answer again with only the corrected JSON object.`;

export const runExtraction = async ({
  adapter,
  kind,
  documentText,
  pdf,
}: ExtractionJob): Promise<ExtractResult> => {
  const instructions = buildInstructions(kind);
  let usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };
  let correction: string | null = null;
  let lastComplaint = '';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const outcome = await adapter.complete({ kind, instructions, documentText, pdf, correction });
    if (!outcome.ok) {
      return outcome;
    }
    usage = addUsage(usage, outcome.usage);
    const parsed = parseModelAnswer(kind, outcome.text);
    if (parsed.ok) {
      return { ok: true, provider: adapter.id, aiFields: parsed.aiFields, usage };
    }
    lastComplaint = parsed.complaint;
    correction = correctionFor(parsed.complaint);
  }
  return {
    ok: false,
    problem: { kind: 'invalid_output', provider: adapter.id, seconds: null, detail: lastComplaint },
  };
};
