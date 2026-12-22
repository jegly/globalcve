import type { Metadata } from 'next';
import Link from 'next/link';
import { parseDays } from '@/lib/respond';
import Results from '../components/Results';

export const metadata: Metadata = { title: 'Latest vulnerabilities' };

const WINDOWS = [[1, '24 hours'], [3, '3 days'], [7, '7 days']] as const;

export default async function LatestPage({ searchParams }: { searchParams: Promise<{ days?: string; sort?: string }> }) {
  const params = await searchParams;
  const days = parseDays(params.days ?? null);
  const sort = params.sort === 'score' ? 'score' : 'newest';
  const url = `/api/latest-cves?days=${days}&sort=${sort}`;
  const tab = (active: boolean) => `rounded px-3 py-1.5 hover:no-underline ${active ? 'bg-line text-ink' : 'text-muted hover:text-ink'}`;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Latest vulnerabilities</h1>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <nav aria-label="Time range" className="flex">
            {WINDOWS.map(([value, label]) => (
              <Link key={value} prefetch={false} href={`/latest?days=${value}&sort=${sort}`} aria-current={value === days || undefined} className={tab(value === days)}>
                {label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Sort" className="flex">
            <Link prefetch={false} href={`/latest?days=${days}`} aria-current={sort === 'newest' || undefined} className={tab(sort === 'newest')}>Newest</Link>
            <Link prefetch={false} href={`/latest?days=${days}&sort=score`} aria-current={sort === 'score' || undefined} className={tab(sort === 'score')}>Highest score</Link>
          </nav>
        </div>
      </div>
      <Results key={url} url={url} />
    </>
  );
}
