import type { ReactElement, ReactNode } from 'react';

import styles from './Alert.module.css';

interface AlertProps {
  readonly title: string;
  readonly explanation: string;
  readonly detail?: string | null;
  readonly children: ReactNode;
}

const Alert = ({ title, explanation, detail = null, children }: AlertProps): ReactElement => (
  <div className={styles.alert} role="alert">
    <span className={styles.icon} aria-hidden="true">
      !
    </span>
    <div>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.body}>{explanation}</p>
      {detail === null ? null : <p className={styles.detail}>{detail}</p>}
      <div className={styles.actions}>{children}</div>
    </div>
  </div>
);

export default Alert;
