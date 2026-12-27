import { z } from 'zod';

import { PROVIDER_DEFINITIONS } from '@shared/validation/providerCatalog.ts';

import { completeKeyedCall } from './keyedCall.ts';
import type { ProviderConfig } from './providerConfig.ts';
import type { ProviderAdapter, ProviderRequest } from './providerTypes.ts';
import { userTextOf } from './requestText.ts';

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
  usage: z.object({ prompt_tokens: z.number(), completion_tokens: z.number() }),
});

const messageContentOf = (request: ProviderRequest): Array<Record<string, unknown>> => [
  { type: 'text', text: userTextOf(request) },
  ...(request.pdf === null
    ? []
    : [
        {
          type: 'file',
          file: {
            filename: request.pdf.fileName,
            file_data: `data:application/pdf;base64,${request.pdf.base64}`,
          },
        },
      ]),
];

export const createOpenAiAdapter = (config: ProviderConfig): ProviderAdapter => ({
  id: 'openai',
  complete: async (request) =>
    completeKeyedCall({
      provider: 'openai',
      keyVariable: 'OPENAI_API_KEY',
      key: config.openaiKey,
      url: `${config.openaiBaseUrl}/v1/chat/completions`,
      headersFor: (key) => ({ authorization: `Bearer ${key}` }),
      timeoutMilliseconds: config.timeoutMilliseconds,
      body: {
        model: PROVIDER_DEFINITIONS.openai.modelId,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: request.instructions },
          { role: 'user', content: messageContentOf(request) },
        ],
      },
      answerSchema: completionSchema,
      outcomeOf: (answer) => ({
        text: answer.choices[0]?.message.content ?? '',
        usage: {
          inputTokens: answer.usage.prompt_tokens,
          outputTokens: answer.usage.completion_tokens,
        },
      }),
    }),
});
