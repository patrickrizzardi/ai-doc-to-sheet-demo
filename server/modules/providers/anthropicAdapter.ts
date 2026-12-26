import { z } from 'zod';

import { PROVIDER_DEFINITIONS } from '@shared/validation/providerCatalog.ts';

import { completeKeyedCall } from './keyedCall.ts';
import type { ProviderConfig } from './providerConfig.ts';
import type { ProviderAdapter, ProviderRequest } from './providerTypes.ts';
import { userTextOf } from './requestText.ts';

const ANTHROPIC_VERSION = '2023-06-01';
const MAX_OUTPUT_TOKENS = 2048;

const messageSchema = z.object({
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })).min(1),
  usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }),
});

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
  complete: async (request) =>
    completeKeyedCall({
      provider: 'anthropic',
      keyVariable: 'ANTHROPIC_API_KEY',
      key: config.anthropicKey,
      url: `${config.anthropicBaseUrl}/v1/messages`,
      headersFor: (key) => ({ 'x-api-key': key, 'anthropic-version': ANTHROPIC_VERSION }),
      timeoutMilliseconds: config.timeoutMilliseconds,
      body: {
        model: PROVIDER_DEFINITIONS.anthropic.modelId,
        max_tokens: MAX_OUTPUT_TOKENS,
        system: request.instructions,
        messages: [{ role: 'user', content: messageContentOf(request) }],
      },
      answerSchema: messageSchema,
      outcomeOf: (answer) => ({
        text: answer.content.find((block) => block.type === 'text')?.text ?? '',
        usage: {
          inputTokens: answer.usage.input_tokens,
          outputTokens: answer.usage.output_tokens,
        },
      }),
    }),
});
