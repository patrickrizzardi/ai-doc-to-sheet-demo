export const DOCUMENT_KINDS = ['invoice', 'receipt', 'lead_email'] as const;

export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export type FieldFormat = 'text' | 'date' | 'amount' | 'currency' | 'email';

export interface FieldDefinition {
  readonly name: string;
  readonly label: string;
  readonly format: FieldFormat;
  readonly description: string;
}

export interface DocumentDefinition {
  readonly kind: DocumentKind;
  readonly label: string;
  readonly csvFileName: string;
  readonly fields: ReadonlyArray<FieldDefinition>;
}

const amount = (name: string, label: string, description: string): FieldDefinition => ({
  name,
  label,
  format: 'amount',
  description,
});

const text = (name: string, label: string, description: string): FieldDefinition => ({
  name,
  label,
  format: 'text',
  description,
});

const date = (name: string, label: string, description: string): FieldDefinition => ({
  name,
  label,
  format: 'date',
  description,
});

const currency: FieldDefinition = {
  name: 'currency',
  label: 'Currency',
  format: 'currency',
  description: 'Three-letter ISO 4217 code such as GBP, USD or EUR',
};

export const DOCUMENT_DEFINITIONS: Record<DocumentKind, DocumentDefinition> = {
  invoice: {
    kind: 'invoice',
    label: 'Invoice',
    csvFileName: 'invoices.csv',
    fields: [
      text('vendor', 'Vendor', 'Name of the company that issued the invoice'),
      text('invoice_number', 'Invoice number', 'The invoice number or reference'),
      date('invoice_date', 'Invoice date', 'Date the invoice was issued'),
      date('due_date', 'Due date', 'Date payment is due'),
      text('bill_to', 'Bill to', 'Name and address of the customer being billed'),
      currency,
      amount('subtotal', 'Subtotal', 'Total before VAT or tax'),
      amount('vat', 'VAT', 'VAT or tax amount'),
      amount('total', 'Total', 'Total amount due'),
    ],
  },
  receipt: {
    kind: 'receipt',
    label: 'Receipt',
    csvFileName: 'receipts.csv',
    fields: [
      text('merchant', 'Merchant', 'Name of the shop or business'),
      date('receipt_date', 'Receipt date', 'Date of the purchase'),
      text('payment_method', 'Payment method', 'Card, cash or another way of paying'),
      currency,
      amount('subtotal', 'Subtotal', 'Total before tax'),
      amount('tax', 'Tax', 'Tax amount'),
      amount('total', 'Total', 'Total paid'),
    ],
  },
  lead_email: {
    kind: 'lead_email',
    label: 'Lead email',
    csvFileName: 'lead_emails.csv',
    fields: [
      text('sender_name', 'Sender name', 'Name of the person who wrote the email'),
      {
        name: 'sender_email',
        label: 'Sender email',
        format: 'email',
        description: 'Email address of the sender',
      },
      text('company', 'Company', 'Company the sender works for'),
      text('phone', 'Phone', 'Phone number given in the email'),
      text('interest', 'Interest', 'What the sender is asking about'),
      text('next_step', 'Next step', 'What the sender wants to happen next'),
    ],
  },
};

export const isDocumentKind = (value: string): value is DocumentKind =>
  DOCUMENT_KINDS.some((kind) => kind === value);

export const fieldDefinitionsOf = (kind: DocumentKind): ReadonlyArray<FieldDefinition> =>
  DOCUMENT_DEFINITIONS[kind].fields;
