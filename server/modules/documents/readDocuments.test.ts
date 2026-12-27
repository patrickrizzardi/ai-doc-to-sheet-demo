import { expect, test } from 'bun:test';

import { MAX_PDF_BYTES, readPastedText, readPdfDocument } from './readDocuments.ts';

const buildPdf = (lines: ReadonlyArray<string>): Uint8Array => {
  const drawing =
    lines.length === 0
      ? ''
      : `BT /F1 12 Tf 72 720 Td ${lines.map((line) => `(${line}) Tj 0 -16 Td`).join(' ')} ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 5 0 R /Resources << /Font << /F1 4 0 R >> >> >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${drawing.length} >>\nstream\n${drawing}\nendstream`,
  ];
  let file = '%PDF-1.4\n';
  const offsets = objects.map((body, objectIndex) => {
    const offset = file.length;
    file += `${objectIndex + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xrefOffset = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  file += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return new TextEncoder().encode(file);
};

test('Medium: a text PDF is read into its words and page count', async () => {
  const result = await readPdfDocument(
    buildPdf(['Invoice no: INV-1', 'Total 12.00']),
    'invoice.pdf',
  );
  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.document.pageCount).toBe(1);
    expect(result.document.wordCount).toBe(5);
    expect(result.document.text).toContain('INV-1');
  }
});

test('Medium: a PDF with no text layer is reported as a scan, with the file name', async () => {
  const result = await readPdfDocument(buildPdf([]), 'scan_0042.pdf');
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.problem.kind).toBe('no_text_found');
    expect(result.problem.title).toBe('No text found in scan_0042.pdf');
  }
});

test('Medium: a file that is not a PDF, an empty file and an oversized file are each refused', async () => {
  const notPdf = await readPdfDocument(new TextEncoder().encode('hello'), 'notes.txt');
  const empty = await readPdfDocument(new Uint8Array(0), 'empty.pdf');
  const huge = await readPdfDocument(new Uint8Array(MAX_PDF_BYTES + 1), 'huge.pdf');
  expect(!notPdf.ok && notPdf.problem.kind).toBe('not_a_pdf');
  expect(!empty.ok && empty.problem.kind).toBe('no_file');
  expect(!huge.ok && huge.problem.kind).toBe('too_large');
});

test('Medium: pasted text is trimmed and counted, and blank text is refused', () => {
  const read = readPastedText('  Invoice no: 1\nTotal 2.00  ');
  expect(read.ok && read.document.wordCount).toBe(5);
  const blank = readPastedText('   ');
  expect(!blank.ok && blank.problem.kind).toBe('empty_text');
});
