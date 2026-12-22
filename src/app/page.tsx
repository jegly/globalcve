import Link from 'next/link';
import { Suspense } from 'react';
import { getKev } from '@/lib/kev';
import { SOURCES } from '@/lib/sources/meta';
import SearchView from './components/SearchView';
import { formatDate } from './components/Tags';

async function RecentlyExploited() {
  const kev = await getKev().catch(() => null);
  if (!kev) return null;
  const newest = [...kev.values()].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)).slice(0, 8);
  return (
    <section className="mt-14">
      <h2 className="font-semibold">Recently exploited</h2>
      <p className="mb-3 mt-0.5 text-sm text-muted">Newest additions to CISA&apos;s catalog of vulnerabilities used in real attacks</p>
      <ul className="divide-y divide-line border-y border-line text-sm">
        {newest.map((k) => (
          <li key={k.cveID} className="grid gap-x-6 gap-y-0.5 py-2.5 sm:grid-cols-[10rem_1fr_auto]">
            <Link href={`/cve/${k.cveID}`} prefetch={false} className="font-mono font-semibold">{k.cveID}</Link>
            <span className="text-ink/85">{k.vulnerabilityName}</span>
            <span className="text-muted">{formatDate(k.dateAdded)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const searching = !!(await searchParams).q;
  const regions = new Set(SOURCES.filter((s) => s.kind === 'cert' && s.region !== 'EU').map((s) => s.region));

  return (
    <>
      {!searching && (
        <div className="mb-8 max-w-2xl space-y-3 pt-6 sm:pt-10">
          <h1 className="text-3xl font-semibold tracking-tight">Search vulnerabilities worldwide</h1>
          <p className="leading-relaxed text-muted">
            One search across the US and EU databases, vendor advisories and bulletins from {regions.size} national and regional
            CERTs. <Link href="/sources" className="text-ink underline underline-offset-3">See the sources</Link>.
          </p>
        </div>
      )}
      <Suspense>
        <SearchView />
      </Suspense>
      {!searching && (
        <Suspense>
          <RecentlyExploited />
        </Suspense>
      )}
    </>
  );
}
