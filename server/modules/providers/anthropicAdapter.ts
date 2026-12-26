import { z } from 'zod';

import type { ProviderProblem } from '@shared/validation/actionResults.ts';
import { PROVIDER_DEFINITIONS } from '@shared/validation/providerCatalog.ts';

import { postJson } from './postJson.ts';
import type { ProviderConfig } from './providerConfig.ts';
import type { ProviderAdapter, ProviderOutcome, ProviderRequest } from './providerTypes.ts';
import { userTextOf } from './requestText.ts';

const ANTHROPIC_VERSION = '2023-06-01';
const MAX_OUTPUT_TOKENS = 2048;

const messageSchema = z.object({
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })).min(1),
  usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }),
});

const notConfigured: ProviderProblem = {
  kind: 'not_configured',
  provider: 'anthropic',
  seconds: null,
  detail: 'ANTHROPIC_API_KEY is not set on this server',
};

const messageContentOf = (request: ProviderRequest): Array<Record<string, unknown>> => [
  ...(request.pdf === null
    ? []
    : [
        {
          type: 'document',
          source: { type: 'base64', media_type: 'application/pdf', data: request.pdf.base64 },
        },
      ]),
  { type: 'text', text: userTextOf(request) },
];

export const createAnthropicAdapter = (config: ProviderConfig): ProviderAdapter => ({
  id: 'anthropic',
  complete: async (request): Promise<ProviderOutcome> => {
    if (config.anthropicKey === undefined) {
      return { ok: false, problem: notConfigured };
    }
    const response = await postJson({
      provider: 'anthropic',
      url: `${config.anthropicBaseUrl}/v1/messages`,
      headers: { 'x-api-key': config.anthropicKey, 'anthropic-version': ANTHROPIC_VERSION },
      timeoutMilliseconds: config.timeoutMilliseconds,
      body: {
        model: PROVIDER_DEFINITIONS.anthropic.modelId,
        max_tokens: MAX_OUTPUT_TOKENS,
        system: request.instructions,
        messages: [{ role: 'user', content: messageContentOf(request) }],
      },
    });
    if (!response.ok) {
      return response;
    }
    const parsed = messageSchema.safeParse(response.json);
    if (!parsed.success) {
      const detail = 'Anthropic answered in a shape this demo does not understand';
      return {
        ok: false,
        problem: { kind: 'rejected', provider: 'anthropic', seconds: null, detail },
      };
    }
    const textBlock = parsed.data.content.find((block) => block.type === 'text');
    return {
      ok: true,
      text: textBlock?.text ?? '',
      usage: {
        inputTokens: parsed.data.usage.input_tokens,
        outputTokens: parsed.data.usage.output_tokens,
      },
    };
  },
});
