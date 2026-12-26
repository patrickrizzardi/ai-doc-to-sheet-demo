import type { ProviderProblem } from '@shared/validation/actionResults.ts';
import type { ProviderId } from '@shared/validation/providerCatalog.ts';

import { createAnthropicAdapter } from './anthropicAdapter.ts';
import { createMockAdapter } from './mockAdapter.ts';
import { createOpenAiAdapter } from './openaiAdapter.ts';
import { readProviderConfig } from './providerConfig.ts';
import type { ProviderConfig } from './providerConfig.ts';
import type { ProviderAdapter } from './providerTypes.ts';

export type ProviderLookup =
  | { readonly ok: true; readonly adapter: ProviderAdapter }
  | { readonly ok: false; readonly problem: ProviderProblem };

export const createAdapter = (provider: ProviderId, config: ProviderConfig): ProviderAdapter => {
  if (provider === 'openai') {
    return createOpenAiAdapter(config);
  }
  if (provider === 'anthropic') {
    return createAnthropicAdapter(config);
  }
  return createMockAdapter(config);
};

export const getProvider = (
  provider: ProviderId,
  environment: Readonly<Record<string, string | undefined>> = process.env,
): ProviderLookup => {
  const configResult = readProviderConfig(environment);
  if (!configResult.ok) {
    return {
      ok: false,
      problem: { kind: 'not_configured', provider, seconds: null, detail: configResult.message },
    };
  }
  return { ok: true, adapter: createAdapter(provider, configResult.config) };
};
