import type { Metadata } from 'next';
import { REGIONS, SOURCES, type SourceMeta } from '@/lib/sources/meta';
import Band from '../components/Band';

export const metadata: Metadata = { title: 'Sources' };

const GROUPS: [SourceMeta['kind'], string, string][] = [
  ['cert', 'Countries and regions', 'Recent bulletins, matched to CVEs by ID. Titles stay in their original language.'],
  ['database', 'Vulnerability databases', 'Searched live for every query.'],
  ['vendor', 'Vendors and ecosystems', 'A mix of live searches, bulletins, and CVE records the vendor wrote itself.'],
  ['enrichment', 'Exploitation data', 'Added to every CVE that has it.'],
];

const place = (code: string | null) => REGIONS.find((r) => r.code === code)?.name ?? code;

export default function SourcesPage() {
  return (
    <>
      <Band title="Sources">
        <p className="max-w-[60ch] text-lg leading-relaxed">
          {SOURCES.length} places this site reads from. When one doesn&apos;t answer, the results say so.
        </p>
      </Band>
      <div className="wrap mt-12 space-y-16">
        {GROUPS.map(([kind, title, note]) => (
          <section key={kind} className="grid gap-x-14 gap-y-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <div>
              <h2 className="heading">{title}</h2>
              <p className="mt-1 leading-relaxed text-muted">{note}</p>
            </div>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {SOURCES.filter((s) => s.kind === kind).map((s) => (
                <li key={s.id} className="border-t border-line py-3">
                  <a href={s.home} target="_blank" rel="noopener noreferrer" className="font-bold">{s.name}</a>
                  {kind === 'cert' && <span className="ml-3">{place(s.region)}</span>}
                  <p className="text-[15px] text-muted">{s.about}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="grid gap-x-14 gap-y-3 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <h2 className="heading">Not included</h2>
          <p className="max-w-[70ch] leading-relaxed">
            China&apos;s second database (CNNVD), Russia (BDU) and South Korea (KNVD) don&apos;t offer a feed this site can read
            reliably. Spain&apos;s INCIBE does, but its server is too slow to query. Suggestions are welcome on{' '}
            <a href="https://github.com/jegly/globalcve/issues" className="link">GitHub</a>.
          </p>
        </section>
      </div>
    </>
  );
}
