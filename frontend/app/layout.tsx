import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'M-Above Flight Search',
  description: 'Multi-origin flight search platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

