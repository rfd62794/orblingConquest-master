
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import './globals.css';
import { DebugProvider } from '../shared/contexts/DebugContext';
import { GameDataProvider } from '../shared/contexts/GameDataContext'; // Import GameDataProvider
import { ErrorBoundary } from '@/components/ui/error-boundary';

export const metadata: Metadata = {
  title: 'Orbling Conquest',
  description: 'An MVP Web App for the Orbling Conquest game.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700&family=Roboto:wght@400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <DebugProvider>
          <GameDataProvider>
            <ErrorBoundary>
              <AppShell>{children}</AppShell>
            </ErrorBoundary>
          </GameDataProvider>
        </DebugProvider>
      </body>
    </html>
  );
}
