import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import { getText, getTheme } from '@/lib/preferences';
import { LanguageProvider } from './components/Language';
import Nav from './components/Nav';
import Preferences from './components/Preferences';
import './globals.css';

const title = 'GlobalCVE: search vulnerabilities across national databases';
const description =
  'Search NVD, the EU vulnerability database, CISA KEV, vendor advisories and national CERT bulletins in one place.';

export const metadata: Metadata = {
  metadataBase: new URL('https://globalcve.vercel.app'),
  title: { default: title, template: '%s | GlobalCVE' },
  description,
  icons: { icon: '/globalcve-favicon.ico' },
  openGraph: { title, description, siteName: 'GlobalCVE', images: ['/globalcve-logo.png'], locale: 'en_US', type: 'website' },
  twitter: { card: 'summary', title, description, images: ['/globalcve-logo.png'] },
};

const archivo = Archivo({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--font-archivo' });

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ language, t }, theme] = await Promise.all([getText(), getTheme()]);
  return (
    <html lang={language} data-theme={theme} className={archivo.variable}>
      <body className="flex min-h-screen flex-col antialiased">
        <LanguageProvider language={language}>
          <header className="band -mb-px">
            <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
              <Nav />
              <Preferences theme={theme} />
            </div>
          </header>
          <main className="flex-1 pb-20">{children}</main>
        </LanguageProvider>
        <footer className="border-t border-line">
          <div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-2 py-6 text-sm text-muted">
            <p>
              {t('madeBy')} <a href="https://jegly.xyz" className="text-ink">JEGLY</a>
            </p>
            <p className="flex gap-5">
              <a href="https://github.com/jegly/globalcve">GitHub</a>
              <a href="https://www.buymeacoffee.com/jegly">{t('coffee')}</a>
            </p>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
