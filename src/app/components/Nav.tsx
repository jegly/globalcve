'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  ['/', 'Search'],
  ['/latest', 'Latest'],
  ['/dashboard', 'Dashboard'],
  ['/sources', 'Sources'],
  ['/docs', 'API'],
];

export default function Nav() {
  const path = usePathname();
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
          {label}
        </Link>
      ))}
    </nav>
  );
}
