import { expect, test } from 'bun:test';

import { POST as postCsv } from './route.ts';

const aiField = (name: string, value: string): Record<string, unknown> => ({
  name,
  value,
  confidence: 'high',
  reason: null,
  quote: null,
});

const requestWith = (body: string): Request =>
  new Request('http://localhost/api/csv', { method: 'POST', body });

const receiptRequest = JSON.stringify({
  kind: 'receipt',
  aiFields: [aiField('merchant', 'Corner Cafe')],
  values: {
    merchant: 'Corner Cafe',
    receipt_date: '2025-03-17',
    payment_method: 'card',
    currency: 'GBP',
    subtotal: '10.00',
    tax: '2.00',
    total: '13.00',
  },
  editedNames: [],
});

test('Medium: a receipt row downloads as CSV and lists the field that does not add up', async () => {
  const response = await postCsv(requestWith(receiptRequest));
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toBe('text/csv; charset=utf-8');
  expect(response.headers.get('content-disposition')).toContain('receipts.csv');
  const lines = (await response.text()).trim().split('\r\n');
  expect(lines[0]).toBe(
    'merchant,receipt_date,payment_method,currency,subtotal,tax,total,needs_review',
  );
  expect(lines[1]).toBe('Corner Cafe,2025-03-17,card,GBP,10.00,2.00,13.00,total');
});

test('Medium: a body that is not JSON, or does not match the schema, is a 400 with a message', async () => {
  const notJson = await postCsv(requestWith('{nope'));
  expect(notJson.status).toBe(400);
  const wrongShape = await postCsv(requestWith(JSON.stringify({ kind: 'invoice' })));
  expect(wrongShape.status).toBe(400);
  expect(await wrongShape.json()).toHaveProperty('error');
});
