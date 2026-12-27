import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { costExamples } from './estimateCost.ts';
import { MODEL_PRICES, PRICING_AS_OF } from './pricingConfig.ts';

const readme = readFileSync(path.join(import.meta.dir, '../../../README.md'), 'utf8');

test('Medium: the README cost table shows the computed figures and the pricing date', () => {
  expect(readme).toContain(PRICING_AS_OF);
  for (const example of costExamples().examples) {
    expect(readme).toContain(`| ${example.name}`);
    expect(readme).toContain(example.display);
  }
});

test('Medium: the README links each priced provider to its price source', () => {
  for (const price of Object.values(MODEL_PRICES)) {
    expect(readme).toContain(price.sourceUrl);
  }
});
