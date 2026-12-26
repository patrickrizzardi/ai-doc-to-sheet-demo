import type { ReactElement } from 'react';

import { getCostExamples } from './actions.ts';
import DocToSheetApp from './DocToSheetApp.tsx';

const DocToSheetView = async (): Promise<ReactElement> => (
  <DocToSheetApp costExamples={await getCostExamples()} />
);

export default DocToSheetView;
