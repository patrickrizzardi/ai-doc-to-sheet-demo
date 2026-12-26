import type { ReactElement } from 'react';

import type { DocToSheetController } from '../useDocToSheet.ts';
import Button from './Button.tsx';
import EmptyOutput from './EmptyOutput.tsx';
import ExtractingOutput from './ExtractingOutput.tsx';
import styles from './OutputPanel.module.css';
import resultStyles from './OutputStates.module.css';
import Panel from './Panel.tsx';
import ProviderAlert from './ProviderAlert.tsx';
import ResultsOutput from './ResultsOutput.tsx';

interface OutputPanelProps {
  readonly controller: DocToSheetController;
}

const flaggedCountOf = (controller: DocToSheetController): number =>
  controller.state.results?.reviews.filter((review) => review.status === 'flag').length ?? 0;

const OutputPanel = ({ controller }: OutputPanelProps): ReactElement => {
  const { state, dispatch, startRun, stopRun, switchToMock, saveCsv } = controller;
  const { results, phase } = state;
  const flaggedCount = flaggedCountOf(controller);
  const lookRightCount = (results?.reviews.length ?? 0) - flaggedCount;
  const summary =
    phase === 'results' && results !== null ? (
      <div className={resultStyles.summary}>
        <span className={`${resultStyles.chip} ${resultStyles.chipOk}`}>
          ✓ {lookRightCount} look right
        </span>
        <span className={`${resultStyles.chip} ${resultStyles.chipWarn}`}>
          ⚠ {flaggedCount} need your check
        </span>
        <div className={resultStyles.desktopOnly}>
          <Button variant="primary" size="small" onClick={saveCsv}>
            ↓ Download CSV
          </Button>
        </div>
      </div>
    ) : null;
  return (
    <Panel
      headingId="output-heading"
      badge="OUT"
      title="Checked fields"
      headerExtra={summary}
      className={styles.out}
    >
      {phase === 'empty' || phase === 'error-file' ? <EmptyOutput kind={state.kind} /> : null}
      {phase === 'extracting' ? <ExtractingOutput state={state} onStop={stopRun} /> : null}
      {phase === 'error-provider' && state.providerProblem !== null ? (
        <ProviderAlert
          problem={state.providerProblem}
          onSwitchToMock={switchToMock}
          onTryAgain={() => {
            startRun('again');
          }}
        />
      ) : null}
      {phase === 'results' && results !== null ? (
        <ResultsOutput kind={state.kind} results={results} dispatch={dispatch} />
      ) : null}
    </Panel>
  );
};

export default OutputPanel;
