import type { ProviderId } from '@shared/validation/providerCatalog.ts';

export interface ModelPrice {
  readonly inputUsdPerMillionTokens: number;
  readonly outputUsdPerMillionTokens: number;
  readonly sourceUrl: string;
}

export const PRICING_AS_OF = '2026-12-26';

export const TYPICAL_DOCUMENT_TOKENS = { inputTokens: 1900, outputTokens: 250 } as const;

export const MODEL_PRICES: Record<Exclude<ProviderId, 'mock'>, ModelPrice> = {
  openai: {
    inputUsdPerMillionTokens: 0.15,
    outputUsdPerMillionTokens: 0.6,
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
  },
  anthropic: {
    inputUsdPerMillionTokens: 0.1,
    outputUsdPerMillionTokens: 0.5,
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
  },
};
