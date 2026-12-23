import type { Metadata } from 'next';
import Link from 'next/link';
import { placeName } from '@/lib/format';
import { getText } from '@/lib/preferences';
import { SOURCES, type SourceMeta } from '@/lib/sources/meta';
import Band from '../components/Band';

export const metadata: Metadata = { title: 'Sources' };

const KINDS: SourceMeta['kind'][] = ['vendor', 'cert', 'database', 'enrichment'];

export default async function SourcesPage() {
  const { language, t } = await getText();
  return (
    <>
      <Band title={t('nav.sources')} />
      <div className="wrap mt-12 space-y-16">
        {KINDS.map((kind) => (
          <section key={kind} className="grid gap-x-14 gap-y-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <h2 className="heading">{t(`kind.${kind}`)}</h2>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {SOURCES.filter((s) => s.kind === kind).map((s) => (
                <li key={s.id} className="border-t border-line py-3">
                  {s.browsable ? (
                    <Link href={`/?source=${s.id}`} prefetch={false} className="font-bold">{s.name}</Link>
                  ) : (
                    <span className="font-bold">{s.name}</span>
                  )}
                  {kind === 'cert' && <span className="ml-3">{placeName(s.region!, language)}</span>}
                  <p className="text-[15px] text-muted">{s.about}</p>
                  <a href={s.home} target="_blank" rel="noopener noreferrer" className="text-[13px] text-muted">
                    {new URL(s.home).hostname.replace(/^www\./, '')}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
