import Link from 'next/link';
import { Suspense } from 'react';
import { formatDate } from '@/lib/format';
import { getKev } from '@/lib/kev';
import { getText } from '@/lib/preferences';
import { mostWarned } from '@/lib/search';
import Regions from './components/Regions';
import SearchView from './components/SearchView';
import { Flags, Score } from './components/Tags';

export const maxDuration = 60;

async function Trending() {
  const { t } = await getText();
  const items = (await mostWarned(10).catch(() => [])).filter((item) => item.regions.length > 0);
  if (!items.length) return <p className="text-muted">{t('none')}</p>;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <li key={item.id} className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-3.5 lg:grid-cols-[3rem_minmax(0,1fr)_auto]">
          <Score severity={item.severity} score={item.score} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-4">
              <Link href={`/cve/${item.id}`} prefetch={false} className="font-bold tabular-nums">{item.id}</Link>
              <Flags kev={item.exploited} />
            </div>
            <p className="line-clamp-2 text-[15px] leading-snug text-muted sm:line-clamp-1">{item.title}</p>
          </div>
          <div className="col-span-2 lg:col-span-1"><Regions codes={item.regions} /></div>
        </li>
      ))}
    </ul>
  );
}

async function RecentlyExploited() {
  const { language, t } = await getText();
  const kev = await getKev().catch(() => null);
  if (!kev) return null;
  const newest = [...kev.values()].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)).slice(0, 9);
  return (
    <section>
      <h2 className="heading mb-5">{t('newlyExploited')}</h2>
      <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
        {newest.map((k) => (
          <li key={k.cveID} className="border-t border-line py-3.5">
            <Link href={`/cve/${k.cveID}`} prefetch={false} className="font-bold tabular-nums">{k.cveID}</Link>
            <p className="mt-0.5 text-[15px] leading-snug">{k.vulnerabilityName}</p>
            <p className="mt-1 text-[13px] text-muted">{formatDate(k.dateAdded, language)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Params = Promise<Record<string, string | undefined>>;

export default async function Home({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const { t } = await getText();
  const searching = ['q', 'severity', 'source', 'within', 'isKev', 'hasExploit'].some((name) => params[name]);
  return (
    <>
      <h1 className="sr-only">{t('vulnerabilities')}</h1>
      <Suspense>
        <SearchView />
      </Suspense>
      {!searching && (
        <div className="wrap mt-12 space-y-16">
          <section>
            <h2 className="heading mb-5">{t('trending')}</h2>
            <Suspense fallback={<p role="status" className="min-h-[40rem] text-muted">{t('loading')}</p>}>
              <Trending />
            </Suspense>
          </section>
          <Suspense>
            <RecentlyExploited />
          </Suspense>
        </div>
      )}
    </>
  );
}
