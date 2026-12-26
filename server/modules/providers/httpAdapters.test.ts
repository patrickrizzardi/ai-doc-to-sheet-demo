import { afterAll, expect, test } from 'bun:test';

import { createAnthropicAdapter } from './anthropicAdapter.ts';
import { createOpenAiAdapter } from './openaiAdapter.ts';
import { readProviderConfig } from './providerConfig.ts';
import type { ProviderConfig } from './providerConfig.ts';
import type { ProviderRequest } from './providerTypes.ts';

const request: ProviderRequest = {
  kind: 'invoice',
  instructions: 'Return JSON.',
  documentText: 'Invoice no: 1',
  pdf: { fileName: 'a.pdf', base64: 'QUJD' },
  correction: null,
};

const seenRequests: Array<{ path: string; headers: Headers; body: unknown }> = [];

const stub = Bun.serve({
  port: 0,
  fetch: async (incoming) => {
    const { pathname } = new URL(incoming.url);
    if (pathname === '/slow/v1/messages') {
      await Bun.sleep(300);
      return Response.json({});
    }
    seenRequests.push({ path: pathname, headers: incoming.headers, body: await incoming.json() });
    if (pathname === '/v1/chat/completions') {
      return Response.json({
        choices: [{ message: { content: '{"answer":1}' } }],
        usage: { prompt_tokens: 7, completion_tokens: 3 },
      });
    }
    return Response.json({
      content: [{ type: 'text', text: '{"answer":2}' }],
      usage: { input_tokens: 11, output_tokens: 4 },
    });
  },
});

afterAll(async () => {
  await stub.stop(true);
});

const configFor = (path: string, timeout: string): ProviderConfig => {
  const result = readProviderConfig({
    OPENAI_API_KEY: 'test-openai-key',
    ANTHROPIC_API_KEY: 'test-anthropic-key',
    OPENAI_BASE_URL: `http://127.0.0.1:${stub.port}${path}`,
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${stub.port}${path}`,
    PROVIDER_TIMEOUT_MS: timeout,
  });
  if (!result.ok) {
    throw new Error(result.message);
  }
  return result.config;
};

test('Medium: OpenAI gets the key, the model and the PDF as a file part, and its answer and usage come back', async () => {
  const outcome = await createOpenAiAdapter(configFor('', '5000')).complete(request);
  expect(outcome).toEqual({
    ok: true,
    text: '{"answer":1}',
    usage: { inputTokens: 7, outputTokens: 3 },
  });
  const seen = seenRequests.find((entry) => entry.path === '/v1/chat/completions');
  expect(seen?.headers.get('authorization')).toBe('Bearer test-openai-key');
  expect(JSON.stringify(seen?.body)).toContain('"model":"gpt-4o-mini"');
  expect(JSON.stringify(seen?.body)).toContain('data:application/pdf;base64,QUJD');
});

test('Medium: Anthropic gets the key and the PDF as a document block, and its answer and usage come back', async () => {
  const outcome = await createAnthropicAdapter(configFor('', '5000')).complete(request);
  expect(outcome).toEqual({
    ok: true,
    text: '{"answer":2}',
    usage: { inputTokens: 11, outputTokens: 4 },
  });
  const seen = seenRequests.find((entry) => entry.path === '/v1/messages');
  expect(seen?.headers.get('x-api-key')).toBe('test-anthropic-key');
  expect(JSON.stringify(seen?.body)).toContain('"type":"document"');
});

test('Medium: a provider that does not answer in time is a timeout problem, and a missing key is not_configured', async () => {
  const slow = await createAnthropicAdapter(configFor('/slow', '50')).complete(request);
  expect(!slow.ok && slow.problem.kind).toBe('timeout');
  const withoutKey = readProviderConfig({});
  if (!withoutKey.ok) {
    throw new Error(withoutKey.message);
  }
  const missing = await createOpenAiAdapter(withoutKey.config).complete(request);
  expect(!missing.ok && missing.problem.kind).toBe('not_configured');
});

test('Medium: a copied .env.example with empty keys still runs the mock and reports missing keys as not_configured', async () => {
  const copiedExample = readProviderConfig({
    OPENAI_API_KEY: 'test-openai-key',
    ANTHROPIC_API_KEY: '',
    OPENAI_BASE_URL: '',
    PROVIDER_TIMEOUT_MS: '',
  });
  if (!copiedExample.ok) {
    throw new Error(copiedExample.message);
  }
  expect(copiedExample.config.anthropicKey).toBeUndefined();
  expect(copiedExample.config.openaiBaseUrl).toBe('https://api.openai.com');
  const missing = await createAnthropicAdapter(copiedExample.config).complete(request);
  expect(!missing.ok && missing.problem.kind).toBe('not_configured');
});
