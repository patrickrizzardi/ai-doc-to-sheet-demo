import { z } from 'zod';

import type { ProviderProblem } from '@shared/validation/actionResults.ts';
import { PROVIDER_DEFINITIONS } from '@shared/validation/providerCatalog.ts';

import { postJson } from './postJson.ts';
import type { ProviderConfig } from './providerConfig.ts';
import type { ProviderAdapter, ProviderOutcome, ProviderRequest } from './providerTypes.ts';
import { userTextOf } from './requestText.ts';

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
  usage: z.object({ prompt_tokens: z.number(), completion_tokens: z.number() }),
});

const notConfigured: ProviderProblem = {
  kind: 'not_configured',
  provider: 'openai',
  seconds: null,
  detail: 'OPENAI_API_KEY is not set on this server',
};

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
  complete: async (request): Promise<ProviderOutcome> => {
    if (config.openaiKey === undefined) {
      return { ok: false, problem: notConfigured };
    }
    const response = await postJson({
      provider: 'openai',
      url: `${config.openaiBaseUrl}/v1/chat/completions`,
      headers: { authorization: `Bearer ${config.openaiKey}` },
      timeoutMilliseconds: config.timeoutMilliseconds,
      body: {
        model: PROVIDER_DEFINITIONS.openai.modelId,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: request.instructions },
          { role: 'user', content: messageContentOf(request) },
        ],
      },
    });
    if (!response.ok) {
      return response;
    }
    const parsed = completionSchema.safeParse(response.json);
    if (!parsed.success) {
      const detail = 'OpenAI answered in a shape this demo does not understand';
      return {
        ok: false,
        problem: { kind: 'rejected', provider: 'openai', seconds: null, detail },
      };
    }
    return {
      ok: true,
      text: parsed.data.choices[0]?.message.content ?? '',
      usage: {
        inputTokens: parsed.data.usage.prompt_tokens,
        outputTokens: parsed.data.usage.completion_tokens,
      },
    };
  },
});
