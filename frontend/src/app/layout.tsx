import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/styles/globals.css';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { themeInitScript } from '@/lib/theme-script';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'TOUCHLINE', template: '%s | TOUCHLINE' },
  description: 'Fixtures, results, standings, teams and players for departmental football competitions.',
  applicationName: 'TOUCHLINE',
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48', type: 'image/x-icon' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};
export const viewport: Viewport = { themeColor: '#163B28', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <Providers>
          <a className="skip-link" href="#content">Skip to content</a>
          <DemoBanner />
          <SiteHeader />
          <main id="content" className="page">{children}</main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
