import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Analytics } from '@vercel/analytics/react';
import './globals.css';

const title = 'GlobalCVE: search vulnerabilities across national databases';
const description =
  'Search NVD, the EU vulnerability database, CISA KEV, vendor advisories and national CERT bulletins in one place.';

export const metadata: Metadata = {
  metadataBase: new URL('https://globalcve.xyz'),
  title: { default: title, template: '%s | GlobalCVE' },
  description,
  icons: { icon: '/globalcve-favicon.ico' },
  openGraph: { title, description, siteName: 'GlobalCVE', images: ['/globalcve-logo.png'], locale: 'en_US', type: 'website' },
  twitter: { card: 'summary', title, description, images: ['/globalcve-logo.png'] },
};

const NAV = [
  ['/', 'Search'],
  ['/latest', 'Latest'],
  ['/dashboard', 'Dashboard'],
  ['/sources', 'Sources'],
  ['/docs', 'API'],
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3">
            <Link href="/" className="flex items-center gap-2.5 font-semibold hover:no-underline">
              <Image src="/icon_64.png" alt="" width={28} height={28} />
              GlobalCVE
            </Link>
            <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              {NAV.map(([href, label]) => (
                <Link key={href} href={href} prefetch={false} className="hover:text-ink">
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-8 gap-y-2 px-4 py-5 text-sm text-muted">
            <p>
              Made by <a href="https://jegly.xyz" className="text-ink">JEGLY</a>. Check the original advisory before acting on anything here.
            </p>
            <p className="flex gap-5">
              <a href="https://github.com/jegly/globalcve">GitHub</a>
              <a href="https://www.buymeacoffee.com/jegly">Buy me a coffee</a>
            </p>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
