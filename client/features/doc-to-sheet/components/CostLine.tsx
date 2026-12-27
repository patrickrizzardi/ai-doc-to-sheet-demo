import { Fragment } from 'react';
import type { ReactElement } from 'react';

import type { CostExamples } from '@shared/validation/actionResults.ts';
import type { ProviderId } from '@shared/validation/providerCatalog.ts';

import styles from './CostLine.module.css';

interface CostLineProps {
  readonly costExamples: CostExamples;
  readonly provider: ProviderId;
}

const CostLine = ({ costExamples, provider }: CostLineProps): ReactElement => (
  <div className={styles.cost} title={`Prices as of ${costExamples.asOf}`}>
    <span>Example cost per document:</span>
    {costExamples.examples.map((example, exampleIndex) => (
      <Fragment key={example.provider}>
        {exampleIndex === 0 ? null : <span>·</span>}
        {example.provider === provider ? (
          <strong className={styles.selected}>
            {example.display} with {example.name}
          </strong>
        ) : (
          <span>
            {example.name} {example.display}
          </span>
        )}
      </Fragment>
    ))}
  </div>
);

export default CostLine;
