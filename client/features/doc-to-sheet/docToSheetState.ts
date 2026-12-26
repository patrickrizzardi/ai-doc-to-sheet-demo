import type {
  DocumentProblem,
  LoadedDocument,
  ProviderProblem,
} from '@shared/validation/actionResults.ts';
import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';
import type { AiField } from '@shared/validation/extractionSchemas.ts';
import { fieldProblemOf, normalizeFieldValue } from '@shared/validation/fieldValidators.ts';
import type { ProviderId } from '@shared/validation/providerCatalog.ts';
import { reviewFields } from '@shared/validation/reviewFields.ts';
import type { FieldReview } from '@shared/validation/reviewFields.ts';

export type Phase = 'empty' | 'extracting' | 'results' | 'error-file' | 'error-provider';
export type InputMode = 'upload' | 'paste';
export type ExtractStep = 'read' | 'extract' | 'check';

export interface ExtractionResults {
  readonly provider: ProviderId;
  readonly aiFields: ReadonlyArray<AiField>;
  readonly values: Readonly<Record<string, string>>;
  readonly editedNames: ReadonlyArray<string>;
  readonly reviews: ReadonlyArray<FieldReview>;
  readonly fieldErrors: Readonly<Record<string, string>>;
}

export interface DocToSheetState {
  readonly phase: Phase;
  readonly kind: DocumentKind;
  readonly provider: ProviderId;
  readonly inputMode: InputMode;
  readonly pastedText: string;
  readonly chosenFile: File | null;
  readonly document: LoadedDocument | null;
  readonly documentProblem: DocumentProblem | null;
  readonly providerProblem: ProviderProblem | null;
  readonly inputHint: string | null;
  readonly step: ExtractStep;
  readonly results: ExtractionResults | null;
}

export type InputAction =
  | { readonly type: 'kindChosen'; readonly kind: DocumentKind }
  | { readonly type: 'providerChosen'; readonly provider: ProviderId }
  | { readonly type: 'inputModeChosen'; readonly inputMode: InputMode }
  | { readonly type: 'textPasted'; readonly text: string }
  | { readonly type: 'fileChosen'; readonly file: File | null }
  | { readonly type: 'inputHintShown'; readonly hint: string };

export type RunAction =
  | { readonly type: 'runStarted' }
  | { readonly type: 'documentRead'; readonly document: LoadedDocument }
  | { readonly type: 'documentFailed'; readonly problem: DocumentProblem }
  | { readonly type: 'providerAnswered' }
  | { readonly type: 'providerFailed'; readonly problem: ProviderProblem }
  | { readonly type: 'runFinished'; readonly results: ExtractionResults }
  | { readonly type: 'runStopped' };

export type FieldAction =
  | { readonly type: 'fieldTyped'; readonly name: string; readonly value: string }
  | { readonly type: 'fieldCommitted'; readonly name: string }
  | { readonly type: 'fieldReverted'; readonly name: string }
  | { readonly type: 'suggestionUsed'; readonly name: string; readonly value: string };

export type DocToSheetAction = InputAction | RunAction | FieldAction;

const INPUT_ACTION_TYPES: ReadonlyArray<string> = [
  'kindChosen',
  'providerChosen',
  'inputModeChosen',
  'textPasted',
  'fileChosen',
  'inputHintShown',
];
const RUN_ACTION_TYPES: ReadonlyArray<string> = [
  'runStarted',
  'documentRead',
  'documentFailed',
  'providerAnswered',
  'providerFailed',
  'runFinished',
  'runStopped',
];

const isInputAction = (action: DocToSheetAction): action is InputAction =>
  INPUT_ACTION_TYPES.includes(action.type);

const isRunAction = (action: DocToSheetAction): action is RunAction =>
  RUN_ACTION_TYPES.includes(action.type);

export const initialState: DocToSheetState = {
  phase: 'empty',
  kind: 'invoice',
  provider: 'mock',
  inputMode: 'upload',
  pastedText: '',
  chosenFile: null,
  document: null,
  documentProblem: null,
  providerProblem: null,
  inputHint: null,
  step: 'read',
  results: null,
};

const aiValueOf = (results: ExtractionResults, name: string): string =>
  results.aiFields.find((field) => field.name === name)?.value ?? '';

const withReviews = (
  kind: DocumentKind,
  results: ExtractionResults,
  values: Readonly<Record<string, string>>,
  editedNames: ReadonlyArray<string>,
): ExtractionResults => ({
  ...results,
  values,
  editedNames,
  reviews: reviewFields({ kind, values, aiFields: results.aiFields, editedNames }),
});

const withoutKey = (
  record: Readonly<Record<string, string>>,
  name: string,
): Record<string, string> =>
  Object.fromEntries(Object.entries(record).filter(([key]) => key !== name));

const editedNamesAfter = (
  results: ExtractionResults,
  name: string,
  value: string,
): ReadonlyArray<string> => {
  const others = results.editedNames.filter((editedName) => editedName !== name);
  return value === aiValueOf(results, name) ? others : [...others, name];
};

const commitField = (
  kind: DocumentKind,
  results: ExtractionResults,
  name: string,
): ExtractionResults => {
  const definition = DOCUMENT_DEFINITIONS[kind].fields.find((field) => field.name === name);
  if (definition === undefined) {
    return results;
  }
  const typed = results.values[name] ?? '';
  const problem = fieldProblemOf(definition.format, typed);
  if (problem !== null) {
    return {
      ...withReviews(kind, results, results.values, editedNamesAfter(results, name, typed)),
      fieldErrors: { ...results.fieldErrors, [name]: problem },
    };
  }
  const normalized = normalizeFieldValue(definition.format, typed);
  const values = { ...results.values, [name]: normalized };
  return {
    ...withReviews(kind, results, values, editedNamesAfter(results, name, normalized)),
    fieldErrors: withoutKey(results.fieldErrors, name),
  };
};

const setField = (
  kind: DocumentKind,
  results: ExtractionResults,
  name: string,
  value: string,
): ExtractionResults => ({
  ...withReviews(
    kind,
    results,
    { ...results.values, [name]: value },
    editedNamesAfter(results, name, value),
  ),
  fieldErrors: withoutKey(results.fieldErrors, name),
});

const updateResults = (
  state: DocToSheetState,
  change: (results: ExtractionResults) => ExtractionResults,
): DocToSheetState =>
  state.results === null ? state : { ...state, results: change(state.results) };

const leaveFileError = (state: DocToSheetState): Phase =>
  state.phase === 'error-file' ? 'empty' : state.phase;

const reduceInput = (state: DocToSheetState, action: InputAction): DocToSheetState => {
  switch (action.type) {
    case 'kindChosen':
      return { ...state, kind: action.kind, results: null, phase: 'empty', inputHint: null };
    case 'providerChosen':
      return { ...state, provider: action.provider };
    case 'inputModeChosen':
      return action.inputMode === state.inputMode
        ? state
        : {
            ...state,
            inputMode: action.inputMode,
            phase: 'empty',
            document: null,
            results: null,
            documentProblem: null,
            providerProblem: null,
            inputHint: null,
          };
    case 'textPasted':
      return { ...state, pastedText: action.text, inputHint: null };
    case 'fileChosen':
      return {
        ...state,
        chosenFile: action.file,
        inputHint: null,
        documentProblem: null,
        phase: leaveFileError(state),
      };
    case 'inputHintShown':
      return { ...state, inputHint: action.hint };
    default:
      return state;
  }
};

const reduceRun = (state: DocToSheetState, action: RunAction): DocToSheetState => {
  switch (action.type) {
    case 'runStarted':
      return {
        ...state,
        phase: 'extracting',
        step: 'read',
        inputHint: null,
        documentProblem: null,
        providerProblem: null,
        results: null,
      };
    case 'documentRead':
      return { ...state, document: action.document, step: 'extract' };
    case 'providerAnswered':
      return { ...state, step: 'check' };
    case 'documentFailed':
      return { ...state, phase: 'error-file', document: null, documentProblem: action.problem };
    case 'providerFailed':
      return { ...state, phase: 'error-provider', providerProblem: action.problem };
    case 'runFinished':
      return { ...state, phase: 'results', results: action.results };
    case 'runStopped':
      return { ...state, phase: 'empty', document: null, step: 'read' };
    default:
      return state;
  }
};

const reduceFields = (state: DocToSheetState, action: FieldAction): DocToSheetState => {
  switch (action.type) {
    case 'fieldTyped':
    case 'suggestionUsed':
      return updateResults(state, (results) =>
        setField(state.kind, results, action.name, action.value),
      );
    case 'fieldCommitted':
      return updateResults(state, (results) => commitField(state.kind, results, action.name));
    case 'fieldReverted':
      return updateResults(state, (results) =>
        setField(state.kind, results, action.name, aiValueOf(results, action.name)),
      );
    default:
      return state;
  }
};

export const docToSheetReducer = (
  state: DocToSheetState,
  action: DocToSheetAction,
): DocToSheetState => {
  if (isInputAction(action)) {
    return reduceInput(state, action);
  }
  return isRunAction(action) ? reduceRun(state, action) : reduceFields(state, action);
};
