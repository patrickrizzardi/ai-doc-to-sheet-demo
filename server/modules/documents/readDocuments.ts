import { extractText, getDocumentProxy } from 'unpdf';

import type { ReadDocumentResult } from '@shared/validation/actionResults.ts';

export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const MAX_TEXT_CHARACTERS = 30_000;
const PDF_SIGNATURE = '%PDF-';

const wordsIn = (text: string): number => text.split(/\s+/).filter((word) => word !== '').length;

const problem = (
  fileName: string,
  kind: 'no_text_found' | 'too_large' | 'not_a_pdf' | 'empty_text' | 'too_long' | 'no_file',
  title: string,
  explanation: string,
): ReadDocumentResult => ({ ok: false, problem: { kind, fileName, title, explanation } });

export const readPdfDocument = async (
  bytes: Uint8Array,
  fileName: string,
): Promise<ReadDocumentResult> => {
  if (bytes.byteLength === 0) {
    return problem(
      fileName,
      'no_file',
      'No file was added',
      'Choose a PDF, or paste the text instead.',
    );
  }
  if (bytes.byteLength > MAX_PDF_BYTES) {
    return problem(
      fileName,
      'too_large',
      `${fileName} is too big`,
      'The limit is 10 MB. Try a smaller PDF, or paste the text instead.',
    );
  }
  if (new TextDecoder().decode(bytes.subarray(0, PDF_SIGNATURE.length)) !== PDF_SIGNATURE) {
    return problem(
      fileName,
      'not_a_pdf',
      `${fileName} is not a PDF`,
      'Choose a PDF file, or paste the text instead.',
    );
  }
  try {
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const { totalPages, text } = await extractText(pdf, { mergePages: true });
    const wordCount = wordsIn(text);
    if (wordCount === 0) {
      return problem(
        fileName,
        'no_text_found',
        `No text found in ${fileName}`,
        'It looks like a photo or scan, so there is nothing to read. Paste the invoice text instead, or try the sample invoice.',
      );
    }
    if (text.length > MAX_TEXT_CHARACTERS) {
      return problem(
        fileName,
        'too_long',
        `${fileName} is too long`,
        'This demo reads documents up to about 30,000 characters.',
      );
    }
    return {
      ok: true,
      document: {
        source: 'pdf',
        fileName,
        pageCount: totalPages,
        wordCount,
        text,
        decorations: null,
      },
    };
  } catch {
    return problem(
      fileName,
      'not_a_pdf',
      `${fileName} could not be opened`,
      'The file may be damaged or password protected. Paste the text instead.',
    );
  }
};

export const readPastedText = (text: string): ReadDocumentResult => {
  const trimmed = text.trim();
  if (trimmed === '') {
    return problem(
      'Pasted text',
      'empty_text',
      'No text was pasted',
      'Paste the text of the document first.',
    );
  }
  if (trimmed.length > MAX_TEXT_CHARACTERS) {
    return problem(
      'Pasted text',
      'too_long',
      'The pasted text is too long',
      'This demo reads documents up to about 30,000 characters.',
    );
  }
  return {
    ok: true,
    document: {
      source: 'text',
      fileName: 'Pasted text',
      pageCount: 1,
      wordCount: wordsIn(trimmed),
      text: trimmed,
      decorations: null,
    },
  };
};
