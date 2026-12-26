import { expect, test } from 'bun:test';

import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';

import type { ProviderAdapter, ProviderOutcome, ProviderRequest } from '../providers/index.ts';
import { runExtraction } from './runExtraction.ts';

const usage = { inputTokens: 10, outputTokens: 5 };

const validAnswer = JSON.stringify({
  fields: Object.fromEntries(
    DOCUMENT_DEFINITIONS.invoice.fields.map((field) => [
      field.name,
      { value: 'x', confidence: 'high', reason: null, quote: null },
    ]),
  ),
});

const scriptedAdapter = (
  answers: ReadonlyArray<string>,
): { adapter: ProviderAdapter; requests: Array<ProviderRequest> } => {
  const requests: Array<ProviderRequest> = [];
  const adapter: ProviderAdapter = {
    id: 'openai',
    complete: async (request): Promise<ProviderOutcome> => {
      requests.push(request);
      return await Promise.resolve({ ok: true, text: answers[requests.length - 1] ?? '', usage });
    },
  };
  return { adapter, requests };
};

const job = (adapter: ProviderAdapter) => ({
  adapter,
  kind: 'invoice' as const,
  documentText: 'Invoice no: 1',
  pdf: null,
});

test('High: malformed AI JSON triggers one retry that carries the complaint, and the retry result is used', async () => {
  const { adapter, requests } = scriptedAdapter(['{"fields": ', validAnswer]);
  const result = await runExtraction(job(adapter));
  expect(requests).toHaveLength(2);
  expect(requests[0]?.correction).toBeNull();
  expect(requests[1]?.correction).toContain('not valid JSON');
  expect(result.ok).toBe(true);
  expect(result.ok && result.usage).toEqual({ inputTokens: 20, outputTokens: 10 });
});

test('High: output that keeps breaking the schema ends in a typed error after exactly two attempts', async () => {
  const { adapter, requests } = scriptedAdapter(['{"fields": {}}', '{"fields": {}}', validAnswer]);
  const result = await runExtraction(job(adapter));
  expect(requests).toHaveLength(2);
  expect(result.ok).toBe(false);
  expect(!result.ok && result.problem.kind).toBe('invalid_output');
});

test('High: a valid first answer is used without a retry', async () => {
  const { adapter, requests } = scriptedAdapter([`\`\`\`json\n${validAnswer}\n\`\`\``]);
  const result = await runExtraction(job(adapter));
  expect(requests).toHaveLength(1);
  expect(result.ok).toBe(true);
});
