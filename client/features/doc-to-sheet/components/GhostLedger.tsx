import type { ReactElement } from 'react';

import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';

import styles from './Ledger.module.css';
import outputStyles from './OutputStates.module.css';

const SINGLE_ROW_COUNT = 5;
const GROUP_SEPARATOR = ' · ';

interface GhostLedgerProps {
  readonly kind: DocumentKind;
  readonly variant: 'empty' | 'loading';
}

const rowLabelsOf = (kind: DocumentKind, variant: 'empty' | 'loading'): Array<string> => {
  const labels = DOCUMENT_DEFINITIONS[kind].fields.map((field) => field.label);
  const single = labels.slice(0, SINGLE_ROW_COUNT);
  const rest = labels.slice(SINGLE_ROW_COUNT);
  if (variant === 'loading') {
    return rest.length === 0 ? single : [...single, rest.at(-1) ?? ''];
  }
  return rest.length === 0 ? single : [...single, rest.join(GROUP_SEPARATOR)];
};

const GhostLedger = ({ kind, variant }: GhostLedgerProps): ReactElement => (
  <table className={`${styles.ledger} ${outputStyles.ghostTable}`}>
    <tbody>
      {rowLabelsOf(kind, variant).map((label) => (
        <tr key={label} className={variant === 'empty' ? styles.ghostRow : undefined}>
          <td className={styles.fieldName}>{label}</td>
          <td>{variant === 'empty' ? '—' : <div className={styles.skeleton} />}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

export default GhostLedger;
