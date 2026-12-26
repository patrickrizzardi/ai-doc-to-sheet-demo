import type { ReactElement } from 'react';

import styles from './Intro.module.css';

const STEPS = ['Add a document', 'Say what it is', 'Check the yellow fields, export'] as const;

const Intro = (): ReactElement => (
  <div className={styles.intro}>
    <h1 className={styles.title}>Messy document in, clean spreadsheet row out</h1>
    <ol className={styles.steps}>
      {STEPS.map((step, stepIndex) => (
        <li key={step} className={styles.step}>
          <span className={styles.number}>{stepIndex + 1}</span>
          {step}
        </li>
      ))}
    </ol>
  </div>
);

export default Intro;
