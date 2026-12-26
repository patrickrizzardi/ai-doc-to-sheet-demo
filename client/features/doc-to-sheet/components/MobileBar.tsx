import type { ReactElement } from 'react';

import type { DocToSheetController } from '../useDocToSheet.ts';
import Button from './Button.tsx';
import styles from './MobileBar.module.css';

interface MobileBarProps {
  readonly controller: DocToSheetController;
}

const MobileBar = ({ controller }: MobileBarProps): ReactElement => {
  const { state, startRun, stopRun, switchToMock, saveCsv } = controller;
  const isMockProblem = state.providerProblem?.provider === 'mock';
  const retryExtraction = (): void => {
    startRun('again');
  };
  return (
    <div className={styles.bar}>
      {state.phase === 'empty' || state.phase === 'error-file' ? (
        <Button
          variant="primary"
          onClick={() => {
            startRun('input');
          }}
        >
          Extract fields
        </Button>
      ) : null}
      {state.phase === 'extracting' ? <Button onClick={stopRun}>Stop extracting</Button> : null}
      {state.phase === 'results' ? (
        <Button variant="primary" onClick={saveCsv}>
          ↓ Download CSV
        </Button>
      ) : null}
      {state.phase === 'error-provider' ? (
        <Button variant="primary" onClick={isMockProblem ? retryExtraction : switchToMock}>
          {isMockProblem ? 'Try Mock again' : 'Switch to Mock'}
        </Button>
      ) : null}
    </div>
  );
};

export default MobileBar;
