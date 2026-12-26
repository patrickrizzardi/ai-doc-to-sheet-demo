import type { AiField } from './extractionSchemas.ts';
import type { ProviderId } from './providerCatalog.ts';
import type { FieldReview } from './reviewFields.ts';

type DocumentSource = 'pdf' | 'text';

interface DocumentDecorations {
  readonly handwriting: string;
  readonly stamp: string;
}

export interface LoadedDocument {
  readonly source: DocumentSource;
  readonly fileName: string;
  readonly pageCount: number;
  readonly wordCount: number;
  readonly text: string;
  readonly decorations: DocumentDecorations | null;
}

type DocumentProblemKind =
  'no_text_found' | 'too_large' | 'not_a_pdf' | 'empty_text' | 'too_long' | 'no_file';

export interface DocumentProblem {
  readonly kind: DocumentProblemKind;
  readonly fileName: string;
  readonly title: string;
  readonly explanation: string;
}

export type ReadDocumentResult =
  | { readonly ok: true; readonly document: LoadedDocument }
  | { readonly ok: false; readonly problem: DocumentProblem };

type ProviderProblemKind =
  'timeout' | 'not_configured' | 'rejected' | 'unreachable' | 'invalid_output';

export interface ProviderProblem {
  readonly kind: ProviderProblemKind;
  readonly provider: ProviderId;
  readonly seconds: number | null;
  readonly detail: string;
}

export interface TokenUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export type ExtractResult =
  | {
      readonly ok: true;
      readonly provider: ProviderId;
      readonly aiFields: ReadonlyArray<AiField>;
      readonly usage: TokenUsage;
    }
  | { readonly ok: false; readonly problem: ProviderProblem };

export type CheckResult =
  | {
      readonly ok: true;
      readonly values: Readonly<Record<string, string>>;
      readonly reviews: ReadonlyArray<FieldReview>;
    }
  | { readonly ok: false; readonly message: string };

interface CostExample {
  readonly provider: ProviderId;
  readonly name: string;
  readonly display: string;
}

export interface CostExamples {
  readonly asOf: string;
  readonly examples: ReadonlyArray<CostExample>;
}

export type CsvResult =
  | { readonly ok: true; readonly fileName: string; readonly csv: string }
  | { readonly ok: false; readonly message: string };
