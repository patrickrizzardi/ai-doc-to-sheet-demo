import type { ProviderProblem, TokenUsage } from '@shared/validation/actionResults.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';
import type { ProviderId } from '@shared/validation/providerCatalog.ts';

export interface PdfAttachment {
  readonly fileName: string;
  readonly base64: string;
}

export interface ProviderRequest {
  readonly kind: DocumentKind;
  readonly instructions: string;
  readonly documentText: string;
  readonly pdf: PdfAttachment | null;
  readonly correction: string | null;
}

export type ProviderOutcome =
  | { readonly ok: true; readonly text: string; readonly usage: TokenUsage }
  | { readonly ok: false; readonly problem: ProviderProblem };

export interface ProviderAdapter {
  readonly id: ProviderId;
  readonly complete: (request: ProviderRequest) => Promise<ProviderOutcome>;
}
