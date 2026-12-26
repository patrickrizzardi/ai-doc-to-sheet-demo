import { expect, test } from 'bun:test';
import * as fc from 'fast-check';

import { assertProperty } from '../utils/assertProperty.ts';
import { formatCents } from './fieldValidators.ts';
import { reviewFields } from './reviewFields.ts';
import type { FieldReview } from './reviewFields.ts';
import type { AiField } from './extractionSchemas.ts';

const MAX_CENTS = 100_000_000_000;

const highConfidence = (name: string, value: string): AiField => ({
  name,
  value,
  confidence: 'high',
  reason: null,
  quote: null,
});

const invoiceValues = (subtotal: number, vat: number, total: number): Record<string, string> => ({
  vendor: 'Brightline',
  invoice_number: 'INV-1',
  invoice_date: '2025-03-17',
  due_date: '2025-03-31',
  bill_to: 'Harbour & Finch',
  currency: 'GBP',
  subtotal: formatCents(subtotal),
  vat: formatCents(vat),
  total: formatCents(total),
});

const reviewTotal = (
  values: Record<string, string>,
  editedNames: Array<string> = [],
): FieldReview | undefined => {
  const aiFields = Object.entries(values).map(([name, value]) => highConfidence(name, value));
  const reviews = reviewFields({ kind: 'invoice', values, aiFields, editedNames });
  return reviews.find((review) => review.name === 'total');
};

test('High: a total that disagrees with subtotal + VAT is flagged with the sum as the fix', () => {
  const review = reviewTotal(invoiceValues(92_333, 18_467, 118_000));
  expect(review?.status).toBe('flag');
  expect(review?.suggestedValue).toBe('1108.00');
  expect(review?.reason).toBe(
    "Doesn't add up: subtotal + VAT is 1,108.00, the invoice says 1,180.00.",
  );
});

test('High: a total is flagged exactly when subtotal + VAT differs from it in cents', async () => {
  await assertProperty(
    fc.property(
      fc.integer({ min: 0, max: MAX_CENTS }),
      fc.integer({ min: 0, max: MAX_CENTS }),
      fc.integer({ min: 0, max: 2 * MAX_CENTS }),
      (subtotal, vat, total) => {
        const review = reviewTotal(invoiceValues(subtotal, vat, total));
        return (review?.status === 'flag') === (subtotal + vat !== total);
      },
    ),
  );
});

test('High: a low-confidence field is flagged with the reason the model gave, and editing it clears the flag', () => {
  const values = invoiceValues(92_333, 18_467, 110_800);
  const aiFields = Object.entries(values).map(([name, value]) =>
    name === 'due_date'
      ? {
          ...highConfidence(name, value),
          confidence: 'low' as const,
          reason: 'Not sure. I guessed.',
        }
      : highConfidence(name, value),
  );
  const flagged = reviewFields({ kind: 'invoice', values, aiFields, editedNames: [] });
  const edited = reviewFields({ kind: 'invoice', values, aiFields, editedNames: ['due_date'] });
  expect(flagged.find((review) => review.name === 'due_date')?.reason).toBe('Not sure. I guessed.');
  expect(edited.find((review) => review.name === 'due_date')?.status).toBe('edited');
});
