import { DOCUMENT_DEFINITIONS } from './documentSchemas.ts';
import type { DocumentKind } from './documentSchemas.ts';
import type { AiField } from './extractionSchemas.ts';
import {
  fieldProblemOf,
  formatCents,
  formatCentsForDisplay,
  parseAmountToCents,
} from './fieldValidators.ts';

export type FieldStatus = 'ok' | 'flag' | 'edited';

export interface FieldReview {
  readonly name: string;
  readonly status: FieldStatus;
  readonly reason: string | null;
  readonly suggestedValue: string | null;
}

export interface ReviewRequest {
  readonly kind: DocumentKind;
  readonly values: Readonly<Record<string, string>>;
  readonly aiFields: ReadonlyArray<AiField>;
  readonly editedNames: ReadonlyArray<string>;
}

const TAX_FIELD_NAME: Partial<Record<DocumentKind, string>> = { invoice: 'vat', receipt: 'tax' };
const TAX_LABEL: Partial<Record<DocumentKind, string>> = { invoice: 'VAT', receipt: 'tax' };

const flag = (name: string, reason: string, suggestedValue: string | null = null): FieldReview => ({
  name,
  status: 'flag',
  reason,
  suggestedValue,
});

interface FieldSubject {
  readonly name: string;
  readonly value: string;
  readonly aiField: AiField | undefined;
  readonly isEdited: boolean;
  readonly problem: string | null;
}

const reviewOne = ({ name, value, aiField, isEdited, problem }: FieldSubject): FieldReview => {
  if (value.trim() === '') {
    return flag(name, 'Not found in the document. Type it in if it is there.');
  }
  if (problem !== null) {
    return flag(name, `The value "${value}" is not valid. ${problem}`);
  }
  if (isEdited) {
    return { name, status: 'edited', reason: null, suggestedValue: null };
  }
  if (aiField?.confidence === 'low') {
    return flag(name, aiField.reason ?? 'Not sure about this one. Please check it.');
  }
  return { name, status: 'ok', reason: null, suggestedValue: null };
};

const totalMismatchOf = (
  kind: DocumentKind,
  values: Readonly<Record<string, string>>,
): FieldReview | null => {
  const taxName = TAX_FIELD_NAME[kind];
  if (taxName === undefined) {
    return null;
  }
  const subtotal = parseAmountToCents(values.subtotal ?? '');
  const tax = parseAmountToCents(values[taxName] ?? '');
  const total = parseAmountToCents(values.total ?? '');
  if (subtotal === null || tax === null || total === null || subtotal + tax === total) {
    return null;
  }
  const expected = subtotal + tax;
  const documentNoun = DOCUMENT_DEFINITIONS[kind].label.toLowerCase();
  return flag(
    'total',
    `Doesn't add up: subtotal + ${TAX_LABEL[kind] ?? 'tax'} is ${formatCentsForDisplay(expected)}, the ${documentNoun} says ${formatCentsForDisplay(total)}.`,
    formatCents(expected),
  );
};

export const reviewFields = ({
  kind,
  values,
  aiFields,
  editedNames,
}: ReviewRequest): Array<FieldReview> => {
  const edited = new Set(editedNames);
  const reviews = DOCUMENT_DEFINITIONS[kind].fields.map((field) => {
    const value = values[field.name] ?? '';
    const aiField = aiFields.find((candidate) => candidate.name === field.name);
    const problem = value.trim() === '' ? null : fieldProblemOf(field.format, value);
    return reviewOne({
      name: field.name,
      value,
      aiField,
      isEdited: edited.has(field.name),
      problem,
    });
  });
  const mismatch = totalMismatchOf(kind, values);
  if (mismatch === null) {
    return reviews;
  }
  return reviews.map((review) => (review.name === mismatch.name ? mismatch : review));
};
