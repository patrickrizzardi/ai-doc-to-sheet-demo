import type { ProviderRequest } from './providerTypes.ts';

const PDF_INSTRUCTION = 'The document is attached as a PDF. Extract the fields from it.';

export const userTextOf = ({ documentText, pdf, correction }: ProviderRequest): string => {
  const base = pdf === null ? `Document text:\n\n${documentText}` : PDF_INSTRUCTION;
  return correction === null ? base : `${base}\n\n${correction}`;
};
