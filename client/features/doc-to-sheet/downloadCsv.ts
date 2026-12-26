import type { DocumentKind } from '@shared/validation/documentSchemas.ts';
import type { AiField } from '@shared/validation/extractionSchemas.ts';

export interface CsvDownloadRequest {
  readonly kind: DocumentKind;
  readonly aiFields: ReadonlyArray<AiField>;
  readonly values: Readonly<Record<string, string>>;
  readonly editedNames: ReadonlyArray<string>;
}

const FILE_NAME_PATTERN = /filename="([^"]+)"/;
const FALLBACK_FILE_NAME = 'extracted.csv';

const saveBlob = (blob: Blob, fileName: string): void => {
  const address = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = address;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(address);
};

export const downloadCsv = async (request: CsvDownloadRequest): Promise<string | null> => {
  try {
    const response = await fetch('/api/csv', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (!response.ok) {
      const body: unknown = await response.json();
      const message =
        typeof body === 'object' && body !== null && 'error' in body ? String(body.error) : '';
      return `The CSV could not be built. ${message}`.trim();
    }
    const disposition = response.headers.get('content-disposition') ?? '';
    const fileName = FILE_NAME_PATTERN.exec(disposition)?.[1] ?? FALLBACK_FILE_NAME;
    saveBlob(await response.blob(), fileName);
    return null;
  } catch (error) {
    return `The CSV could not be downloaded: ${error instanceof Error ? error.message : String(error)}`;
  }
};
