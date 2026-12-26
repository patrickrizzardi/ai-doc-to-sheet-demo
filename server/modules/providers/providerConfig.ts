import { z } from 'zod';

const DEFAULT_TIMEOUT_MILLISECONDS = 30_000;
const DEFAULT_MOCK_DELAY_MILLISECONDS = 2_000;

const positiveInteger = z.coerce.number().int().positive();
const nonNegativeInteger = z.coerce.number().int().nonnegative();

const environmentSchema = z.object({
  OPENAI_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  OPENAI_BASE_URL: z.url().default('https://api.openai.com'),
  ANTHROPIC_BASE_URL: z.url().default('https://api.anthropic.com'),
  PROVIDER_TIMEOUT_MS: positiveInteger.default(DEFAULT_TIMEOUT_MILLISECONDS),
  MOCK_PROVIDER_DELAY_MS: nonNegativeInteger.default(DEFAULT_MOCK_DELAY_MILLISECONDS),
});

export interface ProviderConfig {
  readonly openaiKey: string | undefined;
  readonly anthropicKey: string | undefined;
  readonly openaiBaseUrl: string;
  readonly anthropicBaseUrl: string;
  readonly timeoutMilliseconds: number;
  readonly mockDelayMilliseconds: number;
}

export type ProviderConfigResult =
  | { readonly ok: true; readonly config: ProviderConfig }
  | { readonly ok: false; readonly message: string };

const withoutEmptyValues = (
  environment: Readonly<Record<string, string | undefined>>,
): Record<string, string | undefined> =>
  Object.fromEntries(Object.entries(environment).filter(([, value]) => value !== ''));

export const readProviderConfig = (
  environment: Readonly<Record<string, string | undefined>>,
): ProviderConfigResult => {
  const parsed = environmentSchema.safeParse(withoutEmptyValues(environment));
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    return {
      ok: false,
      message: `Invalid server setting ${String(issue?.path[0])}: ${issue?.message ?? 'unreadable'}`,
    };
  }
  const settings = parsed.data;
  return {
    ok: true,
    config: {
      openaiKey: settings.OPENAI_API_KEY,
      anthropicKey: settings.ANTHROPIC_API_KEY,
      openaiBaseUrl: settings.OPENAI_BASE_URL,
      anthropicBaseUrl: settings.ANTHROPIC_BASE_URL,
      timeoutMilliseconds: settings.PROVIDER_TIMEOUT_MS,
      mockDelayMilliseconds: settings.MOCK_PROVIDER_DELAY_MS,
    },
  };
};
