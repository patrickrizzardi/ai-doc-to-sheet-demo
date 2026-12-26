import type { ComponentPropsWithoutRef, ReactElement } from 'react';

import { joinClasses } from './joinClasses.ts';
import styles from './LinkButton.module.css';

type LinkButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'type'>;

const LinkButton = ({ className, ...buttonProps }: LinkButtonProps): ReactElement => (
  <button {...buttonProps} type="button" className={joinClasses(styles.linkButton, className)} />
);

export default LinkButton;
