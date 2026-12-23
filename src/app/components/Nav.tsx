'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Text } from '@/lib/i18n';
import { useText } from './Language';

const NAV: [string, Text | null][] = [
  ['/', 'nav.search'],
  ['/latest', 'nav.latest'],
  ['/dashboard', 'nav.dashboard'],
  ['/sources', 'nav.sources'],
  ['/docs', null],
];

export default function Nav() {
  const path = usePathname();
  const { t } = useText();
  return (
    <nav aria-label="Main" className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
      {NAV.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          aria-current={path === href ? 'page' : undefined}
          className="border-b-2 border-transparent py-0.5 hover:border-coal hover:no-underline aria-[current]:border-coal"
        >
          {label ? t(label) : 'API'}
        </Link>
      ))}
    </nav>
  );
}
