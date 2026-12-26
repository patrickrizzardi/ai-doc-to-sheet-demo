import { expect, test } from 'bun:test';

import { rawExtractionSchemaFor } from './extractionSchemas.ts';

const field = { value: 'x', confidence: 'high', reason: null, quote: null };

const completeInvoice = (): Record<string, unknown> => ({
  vendor: field,
  invoice_number: field,
  invoice_date: field,
  due_date: field,
  bill_to: field,
  currency: field,
  subtotal: field,
  vat: field,
  total: field,
});

test('High: the model output schema accepts a complete answer', () => {
  expect(rawExtractionSchemaFor('invoice').safeParse({ fields: completeInvoice() }).success).toBe(
    true,
  );
});

test('High: the model output schema rejects a missing field, an extra field and a bad confidence', () => {
  const { total: _removed, ...missingTotal } = completeInvoice();
  const cases = [
    { fields: missingTotal },
    { fields: { ...completeInvoice(), surprise: field } },
    { fields: { ...completeInvoice(), total: { ...field, confidence: 'certain' } } },
    { fields: { ...completeInvoice(), total: { ...field, value: 1180 } } },
    { fields: completeInvoice(), extra: true },
  ];
  for (const answer of cases) {
    expect(rawExtractionSchemaFor('invoice').safeParse(answer).success).toBe(false);
  }
});
