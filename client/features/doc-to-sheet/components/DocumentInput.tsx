import { useState } from 'react';
import type { DragEvent, KeyboardEvent, ReactElement } from 'react';

import type { InputMode } from '../docToSheetState.ts';
import Button from './Button.tsx';
import styles from './DocumentInput.module.css';
import { joinClasses } from './joinClasses.ts';
import LinkButton from './LinkButton.tsx';

interface DocumentInputProps {
  readonly inputMode: InputMode;
  readonly pastedText: string;
  readonly chosenFile: File | null;
  readonly inputHint: string | null;
  readonly disabled: boolean;
  readonly showBody: boolean;
  readonly showDropZone: boolean;
  readonly onInputModeChange: (inputMode: InputMode) => void;
  readonly onTextChange: (text: string) => void;
  readonly onFileChange: (file: File | null) => void;
  readonly onUseSample: () => void;
  readonly onChooseFile: () => void;
}

const TAB_LABELS: Record<InputMode, string> = { upload: 'Upload PDF', paste: 'Paste text' };
const TAB_ORDER: ReadonlyArray<InputMode> = ['upload', 'paste'];

const kilobytesOf = (file: File): string => `${Math.max(1, Math.round(file.size / 1024))} KB`;

const DocumentInput = ({
  inputMode,
  pastedText,
  chosenFile,
  inputHint,
  disabled,
  showBody,
  showDropZone,
  onInputModeChange,
  onTextChange,
  onFileChange,
  onUseSample,
  onChooseFile,
}: DocumentInputProps): ReactElement => {
  const [isDragging, setIsDragging] = useState(false);

  const moveTab = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();
    const other = TAB_ORDER.find((mode) => mode !== inputMode);
    if (other !== undefined) {
      onInputModeChange(other);
    }
  };

  const dropFile = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setIsDragging(false);
    onFileChange(event.dataTransfer.files[0] ?? null);
  };

  return (
    <>
      <div className={styles.tabs} role="tablist" aria-label="How to add the document">
        {TAB_ORDER.map((mode) => (
          <button
            key={mode}
            type="button"
            role="tab"
            id={`tab-${mode}`}
            aria-selected={mode === inputMode}
            aria-controls="document-input-panel"
            tabIndex={mode === inputMode ? 0 : -1}
            className={styles.tab}
            disabled={disabled}
            onKeyDown={moveTab}
            onClick={() => {
              onInputModeChange(mode);
            }}
          >
            {TAB_LABELS[mode]}
          </button>
        ))}
      </div>
      <div
        id="document-input-panel"
        role="tabpanel"
        aria-labelledby={`tab-${inputMode}`}
        hidden={!showBody || (inputMode === 'upload' && !showDropZone)}
      >
        {inputMode === 'upload' && showDropZone ? (
          <>
            <div
              className={joinClasses(styles.drop, isDragging && styles.dropActive)}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => {
                setIsDragging(false);
              }}
              onDrop={dropFile}
            >
              {chosenFile === null ? (
                <>
                  <div className={styles.dropTitle}>Drop a PDF here</div>
                  <div className={joinClasses(styles.muted, styles.small)}>or</div>
                </>
              ) : (
                <>
                  <div className={styles.dropTitle}>{chosenFile.name}</div>
                  <div className={joinClasses(styles.muted, styles.small)}>
                    {kilobytesOf(chosenFile)} · ready to extract
                  </div>
                </>
              )}
              <Button size="small" disabled={disabled} onClick={onChooseFile}>
                {chosenFile === null ? 'Choose a file' : 'Choose another file'}
              </Button>
              <div className={joinClasses(styles.muted, styles.extraSmall)}>
                PDF with selectable text, up to 10 MB
              </div>
            </div>
            {inputHint === null ? null : (
              <p className={styles.hint} role="alert">
                {inputHint}
              </p>
            )}
            <p className={styles.sample}>
              No invoice to hand?{' '}
              <LinkButton disabled={disabled} onClick={onUseSample}>
                Use a sample invoice
              </LinkButton>
            </p>
          </>
        ) : null}
        {inputMode === 'paste' ? (
          <>
            <label className={styles.pasteLabel} htmlFor="pasted-text">
              Paste the text of the document
            </label>
            <textarea
              id="pasted-text"
              className={styles.paste}
              value={pastedText}
              disabled={disabled}
              placeholder="Invoice, receipt or lead email text"
              onChange={(event) => {
                onTextChange(event.target.value);
              }}
            />
            {inputHint === null ? null : (
              <p className={styles.hint} role="alert">
                {inputHint}
              </p>
            )}
            <p className={styles.sample}>
              No text to hand?{' '}
              <LinkButton disabled={disabled} onClick={onUseSample}>
                Use a sample invoice
              </LinkButton>
            </p>
          </>
        ) : null}
      </div>
    </>
  );
};

export default DocumentInput;
