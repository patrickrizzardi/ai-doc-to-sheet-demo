import type { ReactElement } from 'react';

import { DOCUMENT_DEFINITIONS, DOCUMENT_KINDS } from '@shared/validation/documentSchemas.ts';
import type { DocumentKind } from '@shared/validation/documentSchemas.ts';

import styles from './SchemaPicker.module.css';

interface SchemaPickerProps {
  readonly kind: DocumentKind;
  readonly disabled: boolean;
  readonly onKindChange: (kind: DocumentKind) => void;
}

const SchemaPicker = ({ kind, disabled, onKindChange }: SchemaPickerProps): ReactElement => (
  <fieldset className={styles.fieldset}>
    <legend className={styles.label}>What kind of document is it?</legend>
    <div className={styles.segmented}>
      {DOCUMENT_KINDS.map((documentKind) => (
        <button
          key={documentKind}
          type="button"
          className={styles.option}
          aria-pressed={documentKind === kind}
          disabled={disabled}
          onClick={() => {
            onKindChange(documentKind);
          }}
        >
          {DOCUMENT_DEFINITIONS[documentKind].label}
        </button>
      ))}
    </div>
  </fieldset>
);

export default SchemaPicker;
