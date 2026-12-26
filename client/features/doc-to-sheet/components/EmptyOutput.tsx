import type { ReactElement } from 'react';

import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';

import GhostLedger from './GhostLedger.tsx';
import styles from './OutputStates.module.css';

interface EmptyOutputProps {
  readonly kind: DocumentKind;
}

const hintOf = (kind: DocumentKind): string => {
  const { fields, label } = DOCUMENT_DEFINITIONS[kind];
  return `You'll get these ${fields.length} ${label.toLowerCase()} fields. Anything the AI isn't sure about, or that doesn't add up, is marked yellow for you to check.`;
};

const EmptyOutput = ({ kind }: EmptyOutputProps): ReactElement => (
  <div>
    <div className={styles.emptyMessage}>
      <p>
        <b>Nothing extracted yet.</b> Add a document and choose Extract fields.
      </p>
      <p className={styles.muted}>{hintOf(kind)}</p>
    </div>
    <GhostLedger kind={kind} variant="empty" />
  </div>
);

export default EmptyOutput;
