import { useRef } from 'react';
import type { ReactElement } from 'react';

import type { CostExamples, LoadedDocument } from '@shared/validation/actionResults.ts';

import type { DocToSheetState } from '../docToSheetState.ts';
import type { DocToSheetController } from '../useDocToSheet.ts';
import Alert from './Alert.tsx';
import Button from './Button.tsx';
import CostLine from './CostLine.tsx';
import DocumentInput from './DocumentInput.tsx';
import styles from './InputPanel.module.css';
import Panel from './Panel.tsx';
import SchemaPicker from './SchemaPicker.tsx';
import SourceDocument from './SourceDocument.tsx';
import { highlightTargetOf } from './sourceDocumentLayout.ts';

interface InputPanelProps {
  readonly controller: DocToSheetController;
  readonly costExamples: CostExamples;
}

const documentSummaryOf = (document: LoadedDocument): string => {
  if (document.source === 'text') {
    return `Pasted text · ${document.wordCount} words`;
  }
  return `${document.fileName} · ${document.pageCount} ${document.pageCount === 1 ? 'page' : 'pages'}`;
};

const flaggedHighlightsOf = (controller: DocToSheetController): Array<string> => {
  const { results, phase } = controller.state;
  if (results === null || phase !== 'results') {
    return [];
  }
  return results.reviews
    .filter((review) => review.status === 'flag')
    .map((review) => results.aiFields.find((field) => field.name === review.name)?.quote)
    .filter((quote): quote is string => typeof quote === 'string' && quote !== '')
    .map(highlightTargetOf);
};

const PHASES_SHOWING_DOCUMENT: ReadonlyArray<DocToSheetState['phase']> = [
  'extracting',
  'results',
  'error-provider',
];

const shownDocumentOf = (state: DocToSheetState): LoadedDocument | null =>
  PHASES_SHOWING_DOCUMENT.includes(state.phase) ? state.document : null;

const headerSummaryOf = (
  state: DocToSheetState,
  shownDocument: LoadedDocument | null,
): string | null => {
  if (state.phase === 'error-file') {
    return state.documentProblem?.fileName ?? null;
  }
  return shownDocument === null ? null : documentSummaryOf(shownDocument);
};

const InputPanel = ({ controller, costExamples }: InputPanelProps): ReactElement => {
  const { state, dispatch, startRun } = controller;
  const fileInput = useRef<HTMLInputElement>(null);
  const isExtracting = state.phase === 'extracting';
  const shownDocument = shownDocumentOf(state);
  const showsInputBody = state.phase === 'empty' || state.phase === 'error-file';
  const headerSummary = headerSummaryOf(state, shownDocument);
  const chooseFile = (): void => {
    fileInput.current?.click();
  };

  return (
    <Panel
      headingId="input-heading"
      badge="IN"
      title="Your document"
      headerExtra={
        headerSummary === null ? null : <span className={styles.fileName}>{headerSummary}</span>
      }
    >
      <input
        ref={fileInput}
        type="file"
        accept="application/pdf,.pdf"
        className={styles.fileInput}
        aria-label="Choose a PDF file"
        tabIndex={-1}
        onChange={(event) => {
          dispatch({ type: 'fileChosen', file: event.target.files?.[0] ?? null });
          event.target.value = '';
        }}
      />
      <SchemaPicker
        kind={state.kind}
        disabled={isExtracting}
        onKindChange={(kind) => {
          dispatch({ type: 'kindChosen', kind });
        }}
      />
      <DocumentInput
        inputMode={state.inputMode}
        pastedText={state.pastedText}
        chosenFile={state.chosenFile}
        inputHint={state.inputHint}
        disabled={isExtracting}
        showBody={showsInputBody}
        showDropZone={state.phase === 'empty'}
        onInputModeChange={(inputMode) => {
          dispatch({ type: 'inputModeChosen', inputMode });
        }}
        onTextChange={(text) => {
          dispatch({ type: 'textPasted', text });
        }}
        onFileChange={(file) => {
          dispatch({ type: 'fileChosen', file });
        }}
        onUseSample={() => {
          startRun('sample');
        }}
        onChooseFile={chooseFile}
      />
      {state.phase === 'error-file' && state.documentProblem !== null ? (
        <Alert title={state.documentProblem.title} explanation={state.documentProblem.explanation}>
          <Button
            size="small"
            onClick={() => {
              dispatch({ type: 'inputModeChosen', inputMode: 'paste' });
            }}
          >
            Paste text instead
          </Button>
          <Button
            size="small"
            variant="ghost"
            onClick={() => {
              startRun('sample');
            }}
          >
            Use a sample invoice
          </Button>
          <Button size="small" variant="ghost" onClick={chooseFile}>
            Choose another PDF
          </Button>
        </Alert>
      ) : null}
      {shownDocument === null ? null : (
        <SourceDocument document={shownDocument} highlights={flaggedHighlightsOf(controller)} />
      )}
      <div className={styles.actions}>
        {state.phase === 'empty' || state.phase === 'error-file' ? (
          <Button
            variant="primary"
            wide
            onClick={() => {
              startRun('input');
            }}
          >
            Extract fields
          </Button>
        ) : null}
        {state.phase === 'results' || state.phase === 'error-provider' ? (
          <Button
            wide
            onClick={() => {
              startRun('again');
            }}
          >
            Extract again
          </Button>
        ) : null}
        {isExtracting ? (
          <Button wide disabled aria-disabled="true">
            Extracting… (use Stop on the right)
          </Button>
        ) : null}
      </div>
      <CostLine costExamples={costExamples} provider={state.provider} />
    </Panel>
  );
};

export default InputPanel;
