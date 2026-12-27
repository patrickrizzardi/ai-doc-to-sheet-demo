import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';

import './globals.css';

export const metadata: Metadata = {
  title: 'Doc to Sheet: messy document in, clean spreadsheet row out',
  description:
    'Upload a text PDF or paste text, extract the fields with AI, check the yellow flags and export a CSV row.',
};

interface RootLayoutProps {
  readonly children: ReactNode;
}

const RootLayout = ({ children }: RootLayoutProps): ReactElement => (
  <html lang="en">
    <body>{children}</body>
  </html>
);

export default RootLayout;
