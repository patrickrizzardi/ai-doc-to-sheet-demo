import { expect, test } from 'bun:test';

import { SAMPLE_INVOICE_TEXT } from '../documents/sampleInvoice.ts';
import { buildInstructions } from '../extraction/buildInstructions.ts';
import { runExtraction } from '../extraction/runExtraction.ts';
import { createMockAdapter } from './mockAdapter.ts';
import { readProviderConfig } from './providerConfig.ts';

const configResult = readProviderConfig({ MOCK_PROVIDER_DELAY_MS: '0' });
if (!configResult.ok) throw new Error(configResult.message);
const adapter = createMockAdapter(configResult.config);

const extractSample = async () =>
  await runExtraction({ adapter, kind: 'invoice', documentText: SAMPLE_INVOICE_TEXT, pdf: null });

test('Medium: the mock gives the same answer, byte for byte, on every run', async () => {
  const request = {
    kind: 'invoice' as const,
    instructions: buildInstructions('invoice'),
    documentText: SAMPLE_INVOICE_TEXT,
    pdf: null,
    correction: null,
  };
  const answers = await Promise.all([
    adapter.complete(request),
    adapter.complete(request),
    adapter.complete(request),
  ]);
  expect(new Set(answers.map((answer) => JSON.stringify(answer))).size).toBe(1);
});

test('Medium: the sample invoice reads as the approved screen shows it', async () => {
  const result = await extractSample();
  if (!result.ok) throw new Error(result.problem.detail);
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
