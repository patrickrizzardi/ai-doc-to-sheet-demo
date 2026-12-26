import { useCallback, useReducer, useRef, useState } from 'react';

import { downloadCsv } from './downloadCsv.ts';
import { docToSheetReducer, initialState } from './docToSheetState.ts';
import type { DocToSheetAction, DocToSheetState } from './docToSheetState.ts';
import { missingInputHint, runExtractionFlow, unexpectedFailureOf } from './extractionFlow.ts';
import type { RunSource } from './extractionFlow.ts';

export interface DocToSheetController {
  readonly state: DocToSheetState;
  readonly dispatch: (action: DocToSheetAction) => void;
  readonly csvMessage: string | null;
  readonly startRun: (source: RunSource) => void;
  readonly stopRun: () => void;
  readonly switchToMock: () => void;
  readonly saveCsv: () => void;
}

export const useDocToSheet = (): DocToSheetController => {
  const [state, dispatch] = useReducer(docToSheetReducer, initialState);
  const [csvMessage, setCsvMessage] = useState<string | null>(null);
  const currentRun = useRef(0);

  const launch = useCallback(
    (launchState: DocToSheetState, source: RunSource): void => {
      currentRun.current += 1;
      const thisRun = currentRun.current;
      setCsvMessage(null);
      runExtractionFlow({
        state: launchState,
        source,
        dispatch,
        isCurrent: () => currentRun.current === thisRun,
      }).catch((error: unknown) => {
        if (currentRun.current === thisRun) {
          dispatch({ type: 'providerFailed', problem: unexpectedFailureOf(launchState, error) });
        }
      });
    },
    [dispatch],
  );

  const startRun = useCallback(
    (source: RunSource): void => {
      const hint = source === 'input' ? missingInputHint(state) : null;
      if (hint !== null) {
        dispatch({ type: 'inputHintShown', hint });
        return;
      }
      launch(state, source);
    },
    [launch, state],
  );

  const stopRun = useCallback((): void => {
    currentRun.current += 1;
    dispatch({ type: 'runStopped' });
  }, []);

  const switchToMock = useCallback((): void => {
    const mockState: DocToSheetState = { ...state, provider: 'mock' };
    dispatch({ type: 'providerChosen', provider: 'mock' });
    launch(mockState, 'again');
  }, [launch, state]);

  const saveCsv = useCallback((): void => {
    if (state.results === null) {
      return;
    }
    const { aiFields, values, editedNames } = state.results;
    downloadCsv({ kind: state.kind, aiFields, values, editedNames }).then(
      setCsvMessage,
      (error: unknown) => {
        setCsvMessage(`The CSV could not be downloaded: ${String(error)}`);
      },
    );
  }, [state.kind, state.results]);

  return { state, dispatch, csvMessage, startRun, stopRun, switchToMock, saveCsv };
};
