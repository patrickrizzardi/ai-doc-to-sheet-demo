import { expect, test } from 'bun:test';

import { costExamples, estimateCostUsd, formatApproximateUsd } from './estimateCost.ts';
import { MODEL_PRICES, PRICING_AS_OF, TYPICAL_DOCUMENT_TOKENS } from './pricingConfig.ts';

test('High: the cost is tokens times the per-million price, and the mock is free', () => {
  const usage = { inputTokens: 2_000_000, outputTokens: 1_000_000 };
  expect(estimateCostUsd('openai', usage)).toBeCloseTo(
    2 * MODEL_PRICES.openai.inputUsdPerMillionTokens +
      MODEL_PRICES.openai.outputUsdPerMillionTokens,
    10,
  );
  expect(estimateCostUsd('mock', usage)).toBe(0);
});

test('Medium: a cost shows one significant figure and enough decimals to be non-zero', () => {
  expect(formatApproximateUsd(0)).toBe('$0.00');
  expect(formatApproximateUsd(0.000_412)).toBe('≈ $0.0004');
  expect(formatApproximateUsd(0.0034)).toBe('≈ $0.003');
  expect(formatApproximateUsd(1.26)).toBe('≈ $1.00');
});

test('Medium: the examples for a typical document come from the one dated pricing config', () => {
  const { asOf, examples } = costExamples();
  expect(asOf).toBe(PRICING_AS_OF);
  expect(examples.map((example) => example.provider)).toEqual(['mock', 'openai', 'anthropic']);
  expect(examples[0]?.display).toBe('$0.00');
  expect(examples[1]?.display).toBe(
    formatApproximateUsd(estimateCostUsd('openai', TYPICAL_DOCUMENT_TOKENS)),
  );
});
