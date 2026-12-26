import type { ProviderProblem } from '@shared/validation/actionResults.ts';
import type { ProviderId } from '@shared/validation/providerCatalog.ts';

const MILLISECONDS_PER_SECOND = 1000;
const MAX_DETAIL_LENGTH = 300;

export interface JsonRequest {
  readonly provider: ProviderId;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: unknown;
  readonly timeoutMilliseconds: number;
}

export type JsonResponse =
  | { readonly ok: true; readonly json: unknown }
  | { readonly ok: false; readonly problem: ProviderProblem };

const isTimeout = (error: unknown): boolean =>
  error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError');

export const postJson = async ({
  provider,
  url,
  headers,
  body,
  timeoutMilliseconds,
}: JsonRequest): Promise<JsonResponse> => {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMilliseconds),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, MAX_DETAIL_LENGTH);
      return {
        ok: false,
        problem: {
          kind: 'rejected',
          provider,
          seconds: null,
          detail: `HTTP ${response.status}: ${detail}`,
        },
      };
    }
    return { ok: true, json: await response.json() };
  } catch (error) {
    if (isTimeout(error)) {
      const seconds = Math.round(timeoutMilliseconds / MILLISECONDS_PER_SECOND);
      return {
        ok: false,
        problem: { kind: 'timeout', provider, seconds, detail: 'No answer in time' },
      };
    }
    const detail = error instanceof Error ? error.message : String(error);
    return { ok: false, problem: { kind: 'unreachable', provider, seconds: null, detail } };
  }
};
