import type { ReactElement } from 'react';

import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';

import type { ExtractionResults, FieldAction } from '../docToSheetState.ts';
import FieldRow from './FieldRow.tsx';
import styles from './Ledger.module.css';

interface FieldLedgerProps {
  readonly kind: DocumentKind;
  readonly results: ExtractionResults;
  readonly dispatch: (action: FieldAction) => void;
}

const FieldLedger = ({ kind, results, dispatch }: FieldLedgerProps): ReactElement => (
  <table className={styles.ledger}>
    <thead>
      <tr>
        <th scope="col">Field</th>
        <th scope="col">Value</th>
        <th scope="col" className={styles.source}>
          Read from
        </th>
        <th scope="col">Check</th>
      </tr>
    </thead>
    <tbody>
      {DOCUMENT_DEFINITIONS[kind].fields.map((definition) => {
        const review = results.reviews.find((candidate) => candidate.name === definition.name);
        return review === undefined ? null : (
          <FieldRow
            key={definition.name}
            definition={definition}
            review={review}
            aiField={results.aiFields.find((field) => field.name === definition.name)}
            value={results.values[definition.name] ?? ''}
            error={results.fieldErrors[definition.name]}
            isEdited={results.editedNames.includes(definition.name)}
            dispatch={dispatch}
          />
        );
      })}
    </tbody>
  </table>
);

export default FieldLedger;
