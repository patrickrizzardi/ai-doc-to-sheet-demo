import { expect, test } from 'bun:test';

import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';

import { loadSampleInvoice } from '../documents/index.ts';
import { createAdapter, readProviderConfig } from '../providers/index.ts';
import type { ProviderAdapter, ProviderOutcome, ProviderRequest } from '../providers/index.ts';
import { runExtraction } from './runExtraction.ts';
import type { ExtractionJob } from './runExtraction.ts';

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
      return Promise.resolve({ ok: true, text: answers[requests.length - 1] ?? '', usage });
    },
  };
  return { adapter, requests };
};

const job = (adapter: ProviderAdapter): ExtractionJob => ({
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

test('Medium: the sample invoice reads as the approved screen shows it', async () => {
  const configResult = readProviderConfig({ MOCK_PROVIDER_DELAY_MS: '0' });
  if (!configResult.ok) {
    throw new Error(configResult.message);
  }
  const result = await runExtraction({
    adapter: createAdapter('mock', configResult.config),
    kind: 'invoice',
    documentText: loadSampleInvoice().text,
    pdf: null,
  });
  if (!result.ok) {
    throw new Error(result.problem.detail);
  }
  const values = Object.fromEntries(result.aiFields.map((field) => [field.name, field.value]));
  expect(values).toEqual({
    vendor: 'Brightline Plumbing & Heating Ltd.',
    invoice_number: 'INV-20431',
    invoice_date: '2025-03-17',
    due_date: '2025-03-31',
    bill_to: 'Harbour & Finch Property Mgmt — 12 Quay St',
    currency: 'GBP',
    subtotal: '923.33',
    vat: '184.67',
    total: '1180.00',
  });
  const dueDate = result.aiFields.find((field) => field.name === 'due_date');
  expect(dueDate?.confidence).toBe('low');
  expect(dueDate?.reason).toBe('Not sure. The invoice says "end of month", so I guessed 31 March.');
});
