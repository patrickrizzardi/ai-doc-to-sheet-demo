import type { Dispatch } from 'react';

import type {
  LoadedDocument,
  ProviderProblem,
  ReadDocumentResult,
} from '@shared/validation/actionResults.ts';

import { checkFields, extractFields, loadSampleDocument, readDocument } from './actions.ts';
import type { DocToSheetAction, DocToSheetState } from './docToSheetState.ts';

export type RunSource = 'sample' | 'input' | 'again';

export interface FlowRequest {
  readonly state: DocToSheetState;
  readonly source: RunSource;
  readonly dispatch: Dispatch<DocToSheetAction>;
  readonly isCurrent: () => boolean;
}

const MISSING_INPUT_HINT = 'Add a PDF or paste text first';

export const missingInputHint = (state: DocToSheetState): string | null => {
  const hasInput =
    state.inputMode === 'upload' ? state.chosenFile !== null : state.pastedText.trim() !== '';
  return hasInput ? null : MISSING_INPUT_HINT;
};

const readSource = async ({ state, source }: FlowRequest): Promise<ReadDocumentResult> => {
  if (source === 'sample') {
    return { ok: true, document: await loadSampleDocument() };
  }
  if (source === 'again' && state.document !== null) {
    return { ok: true, document: state.document };
  }
  const formData = new FormData();
  if (state.inputMode === 'upload' && state.chosenFile !== null) {
    formData.set('file', state.chosenFile);
  } else {
    formData.set('text', state.pastedText);
  }
  return readDocument(formData);
};

const extractionForm = (state: DocToSheetState, document: LoadedDocument): FormData => {
  const formData = new FormData();
  formData.set('kind', state.kind);
  formData.set('provider', state.provider);
  formData.set('text', document.text);
  const { chosenFile } = state;
  if (document.source === 'pdf' && chosenFile !== null && chosenFile.name === document.fileName) {
    formData.set('file', chosenFile);
  }
  return formData;
};

const runSteps = async (request: FlowRequest): Promise<void> => {
  const { state, dispatch, isCurrent } = request;
  const read = await readSource(request);
  if (!isCurrent()) {
    return;
  }
  if (!read.ok) {
    dispatch({ type: 'documentFailed', problem: read.problem });
    return;
  }
  dispatch({ type: 'documentRead', document: read.document });
  const extracted = await extractFields(extractionForm(state, read.document));
  if (!isCurrent()) {
    return;
  }
  if (!extracted.ok) {
    dispatch({ type: 'providerFailed', problem: extracted.problem });
    return;
  }
  dispatch({ type: 'providerAnswered' });
  const checked = await checkFields({ kind: state.kind, aiFields: extracted.aiFields });
  if (!isCurrent()) {
    return;
  }
  if (!checked.ok) {
    dispatch({
      type: 'providerFailed',
      problem: {
        kind: 'invalid_output',
        provider: extracted.provider,
        seconds: null,
        detail: checked.message,
      },
    });
    return;
  }
  dispatch({
    type: 'runFinished',
    results: {
      provider: extracted.provider,
      aiFields: extracted.aiFields,
      values: checked.values,
      editedNames: [],
      reviews: checked.reviews,
      fieldErrors: {},
    },
  });
};

export const runExtractionFlow = async (request: FlowRequest): Promise<void> => {
  request.dispatch({ type: 'runStarted' });
  await runSteps(request);
};

export const unexpectedFailureOf = (state: DocToSheetState, error: unknown): ProviderProblem => ({
  kind: 'unreachable',
  provider: state.provider,
  seconds: null,
  detail: `The server did not answer: ${error instanceof Error ? error.message : String(error)}`,
});
