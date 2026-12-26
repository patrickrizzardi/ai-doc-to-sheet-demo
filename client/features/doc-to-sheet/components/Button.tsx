import type { ComponentPropsWithoutRef, ReactElement } from 'react';

import styles from './Button.module.css';
import { joinClasses } from './joinClasses.ts';

interface ButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'type'> {
  readonly variant?: 'default' | 'primary' | 'ghost';
  readonly size?: 'normal' | 'small';
  readonly wide?: boolean;
}

const Button = ({
  variant = 'default',
  size = 'normal',
  wide = false,
  className,
  ...buttonProps
}: ButtonProps): ReactElement => (
  <button
    {...buttonProps}
    type="button"
    className={joinClasses(
      styles.button,
      variant !== 'default' && styles[variant],
      size === 'small' && styles.small,
      wide && styles.wide,
      className,
    )}
  />
);

export default Button;
