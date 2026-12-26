import type { ReactElement } from 'react';

import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';

import GhostLedger from './GhostLedger.tsx';
import styles from './OutputStates.module.css';

interface EmptyOutputProps {
  readonly kind: DocumentKind;
}

const EmptyOutput = ({ kind }: EmptyOutputProps): ReactElement => {
  const { fields, label } = DOCUMENT_DEFINITIONS[kind];
  return (
    <div>
      <div className={styles.emptyMessage}>
        <p>
          <b>Nothing extracted yet.</b> Add a document and choose Extract fields.
        </p>
        <p className={styles.muted}>
          You&apos;ll get these {fields.length} {label.toLowerCase()} fields. Anything the AI
          isn&apos;t sure about, or that doesn&apos;t add up, is marked yellow for you to check.
        </p>
      </div>
      <GhostLedger kind={kind} variant="empty" />
    </div>
  );
};

export default EmptyOutput;
