import type { Metadata } from 'next';
import { SOURCES, type SourceMeta } from '@/lib/sources/meta';

export const metadata: Metadata = { title: 'Sources' };

const GROUPS: [SourceMeta['kind'], string, string][] = [
  ['database', 'Vulnerability databases', 'Searched live for every query.'],
  ['cert', 'National and regional CERTs', 'Recent bulletins, matched to CVEs by ID. Titles stay in their original language.'],
  ['vendor', 'Vendors and ecosystems', 'Searched live, except Cisco, which is a feed of recent advisories.'],
  ['enrichment', 'Exploitation data', 'Added to every CVE that has it.'],
];

export default function SourcesPage() {
  return (
    <div className="max-w-3xl space-y-10">
      <h1 className="text-2xl font-semibold tracking-tight">Sources</h1>
      {GROUPS.map(([kind, title, note]) => (
        <section key={kind}>
          <h2 className="font-semibold">{title}</h2>
          <p className="mb-3 mt-0.5 text-sm text-muted">{note}</p>
          <ul className="divide-y divide-line border-y border-line text-sm">
            {SOURCES.filter((s) => s.kind === kind).map((s) => (
              <li key={s.id} className="grid grid-cols-[2.5rem_1fr] gap-x-2 py-2.5 sm:grid-cols-[2.5rem_9rem_1fr]">
                <span className="text-muted">{s.region}</span>
                <a href={s.home} target="_blank" rel="noopener noreferrer" className="font-medium">{s.name}</a>
                <span className="col-start-2 text-muted sm:col-start-auto">{s.about}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-base font-semibold">Not included</h2>
        <p className="text-muted">
          China (CNNVD, CNVD), Russia (BDU) and South Korea (KNVD) run national databases too, but none currently offers a feed
          this site can read reliably. Spain&apos;s INCIBE does, but its server is too slow to query. Suggestions are welcome on{' '}
          <a href="https://github.com/jegly/globalcve/issues" className="text-ink underline underline-offset-3">GitHub</a>.
        </p>
      </section>
    </div>
  );
}
