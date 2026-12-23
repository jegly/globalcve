import Link from 'next/link';
import { Suspense } from 'react';
import { getKev } from '@/lib/kev';
import { mostWarned } from '@/lib/search';
import Regions from './components/Regions';
import SearchView from './components/SearchView';
import { Flag, formatDate, Score } from './components/Tags';

export const maxDuration = 60;

async function MostWarned() {
  const items = (await mostWarned(10).catch(() => [])).filter((item) => item.regions.length > 0);
  if (!items.length) return <p className="text-muted">No bulletins could be loaded just now.</p>;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <li key={item.id} className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-3.5 lg:grid-cols-[3rem_minmax(0,1fr)_auto]">
          <Score severity={item.severity} score={item.score} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-4">
              <Link href={`/cve/${item.id}`} prefetch={false} className="font-bold tabular-nums">{item.id}</Link>
              {item.exploited && <Flag title="In CISA's Known Exploited Vulnerabilities catalog">Exploited</Flag>}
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
  const kev = await getKev().catch(() => null);
  if (!kev) return null;
  const newest = [...kev.values()].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)).slice(0, 9);
  return (
    <section>
      <h2 className="heading">Newly exploited</h2>
      <p className="mb-5 mt-1 text-muted">The latest additions to CISA&apos;s catalog of vulnerabilities used in real attacks.</p>
      <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
        {newest.map((k) => (
          <li key={k.cveID} className="border-t border-line py-3.5">
            <Link href={`/cve/${k.cveID}`} prefetch={false} className="font-bold tabular-nums">{k.cveID}</Link>
            <p className="mt-0.5 text-[15px] leading-snug">{k.vulnerabilityName}</p>
            <p className="mt-1 text-[13px] text-muted">{formatDate(k.dateAdded)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const searching = !!(await searchParams).q;
  return (
    <>
      <h1 className="sr-only">Search vulnerabilities</h1>
      <Suspense>
        <SearchView />
      </Suspense>
      {!searching && (
        <div className="wrap mt-12 space-y-16">
          <section>
            <h2 className="heading">Most warned about</h2>
            <p className="mb-5 mt-1 max-w-[70ch] text-muted">
              From bulletins in the last two weeks. A filled code means that country&apos;s agency has warned about the CVE.
            </p>
            <Suspense fallback={<p role="status" className="min-h-[40rem] text-muted">Reading the latest bulletins.</p>}>
              <MostWarned />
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
