import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';

import { mockFindingsFor } from './mockRules.ts';
import type { ProviderConfig } from './providerConfig.ts';
import type { ProviderAdapter, ProviderOutcome } from './providerTypes.ts';

const CHARACTERS_PER_TOKEN = 4;

const wait = async (milliseconds: number): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
};

export const createMockAdapter = (config: ProviderConfig): ProviderAdapter => ({
  id: 'mock',
  complete: async ({ kind, documentText, instructions }): Promise<ProviderOutcome> => {
    await wait(config.mockDelayMilliseconds);
    const findings = mockFindingsFor(kind, documentText);
    const fields = Object.fromEntries(
      DOCUMENT_DEFINITIONS[kind].fields.map((field) => {
        const found = findings[field.name] ?? null;
        return [
          field.name,
          {
            value: found?.value ?? null,
            confidence: found?.confidence ?? 'high',
            reason: found?.reason ?? null,
            quote: found?.quote ?? null,
          },
        ];
      }),
    );
    const text = JSON.stringify({ fields });
    return {
      ok: true,
      text,
      usage: {
        inputTokens: Math.ceil((documentText.length + instructions.length) / CHARACTERS_PER_TOKEN),
        outputTokens: Math.ceil(text.length / CHARACTERS_PER_TOKEN),
      },
    };
  },
});
