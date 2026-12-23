import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { search, withEpss } from '@/lib/search';
import { CVE_ID } from '@/lib/query';
import { REGIONS, sourceMeta, sourceName } from '@/lib/sources/meta';
import type { Advisory } from '@/lib/types';
import AdvisoryList from '../../components/AdvisoryList';
import Band from '../../components/Band';
import SourceNotes from '../../components/SourceNotes';
import { Flag, formatDate, formatEpss, regionsFor, Score, SEVERITY_LABEL, SourceLinks } from '../../components/Tags';

export const maxDuration = 60;

type Props = { params: Promise<{ id: string }> };

const OTHER_ID = /^(EUVD-\d{4}-\d+|GHSA(-[a-z0-9]{4}){3}|[A-Z]+-\d{4}-\d+)$/i;

async function readId({ params }: Props): Promise<string> {
  const id = decodeURIComponent((await params).id);
  if (CVE_ID.test(id)) return id.toUpperCase();
  if (OTHER_ID.test(id)) return id;
  notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: await readId(props) };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="heading mb-3">{title}</h2>
      {children}
    </section>
  );
}

function LinkList({ items }: { items: { url: string; label: string }[] }) {
  return (
    <ul className="space-y-1.5 text-[15px]">
      {items.map((item) => (
        <li key={item.url}>
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="break-all">{item.label}</a>
        </li>
      ))}
    </ul>
  );
}

async function Detail({ id }: { id: string }) {
  const { vulnerabilities, advisories, sources } = await search(id);
  const [v] = await withEpss(vulnerabilities.filter((item) => item.id.toUpperCase() === id.toUpperCase()));
  if (!v) {
    return (
      <div className="space-y-3">
        <p>No source has published details for this ID. It may be reserved, rejected or mistyped.</p>
        <SourceNotes sources={sources} />
        {advisories.length > 0 && <AdvisoryList items={advisories} />}
      </div>
    );
  }

  const regions = regionsFor(v);
  const quiet = REGIONS.filter((r) => !regions.has(r.code)).map((r) => r.name);
  const national = advisories.filter((a) => regions.has(sourceMeta(a.source)?.region ?? ''));
  const vendor = advisories.filter((a) => !national.includes(a));

  return (
    <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0 space-y-12">
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <Score severity={v.severity} score={v.score} large />
            <div>
              <p className="text-lg font-bold">{SEVERITY_LABEL[v.severity]}</p>
              <p className="flex flex-wrap gap-x-4">
                {v.kev && <Flag title="In CISA's Known Exploited Vulnerabilities catalog">Exploited</Flag>}
                {v.exploits.length > 0 && <Flag title="Public exploit in ExploitDB">Exploit public</Flag>}
              </p>
            </div>
          </div>
          <p className="max-w-[72ch] whitespace-pre-line break-words text-lg leading-relaxed">{v.description}</p>
          <SourceNotes sources={sources} />
        </div>

        <Section title="National warnings">
          <Warnings advisories={national} kevDate={v.kevInfo?.dateAdded} />
          {quiet.length > 0 && (
            <p className="mt-4 max-w-[72ch] text-[15px] leading-relaxed text-muted">
              Nothing found from {quiet.join(', ')}. Most agencies only publish their recent bulletins, so older warnings may be missing.
            </p>
          )}
        </Section>
        {v.kevInfo && (
          <Section title="Known exploited">
            <p className="max-w-[72ch] leading-relaxed">
              CISA set a fix deadline of {formatDate(v.kevInfo.dueDate)} for US federal agencies.
              {v.kevInfo.ransomware && ' It has been used in ransomware campaigns.'} {v.kevInfo.requiredAction}
            </p>
          </Section>
        )}
        {vendor.length > 0 && <Section title="Vendor bulletins"><AdvisoryList items={vendor} /></Section>}
        {v.exploits.length > 0 && (
          <Section title="Public exploits">
            <LinkList items={v.exploits.map((e) => ({ url: e.url, label: e.title }))} />
          </Section>
        )}
        {v.references.length > 0 && (
          <Section title="References"><LinkList items={v.references.map((url) => ({ url, label: url }))} /></Section>
        )}
      </div>

      <dl className="min-w-0 space-y-6 text-[15px] leading-relaxed lg:pt-1">
        <Fact term="Published">{formatDate(v.published)}</Fact>
        {v.epss !== null && <Fact term="Chance of exploitation">{formatEpss(v.epss)} within 30 days, according to EPSS</Fact>}
        <Fact term="Records"><SourceLinks items={v.sources} /></Fact>
        {v.affected.length > 0 && <Fact term="Affected">{v.affected.join(', ')}</Fact>}
        {v.cwes.length > 0 && (
          <Fact term="Weaknesses">
            <LinkList items={v.cwes.map((c) => ({ url: `https://cwe.mitre.org/data/definitions/${c.replace(/\D/g, '')}.html`, label: c }))} />
          </Fact>
        )}
      </dl>
    </div>
  );
}

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-bold">{term}</dt>
      <dd className="break-words text-muted">{children}</dd>
    </div>
  );
}

/** Bulletins grouped by country. The US has no bulletin feed here, so its row is the KEV catalog. */
function Warnings({ advisories, kevDate }: { advisories: Advisory[]; kevDate?: string }) {
  const rows = REGIONS.map((region) => ({
    ...region,
    items: [
      ...(region.code === 'US' && kevDate
        ? [{ url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', title: 'Added to the Known Exploited Vulnerabilities catalog', source: 'KEV', published: kevDate }]
        : []),
      ...advisories.filter((a) => sourceMeta(a.source)?.region === region.code),
    ],
  })).filter((row) => row.items.length > 0);
  if (!rows.length) return null;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {rows.map((row) => (
        <li key={row.code} className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <span className="font-bold">{row.name}</span>
          <ul className="space-y-2">
            {row.items.slice(0, 5).map((a) => (
              <li key={a.url}>
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="break-words">{a.title}</a>
                <p className="text-[13px] text-muted">{sourceName(a.source)}, {formatDate(a.published)}</p>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export default async function CvePage(props: Props) {
  const id = await readId(props);
  return (
    <article>
      <Band title={<span className="tabular-nums">{id}</span>} />
      <div className="wrap mt-10">
        <Suspense fallback={<p role="status" className="text-muted">Asking each source.</p>}>
          <Detail id={id} />
        </Suspense>
      </div>
    </article>
  );
}
