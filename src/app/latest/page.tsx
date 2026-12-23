import type { Metadata } from 'next';
import Link from 'next/link';
import { getText } from '@/lib/preferences';
import { parseDays } from '@/lib/respond';
import Band from '../components/Band';
import Results from '../components/Results';

export const metadata: Metadata = { title: 'Latest vulnerabilities' };

const WINDOWS = [[1, 'date.1'], [3, 'date.3'], [7, 'date.7']] as const;

export default async function LatestPage({ searchParams }: { searchParams: Promise<{ days?: string; sort?: string }> }) {
  const params = await searchParams;
  const { t } = await getText();
  const days = parseDays(params.days ?? null);
  const sort = params.sort === 'score' ? 'score' : 'newest';
  const url = `/api/latest-cves?days=${days}&sort=${sort}`;
  const tab = (active: boolean) => `rounded-sm px-3 py-2 font-medium hover:no-underline ${active ? 'bg-coal text-white' : 'hover:bg-coal/10'}`;

  return (
    <>
      <Band title={t('latest.title')}>
        <div className="-ml-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <nav aria-label={t('date')} className="flex">
            {WINDOWS.map(([value, label]) => (
              <Link key={value} prefetch={false} href={`/latest?days=${value}&sort=${sort}`} aria-current={value === days || undefined} className={tab(value === days)}>
                {t(label)}
              </Link>
            ))}
          </nav>
          <nav aria-label={t('sort')} className="flex">
            <Link prefetch={false} href={`/latest?days=${days}`} aria-current={sort === 'newest' || undefined} className={tab(sort === 'newest')}>{t('sort.newest')}</Link>
            <Link prefetch={false} href={`/latest?days=${days}&sort=score`} aria-current={sort === 'score' || undefined} className={tab(sort === 'score')}>{t('sort.score')}</Link>
          </nav>
        </div>
      </Band>
      <div className="wrap mt-10">
        <Results key={url} url={url} />
      </div>
    </>
  );
}
