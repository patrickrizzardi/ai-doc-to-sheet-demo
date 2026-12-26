import type { AiField } from './extractionSchemas.ts';

export const valuesOfAiFields = (aiFields: ReadonlyArray<AiField>): Record<string, string> =>
  Object.fromEntries(aiFields.map((field) => [field.name, field.value]));
