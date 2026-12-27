export const PROVIDER_IDS = ['mock', 'openai', 'anthropic'] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export interface ProviderDefinition {
  readonly id: ProviderId;
  readonly name: string;
  readonly optionLabel: string;
  readonly modelId: string | null;
}

export const PROVIDER_DEFINITIONS: Record<ProviderId, ProviderDefinition> = {
  mock: { id: 'mock', name: 'Mock', optionLabel: 'Mock (free, no key)', modelId: null },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    optionLabel: 'OpenAI · gpt-4o-mini',
    modelId: 'gpt-4o-mini',
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic',
    optionLabel: 'Anthropic · Claude Haiku',
    modelId: 'claude-haiku-5-5',
  },
};

export const isProviderId = (value: string): value is ProviderId =>
  PROVIDER_IDS.some((providerId) => providerId === value);
