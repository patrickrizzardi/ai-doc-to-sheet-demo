import type { ReactElement } from 'react';

import { DOCUMENT_DEFINITIONS } from '@shared/validation/documentSchemas.ts';
import { buildCsvRow } from '@shared/validation/csvRow.ts';

import type { DocToSheetState } from '../docToSheetState.ts';
import Button from './Button.tsx';
import styles from './CsvStrip.module.css';
import Panel from './Panel.tsx';

interface CsvStripProps {
  readonly state: DocToSheetState;
  readonly csvMessage: string | null;
  readonly onDownload: () => void;
}

const FLAG_MARK = '⚠ ';

const CsvStrip = ({ state, csvMessage, onDownload }: CsvStripProps): ReactElement => {
  const { results, kind } = state;
  const hasRow = state.phase === 'results' && results !== null;
  const row = buildCsvRow(kind, results?.values ?? {}, hasRow ? results.reviews : []);
  const fieldCount = DOCUMENT_DEFINITIONS[kind].fields.length;
  const meta = hasRow ? (
    <span className={styles.meta}>
      {DOCUMENT_DEFINITIONS[kind].csvFileName} · 1 row · {row.header.length} columns
    </span>
  ) : null;
  return (
    <Panel headingId="csv-heading" badge="CSV" title="Your spreadsheet row" headerExtra={meta} bare>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.rowNumber}>#</th>
              {row.header.map((name) => (
                <th key={name}>{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hasRow ? (
              <tr>
                <td className={styles.rowNumber}>1</td>
                {row.cells.map((cell, cellIndex) => {
                  const name = row.header[cellIndex] ?? '';
                  const isFlagged = row.flaggedNames.includes(name);
                  return (
                    <td key={name} className={isFlagged ? styles.flagged : undefined}>
                      {isFlagged ? `${FLAG_MARK}${cell}` : cell}
                    </td>
                  );
                })}
              </tr>
            ) : (
              <tr>
                <td className={styles.rowNumber}>&nbsp;</td>
                <td colSpan={fieldCount + 1} className={styles.noRow}>
                  No row yet. Your extracted fields land here as one row.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className={styles.foot}>
        {hasRow ? (
          <span className={styles.note}>
            {row.flaggedNames.length === 0
              ? 'Every field looks right. The needs_review column is empty.'
              : `${row.flaggedNames.length} ${row.flaggedNames.length === 1 ? 'field still needs' : 'fields still need'} your check. They export as shown, listed in the needs_review column.`}
          </span>
        ) : (
          <span className={styles.note}>The download unlocks once fields are extracted.</span>
        )}
        {csvMessage === null ? null : (
          <span className={styles.problem} role="alert">
            {csvMessage}
          </span>
        )}
        {hasRow ? (
          <div className={styles.download}>
            <Button variant="primary" onClick={onDownload}>
              ↓ Download CSV
            </Button>
          </div>
        ) : null}
      </div>
    </Panel>
  );
};

export default CsvStrip;
