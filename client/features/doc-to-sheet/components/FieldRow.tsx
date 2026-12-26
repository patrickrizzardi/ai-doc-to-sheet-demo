import type { KeyboardEvent, ReactElement } from 'react';

import type { FieldDefinition } from '@shared/validation/documentSchemas.ts';
import type { AiField } from '@shared/validation/extractionSchemas.ts';
import { formatCentsForDisplay, parseAmountToCents } from '@shared/validation/fieldValidators.ts';
import type { FieldReview } from '@shared/validation/reviewFields.ts';

import type { FieldAction } from '../docToSheetState.ts';
import { joinClasses } from './joinClasses.ts';
import LinkButton from './LinkButton.tsx';
import styles from './Ledger.module.css';

interface FieldRowProps {
  readonly definition: FieldDefinition;
  readonly review: FieldReview;
  readonly aiField: AiField | undefined;
  readonly value: string;
  readonly error: string | undefined;
  readonly isEdited: boolean;
  readonly dispatch: (action: FieldAction) => void;
}

const suggestionLabelOf = (suggestedValue: string): string => {
  const cents = parseAmountToCents(suggestedValue);
  return cents === null ? suggestedValue : formatCentsForDisplay(cents);
};

const ariaLabelOf = ({ definition, review, isEdited, error }: FieldRowProps): string => {
  if (error !== undefined) {
    return `${definition.label}, has an error`;
  }
  if (review.status === 'flag') {
    return `${definition.label}, needs your check`;
  }
  return isEdited ? `${definition.label}, edited by you` : definition.label;
};

const tickOf = (
  review: FieldReview,
  error: string | undefined,
): { readonly text: string; readonly className: string } => {
  if (error !== undefined) {
    return { text: '✕ Fix this', className: styles.dangerText ?? '' };
  }
  if (review.status === 'flag') {
    return { text: '⚠ Check this', className: styles.warnText ?? '' };
  }
  return {
    text: review.status === 'edited' ? '✓ You edited' : '✓ Looks right',
    className: styles.okText ?? '',
  };
};

const FieldRow = (props: FieldRowProps): ReactElement => {
  const { definition, review, aiField, value, error, isEdited, dispatch } = props;
  const tick = tickOf(review, error);
  const quote = aiField?.quote ?? null;
  const errorId = `error-${definition.name}`;
  const commitOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
  };
  return (
    <tr
      className={joinClasses(
        review.status === 'flag' && styles.flag,
        isEdited && styles.edited,
        error !== undefined && styles.invalid,
      )}
    >
      <td className={styles.fieldName}>{definition.label}</td>
      <td className={styles.valueCell}>
        <textarea
          className={styles.value}
          rows={1}
          value={value}
          aria-label={ariaLabelOf(props)}
          aria-invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : errorId}
          onChange={(event) => {
            dispatch({ type: 'fieldTyped', name: definition.name, value: event.target.value });
          }}
          onBlur={() => {
            dispatch({ type: 'fieldCommitted', name: definition.name });
          }}
          onKeyDown={commitOnEnter}
        />
        {error === undefined ? null : (
          <div className={styles.fieldError} id={errorId}>
            ✕ {error}
          </div>
        )}
        {error === undefined && review.status === 'flag' && review.reason !== null ? (
          <div className={styles.reason}>
            <span>⚠ {review.reason}</span>
            {review.suggestedValue === null ? null : (
              <LinkButton
                onClick={() => {
                  dispatch({
                    type: 'suggestionUsed',
                    name: definition.name,
                    value: review.suggestedValue ?? '',
                  });
                }}
              >
                Use {suggestionLabelOf(review.suggestedValue)}
              </LinkButton>
            )}
          </div>
        ) : null}
        {isEdited ? (
          <div className={styles.editedNote}>
            Edited by you ·{' '}
            <LinkButton
              onClick={() => {
                dispatch({ type: 'fieldReverted', name: definition.name });
              }}
            >
              Revert to AI value
            </LinkButton>
          </div>
        ) : null}
      </td>
      <td className={styles.source}>{quote === null ? '' : `"${quote}"`}</td>
      <td className={joinClasses(styles.tick, tick.className)}>{tick.text}</td>
    </tr>
  );
};

export default FieldRow;
