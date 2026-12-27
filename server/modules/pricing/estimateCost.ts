import type { TokenUsage, CostExamples } from '@shared/validation/actionResults.ts';
import { PROVIDER_DEFINITIONS, PROVIDER_IDS } from '@shared/validation/providerCatalog.ts';
import type { ProviderId } from '@shared/validation/providerCatalog.ts';

import { MODEL_PRICES, PRICING_AS_OF, TYPICAL_DOCUMENT_TOKENS } from './pricingConfig.ts';

const TOKENS_PER_PRICE_UNIT = 1_000_000;
const MINIMUM_DECIMALS = 2;

export const estimateCostUsd = (provider: ProviderId, usage: TokenUsage): number => {
  if (provider === 'mock') {
    return 0;
  }
  const price = MODEL_PRICES[provider];
  return (
    (usage.inputTokens * price.inputUsdPerMillionTokens +
      usage.outputTokens * price.outputUsdPerMillionTokens) /
    TOKENS_PER_PRICE_UNIT
  );
};

export const formatApproximateUsd = (costUsd: number): string => {
  if (costUsd === 0) {
    return '$0.00';
  }
  const oneSignificantFigure = Number(costUsd.toPrecision(1));
  const decimals = Math.max(MINIMUM_DECIMALS, -Math.floor(Math.log10(oneSignificantFigure)));
  return `≈ $${oneSignificantFigure.toFixed(decimals)}`;
};

export const costExamples = (): CostExamples => ({
  asOf: PRICING_AS_OF,
  examples: PROVIDER_IDS.map((provider) => ({
    provider,
    name: PROVIDER_DEFINITIONS[provider].name,
    display: formatApproximateUsd(estimateCostUsd(provider, TYPICAL_DOCUMENT_TOKENS)),
  })),
});
