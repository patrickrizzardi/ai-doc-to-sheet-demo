import type { LoadedDocument } from '@shared/validation/actionResults.ts';

export const SAMPLE_INVOICE_FILE_NAME = 'invoice_brightline_0317.pdf';

export const SAMPLE_INVOICE_TEXT = [
  'BRIGHTLINE Plumbing & Heating Ltd.',
  'Unit 4, Carrow Works, Norwich NR1 2DD · VAT GB 284 1193 07',
  'Invoice no: INV-20431',
  'Date: 17/03/25',
  'Due: end of month',
  'Bill to: Harbour & Finch Property Mgmt — 12 Quay St',
  'Boiler service (Vaillant ecoTEC) x1    185.00',
  'Replace TRV valves x4 @ 32.50    130.00',
  'Labour 6.5h @ 72/h    468.00',
  'Parts & sundries    140.33',
  'Subtotal    923.33',
  'VAT 20%    184.67',
  'TOTAL DUE (GBP)    1,180.00',
].join('\n');

const SAMPLE_WORD_COUNT = SAMPLE_INVOICE_TEXT.split(/\s+/).length;

export const loadSampleInvoice = (): LoadedDocument => ({
  source: 'pdf',
  fileName: SAMPLE_INVOICE_FILE_NAME,
  pageCount: 1,
  wordCount: SAMPLE_WORD_COUNT,
  text: SAMPLE_INVOICE_TEXT,
  decorations: { handwriting: 'pd? ask Dan', stamp: 'RECEIVED 19 MAR' },
});
