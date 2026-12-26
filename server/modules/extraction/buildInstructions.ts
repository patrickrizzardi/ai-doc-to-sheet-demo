import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';

export const buildInstructions = (kind: DocumentKind): string => {
  const definition = DOCUMENT_DEFINITIONS[kind];
  const fieldLines = definition.fields
    .map((field) => `- ${field.name} (${field.format}): ${field.description}`)
    .join('\n');
  return [
    `You read one ${definition.label.toLowerCase()} and return its fields as JSON.`,
    'Answer with one JSON object and nothing else: {"fields": {"<field name>": {"value", "confidence", "reason", "quote"}}}.',
    'Return every field below, using exactly these names:',
    fieldLines,
    'Rules:',
    '- value is a string, or null when the document does not contain the field. Never invent a value.',
    '- Write dates as YYYY-MM-DD, amounts as plain decimals with two decimals and no currency symbol or thousands separator (1180.00), currencies as three capital letters.',
    '- confidence is "high" when the document states the value plainly, otherwise "low".',
    '- reason is null when confidence is "high". When it is "low", write one plain sentence that starts with "Not sure." and says what you guessed and why.',
    '- quote is the exact words from the document that the value came from, or null.',
  ].join('\n');
};
