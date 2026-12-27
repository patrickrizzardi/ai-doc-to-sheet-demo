import { Fragment } from 'react';
import type { ReactElement } from 'react';

import type { LoadedDocument } from '@shared/validation/actionResults.ts';

import styles from './SourceDocument.module.css';
import { markedPartsOf, sourceBlocksOf } from './sourceDocumentLayout.ts';
import type { SourceBlock } from './sourceDocumentLayout.ts';

const TOTAL_ROW_LABEL = /^total\b/i;

interface SourceDocumentProps {
  readonly document: LoadedDocument;
  readonly highlights: ReadonlyArray<string>;
}

interface MarkedTextProps {
  readonly text: string;
  readonly highlights: ReadonlyArray<string>;
}

const MarkedText = ({ text, highlights }: MarkedTextProps): ReactElement => (
  <>
    {markedPartsOf(text, highlights).map((part, partIndex) =>
      part.isMarked ? (
        <mark key={`${partIndex}-${part.text}`} className={styles.marked}>
          {part.text}
        </mark>
      ) : (
        <span key={`${partIndex}-${part.text}`}>{part.text}</span>
      ),
    )}
  </>
);

interface BlockViewProps {
  readonly block: SourceBlock;
  readonly highlights: ReadonlyArray<string>;
}

const BlockView = ({ block, highlights }: BlockViewProps): ReactElement => {
  switch (block.kind) {
    case 'title':
      return (
        <h3 className={styles.title}>
          <MarkedText text={block.text} highlights={highlights} />
        </h3>
      );
    case 'address':
      return (
        <div className={styles.address}>
          <MarkedText text={block.text} highlights={highlights} />
        </div>
      );
    case 'meta':
      return (
        <div className={styles.meta}>
          {block.rows.map((row) => (
            <Fragment key={`${row.label}${row.value}`}>
              <span>{row.label}</span>
              <span>
                <MarkedText text={row.value} highlights={highlights} />
              </span>
            </Fragment>
          ))}
        </div>
      );
    case 'table':
      return (
        <table className={styles.table}>
          <tbody>
            {block.rows.map((row) => (
              <tr
                key={`${row.description}${row.amount}`}
                className={TOTAL_ROW_LABEL.test(row.description) ? styles.totalRow : undefined}
              >
                <td>
                  <MarkedText text={row.description} highlights={highlights} />
                </td>
                <td>
                  <MarkedText text={row.amount} highlights={highlights} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    case 'paragraph':
    default:
      return (
        <p className={styles.paragraph}>
          <MarkedText text={block.text} highlights={highlights} />
        </p>
      );
  }
};

const SourceDocument = ({ document, highlights }: SourceDocumentProps): ReactElement => (
  <div className={styles.doc}>
    <span className={styles.pageLabel}>
      {document.source === 'pdf' ? `p. 1 / ${document.pageCount}` : 'pasted text'}
    </span>
    {sourceBlocksOf(document.text).map((block, blockIndex) => (
      <BlockView key={`${blockIndex}-${block.kind}`} block={block} highlights={highlights} />
    ))}
    {document.decorations === null ? null : (
      <>
        <span className={styles.scrawl}>{document.decorations.handwriting}</span>
        <span className={styles.stamp}>{document.decorations.stamp}</span>
      </>
    )}
  </div>
);

export default SourceDocument;
