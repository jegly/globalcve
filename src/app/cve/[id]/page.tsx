import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { search, withEpss } from '@/lib/search';
import { CVE_ID } from '@/lib/query';
import { formatDate, formatEpss, placeName, regionsFor } from '@/lib/format';
import { getText } from '@/lib/preferences';
import { REGIONS, sourceMeta, sourceName } from '@/lib/sources/meta';
import type { Advisory } from '@/lib/types';
import AdvisoryList, { AdvisoryTitle } from '../../components/AdvisoryList';
import Band from '../../components/Band';
import SourceNotes from '../../components/SourceNotes';
import { Flags, Score, SourceLinks } from '../../components/Tags';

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
  const { language, t } = await getText();
  const { vulnerabilities, advisories, sources } = await search(id);
  const [v] = await withEpss(vulnerabilities.filter((item) => item.id.toUpperCase() === id.toUpperCase()));
  if (!v) {
    return (
      <div className="space-y-3">
        <p>{t('noDetails')}</p>
        <SourceNotes sources={sources} />
        {advisories.length > 0 && <AdvisoryList items={advisories} />}
      </div>
    );
  }

  const regions = regionsFor(v);
  const national = advisories.filter((a) => regions.has(sourceMeta(a.source)?.region ?? ''));
  const vendor = advisories.filter((a) => !national.includes(a));

  return (
    <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0 space-y-12">
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <Score severity={v.severity} score={v.score} large />
            <div>
              <p className="text-lg font-bold">{t(v.severity)}</p>
              <p className="flex flex-wrap gap-x-4">
                <Flags kev={v.kev} exploit={v.exploits.length > 0} />
              </p>
            </div>
          </div>
          <p className="max-w-[72ch] whitespace-pre-line break-words text-lg leading-relaxed">{v.description}</p>
          <SourceNotes sources={sources} />
        </div>

        {regions.size > 0 && (
          <Section title={t('warnings')}><Warnings advisories={national} kevDate={v.kevInfo?.dateAdded} /></Section>
        )}
        {v.kevInfo && (
          <Section title={t('kev')}>
            <ul className="max-w-[72ch] space-y-1 leading-relaxed">
              <li>{t('kev.due', { date: formatDate(v.kevInfo.dueDate, language) })}</li>
              {v.kevInfo.ransomware && <li>{t('kev.ransomware')}</li>}
              <li lang="en">{v.kevInfo.requiredAction}</li>
            </ul>
          </Section>
        )}
        {vendor.length > 0 && <Section title={t('vendorBulletins')}><AdvisoryList items={vendor} /></Section>}
        {v.exploits.length > 0 && (
          <Section title={t('exploits')}>
            <LinkList items={v.exploits.map((e) => ({ url: e.url, label: e.title }))} />
          </Section>
        )}
        {v.references.length > 0 && (
          <Section title={t('references')}><LinkList items={v.references.map((url) => ({ url, label: url }))} /></Section>
        )}
      </div>

      <dl className="min-w-0 space-y-6 text-[15px] leading-relaxed lg:pt-1">
        <Fact term={t('date')}>{formatDate(v.published, language)}</Fact>
        {v.epss !== null && <Fact term={t('epss')}>{formatEpss(v.epss)}</Fact>}
        <Fact term={t('nav.sources')}><SourceLinks items={v.sources} /></Fact>
        {v.affected.length > 0 && <Fact term={t('affected')}>{v.affected.join(', ')}</Fact>}
        {v.cwes.length > 0 && (
          <Fact term={t('weaknesses')}>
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
async function Warnings({ advisories, kevDate }: { advisories: Advisory[]; kevDate?: string }) {
  const { language, t } = await getText();
  const rows = REGIONS.map((code) => ({
    code,
    items: [
      ...(code === 'US' && kevDate
        ? [{ url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', title: t('kev.added'), source: 'KEV', published: kevDate }]
        : []),
      ...advisories.filter((a) => sourceMeta(a.source)?.region === code),
    ],
  })).filter((row) => row.items.length > 0);
  if (!rows.length) return null;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {rows.map((row) => (
        <li key={row.code} className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <span className="font-bold">{placeName(row.code, language)}</span>
          <ul className="space-y-2">
            {row.items.slice(0, 5).map((a) => (
              <li key={a.url}>
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="break-words"><AdvisoryTitle advisory={a} /></a>
                <p className="text-[13px] text-muted">{sourceName(a.source)}, {formatDate(a.published, language)}</p>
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
  const { t } = await getText();
  return (
    <article>
      <Band title={<span className="tabular-nums">{id}</span>} />
      <div className="wrap mt-10">
        <Suspense fallback={<p role="status" className="text-muted">{t('loading')}</p>}>
          <Detail id={id} />
        </Suspense>
      </div>
    </article>
  );
}
