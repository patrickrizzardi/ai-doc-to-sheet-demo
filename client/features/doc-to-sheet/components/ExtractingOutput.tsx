import type { ReactElement } from 'react';

import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import { PROVIDER_DEFINITIONS } from '@shared/validation/providerCatalog.ts';

import type { DocToSheetState, ExtractStep } from '../docToSheetState.ts';
import Button from './Button.tsx';
import GhostLedger from './GhostLedger.tsx';
import { joinClasses } from './joinClasses.ts';
import styles from './OutputStates.module.css';

interface ExtractingOutputProps {
  readonly state: DocToSheetState;
  readonly onStop: () => void;
}

type StepMark = 'done' | 'now' | 'later';

const STEP_ORDER: ReadonlyArray<ExtractStep> = ['read', 'extract', 'check'];

const markOf = (step: ExtractStep, current: ExtractStep): StepMark => {
  const position = STEP_ORDER.indexOf(step) - STEP_ORDER.indexOf(current);
  if (position < 0) {
    return 'done';
  }
  return position === 0 ? 'now' : 'later';
};

const readLabelOf = (state: DocToSheetState, mark: StepMark): string => {
  const noun = state.inputMode === 'paste' ? 'text' : 'PDF';
  if (mark !== 'done' || state.document === null) {
    return `Reading the ${noun}…`;
  }
  const { document } = state;
  if (document.source === 'text') {
    return `Read the text: ${document.wordCount} words`;
  }
  return `Read the PDF: ${document.pageCount} ${document.pageCount === 1 ? 'page' : 'pages'}, ${document.wordCount} words`;
};

const ExtractingOutput = ({ state, onStop }: ExtractingOutputProps): ReactElement => {
  const { fields, label } = DOCUMENT_DEFINITIONS[state.kind];
  const providerName = PROVIDER_DEFINITIONS[state.provider].name;
  const marks = STEP_ORDER.map((step) => markOf(step, state.step));
  const labels = [
    readLabelOf(state, marks[0] ?? 'later'),
    `Extracting ${fields.length} ${label.toLowerCase()} fields with ${providerName}…`,
    'Checking totals and dates',
  ];
  return (
    <div>
      <div className={styles.progressRow}>
        <ol className={styles.progress} aria-live="polite">
          {labels.map((text, stepIndex) => {
            const mark = marks[stepIndex] ?? 'later';
            return (
              <li
                key={text}
                className={joinClasses(
                  mark === 'done' && styles.done,
                  mark === 'now' && styles.now,
                )}
              >
                <span className={styles.dot} aria-hidden={mark !== 'done'}>
                  {mark === 'done' ? '✓' : ''}
                </span>
                {text}
              </li>
            );
          })}
        </ol>
        <Button size="small" onClick={onStop}>
          Stop
        </Button>
      </div>
      <p className={styles.timeHint}>Mock takes about 2 s. OpenAI and Anthropic take 3–15 s.</p>
      <GhostLedger kind={state.kind} variant="loading" />
    </div>
  );
};

export default ExtractingOutput;
