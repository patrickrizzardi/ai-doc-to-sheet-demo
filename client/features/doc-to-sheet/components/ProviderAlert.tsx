import type { ReactElement } from 'react';

import type { ProviderProblem } from '@shared/validation/actionResults.ts';
import { PROVIDER_DEFINITIONS } from '@shared/validation/providerCatalog.ts';

import Alert from './Alert.tsx';
import Button from './Button.tsx';

interface ProviderAlertProps {
  readonly problem: ProviderProblem;
  readonly onSwitchToMock: () => void;
  readonly onTryAgain: () => void;
}

const titleOf = (problem: ProviderProblem, providerName: string): string => {
  switch (problem.kind) {
    case 'timeout':
      return `${providerName} didn't answer in ${problem.seconds ?? 30} seconds`;
    case 'not_configured':
      return `${providerName} isn't set up on this server (no API key)`;
    case 'rejected':
      return `${providerName} refused the request`;
    case 'unreachable':
      return `${providerName} could not be reached`;
    case 'invalid_output':
      return `${providerName} sent an answer that could not be used`;
    default:
      return `${providerName} failed`;
  }
};

const ProviderAlert = ({
  problem,
  onSwitchToMock,
  onTryAgain,
}: ProviderAlertProps): ReactElement => {
  const providerName = PROVIDER_DEFINITIONS[problem.provider].name;
  const canRetry = problem.kind !== 'not_configured';
  return (
    <Alert
      title={titleOf(problem, providerName)}
      explanation="Nothing was extracted, and your document is still loaded. Try again, or switch to Mock, which runs here and needs no key."
      detail={problem.kind === 'timeout' ? null : problem.detail}
    >
      {problem.provider === 'mock' ? null : (
        <Button size="small" variant="primary" onClick={onSwitchToMock}>
          Switch to Mock
        </Button>
      )}
      {canRetry ? (
        <Button size="small" onClick={onTryAgain}>
          Try {providerName} again
        </Button>
      ) : null}
    </Alert>
  );
};

export default ProviderAlert;
