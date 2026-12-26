import type { ReactElement, ReactNode } from 'react';

import { joinClasses } from './joinClasses.ts';
import styles from './Panel.module.css';

interface PanelProps {
  readonly headingId: string;
  readonly badge: string;
  readonly title: string;
  readonly headerExtra?: ReactNode;
  readonly className?: string;
  readonly children: ReactNode;
  readonly bare?: boolean;
}

const Panel = ({
  headingId,
  badge,
  title,
  headerExtra = null,
  className,
  children,
  bare = false,
}: PanelProps): ReactElement => (
  <section className={joinClasses(styles.panel, className)} aria-labelledby={headingId}>
    <div className={styles.header}>
      <h2 id={headingId} className={styles.heading}>
        <span className={styles.badge}>{badge}</span> {title}
      </h2>
      {headerExtra}
    </div>
    {bare ? children : <div className={styles.body}>{children}</div>}
  </section>
);

export default Panel;
