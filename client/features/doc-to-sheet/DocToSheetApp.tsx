'use client';

import type { ReactElement } from 'react';

import type { CostExamples } from '@shared/validation/actionResults.ts';

import CsvStrip from './components/CsvStrip.tsx';
import InputPanel from './components/InputPanel.tsx';
import Intro from './components/Intro.tsx';
import MobileBar from './components/MobileBar.tsx';
import OutputPanel from './components/OutputPanel.tsx';
import TopBar from './components/TopBar.tsx';
import styles from './DocToSheetApp.module.css';
import { useDocToSheet } from './useDocToSheet.ts';

interface DocToSheetAppProps {
  readonly costExamples: CostExamples;
}

const DocToSheetApp = ({ costExamples }: DocToSheetAppProps): ReactElement => {
  const controller = useDocToSheet();
  const { state, dispatch, csvMessage, saveCsv } = controller;
  return (
    <>
      <TopBar
        provider={state.provider}
        disabled={state.phase === 'extracting'}
        onProviderChange={(provider) => {
          dispatch({ type: 'providerChosen', provider });
        }}
      />
      <main className={styles.page}>
        <Intro />
        <div className={styles.work}>
          <InputPanel controller={controller} costExamples={costExamples} />
          <div className={styles.arrow} aria-hidden="true">
            →
          </div>
          <OutputPanel controller={controller} />
        </div>
        <div className={styles.csv}>
          <CsvStrip state={state} csvMessage={csvMessage} onDownload={saveCsv} />
        </div>
      </main>
      <MobileBar controller={controller} />
    </>
  );
};

export default DocToSheetApp;
