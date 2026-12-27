import type { ChangeEvent, ReactElement } from 'react';

import {
  PROVIDER_DEFINITIONS,
  PROVIDER_IDS,
  isProviderId,
} from '@shared/validation/providerCatalog.ts';
import type { ProviderId } from '@shared/validation/providerCatalog.ts';

import ThemeButton from './ThemeButton.tsx';
import styles from './TopBar.module.css';

interface TopBarProps {
  readonly provider: ProviderId;
  readonly disabled: boolean;
  readonly onProviderChange: (provider: ProviderId) => void;
}

const TopBar = ({ provider, disabled, onProviderChange }: TopBarProps): ReactElement => {
  const handleChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    if (isProviderId(event.target.value)) {
      onProviderChange(event.target.value);
    }
  };
  return (
    <header className={styles.top}>
      <div className={styles.brand}>
        Doc&nbsp;→&nbsp;Sheet <span className={styles.tag}>Demo</span>
      </div>
      <div className={styles.grow} />
      <label className={styles.providerField}>
        <span className={styles.label}>AI provider</span>
        <select
          className={styles.select}
          aria-label="AI provider"
          value={provider}
          disabled={disabled}
          onChange={handleChange}
        >
          {PROVIDER_IDS.map((providerId) => (
            <option key={providerId} value={providerId}>
              {PROVIDER_DEFINITIONS[providerId].optionLabel}
            </option>
          ))}
        </select>
      </label>
      <ThemeButton />
    </header>
  );
};

export default TopBar;
