import { useState } from 'react';
import type { ReactElement } from 'react';

import styles from './TopBar.module.css';

type ThemeChoice = 'system' | 'dark' | 'light';

const NEXT_THEME: Record<ThemeChoice, ThemeChoice> = {
  system: 'dark',
  dark: 'light',
  light: 'system',
};

const applyTheme = (theme: ThemeChoice): void => {
  if (theme === 'system') {
    delete document.documentElement.dataset.theme;
    return;
  }
  document.documentElement.dataset.theme = theme;
};

const ThemeButton = (): ReactElement => {
  const [theme, setTheme] = useState<ThemeChoice>('system');
  const switchTheme = (): void => {
    const nextTheme = NEXT_THEME[theme];
    applyTheme(nextTheme);
    setTheme(nextTheme);
  };
  return (
    <button
      type="button"
      className={styles.themeButton}
      onClick={switchTheme}
      aria-label={`Theme: ${theme === 'system' ? 'follows system' : theme}. Switch theme`}
      title={`Theme: ${theme} (click to switch)`}
    >
      Theme
    </button>
  );
};

export default ThemeButton;
