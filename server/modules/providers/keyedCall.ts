import type { z } from 'zod';

import type { ProviderProblem, TokenUsage } from '@shared/validation/actionResults.ts';
import { PROVIDER_DEFINITIONS } from '@shared/validation/providerCatalog.ts';
import type { ProviderId } from '@shared/validation/providerCatalog.ts';

import { postJson } from './postJson.ts';
import type { ProviderOutcome } from './providerTypes.ts';

export interface KeyedCall<Answer> {
  readonly provider: ProviderId;
  readonly keyVariable: string;
  readonly key: string | undefined;
  readonly url: string;
  readonly headersFor: (key: string) => Readonly<Record<string, string>>;
  readonly timeoutMilliseconds: number;
  readonly body: unknown;
  readonly answerSchema: z.ZodType<Answer>;
  readonly outcomeOf: (answer: Answer) => { readonly text: string; readonly usage: TokenUsage };
}

const missingKeyProblem = (provider: ProviderId, keyVariable: string): ProviderProblem => ({
  kind: 'not_configured',
  provider,
  seconds: null,
  detail: `${keyVariable} is not set on this server`,
});

const unexpectedShapeProblem = (provider: ProviderId): ProviderProblem => ({
  kind: 'rejected',
  provider,
  seconds: null,
  detail: `${PROVIDER_DEFINITIONS[provider].name} answered in a shape this demo does not understand`,
});

export const completeKeyedCall = async <Answer>(
  call: KeyedCall<Answer>,
): Promise<ProviderOutcome> => {
  if (call.key === undefined) {
    return { ok: false, problem: missingKeyProblem(call.provider, call.keyVariable) };
  }
  const response = await postJson({
    provider: call.provider,
    url: call.url,
    headers: call.headersFor(call.key),
    timeoutMilliseconds: call.timeoutMilliseconds,
    body: call.body,
  });
  if (!response.ok) {
    return response;
  }
  const parsed = call.answerSchema.safeParse(response.json);
  if (!parsed.success) {
    return { ok: false, problem: unexpectedShapeProblem(call.provider) };
  }
  return { ok: true, ...call.outcomeOf(parsed.data) };
};
