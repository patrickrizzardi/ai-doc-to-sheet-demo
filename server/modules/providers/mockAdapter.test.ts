import { expect, test } from 'bun:test';

import { createMockAdapter } from './mockAdapter.ts';
import { readProviderConfig } from './providerConfig.ts';

const configResult = readProviderConfig({ MOCK_PROVIDER_DELAY_MS: '0' });
if (!configResult.ok) {
  throw new Error(configResult.message);
}
const adapter = createMockAdapter(configResult.config);

const INVOICE_TEXT = [
  'BRIGHTLINE Plumbing',
  'Invoice no: INV-1',
  'Date: 17/03/25',
  'Subtotal 10.00',
].join('\n');

test('Medium: the mock gives the same answer, byte for byte, on every run', async () => {
  const request = {
    kind: 'invoice' as const,
    instructions: 'Extract the fields.',
    documentText: INVOICE_TEXT,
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
