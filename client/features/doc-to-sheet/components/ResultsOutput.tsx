import { useState } from 'react';
import type { ReactElement } from 'react';

import { PROVIDER_DEFINITIONS } from '@shared/validation/providerCatalog.ts';

import type { DocToSheetState, ExtractionResults, FieldAction } from '../docToSheetState.ts';
import FieldLedger from './FieldLedger.tsx';
import LinkButton from './LinkButton.tsx';
import styles from './OutputStates.module.css';

interface ResultsOutputProps {
  readonly kind: DocToSheetState['kind'];
  readonly results: ExtractionResults;
  readonly dispatch: (action: FieldAction) => void;
}

const MOCK_EXPLANATION =
  'Mock is a small rule-based reader that runs on this server, so no AI service is called and no key is needed.';
const PROVIDER_EXPLANATION =
  'The document text (and the PDF itself) was sent to the provider you chose, which returned each value with a quote from the page.';

const ResultsOutput = ({ kind, results, dispatch }: ResultsOutputProps): ReactElement => {
  const [isExplained, setIsExplained] = useState(false);
  const providerName = PROVIDER_DEFINITIONS[results.provider].name;
  return (
    <div>
      <div className={styles.aiRow}>
        <span className={styles.aiLabel}>
          ✦ Filled in by AI ({providerName}).{' '}
          <LinkButton
            aria-expanded={isExplained}
            aria-controls="how-this-works"
            onClick={() => {
              setIsExplained((wasExplained) => !wasExplained);
            }}
          >
            How this works
          </LinkButton>
        </span>
        <span className={styles.aiLabel}>Click any value to edit it.</span>
      </div>
      {isExplained ? (
        <p className={styles.howItWorks} id="how-this-works">
          {results.provider === 'mock' ? MOCK_EXPLANATION : PROVIDER_EXPLANATION} Yellow rows are
          values it was not sure about, or totals that do not add up. Edit any value; the server
          checks the final row again when you download.
        </p>
      ) : null}
      <FieldLedger kind={kind} results={results} dispatch={dispatch} />
    </div>
  );
};

export default ResultsOutput;
