import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { search, withEpss } from '@/lib/search';
import { CVE_ID } from '@/lib/query';
import AdvisoryList from '../../components/AdvisoryList';
import SourceNotes from '../../components/SourceNotes';
import { Flag, formatDate, formatEpss, SeverityTag, SourceTag } from '../../components/Tags';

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
      <h2 className="mb-2 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function LinkList({ items }: { items: { url: string; label: string }[] }) {
  return (
    <ul className="space-y-1.5 text-sm">
      {items.map((item) => (
        <li key={item.url}>
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="break-all text-ink/85">{item.label}</a>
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

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <SeverityTag severity={v.severity} score={v.score} />
        {v.kev && <Flag title="In CISA's Known Exploited Vulnerabilities catalog">Exploited</Flag>}
        {v.exploits.length > 0 && <Flag title="Public exploit in ExploitDB">Exploit public</Flag>}
        <span className="text-sm text-muted">Published {formatDate(v.published)}</span>
        {v.epss !== null && <span className="text-sm text-muted">{formatEpss(v.epss)} chance of exploitation within 30 days (EPSS)</span>}
      </div>
      <p className="max-w-[75ch] whitespace-pre-line break-words leading-relaxed">{v.description}</p>
      <SourceNotes sources={sources} />

      {v.kevInfo && (
        <Section title="Known exploited">
          <p className="max-w-[75ch] text-sm leading-relaxed text-ink/85">
            CISA added this on {formatDate(v.kevInfo.dateAdded)}, with a fix due by {formatDate(v.kevInfo.dueDate)}.
            {v.kevInfo.ransomware && ' It has been used in ransomware campaigns.'} {v.kevInfo.requiredAction}
          </p>
        </Section>
      )}
      <Section title="Sources">
        <div className="flex flex-wrap gap-1.5">
          {v.sources.map((s) => <SourceTag key={s.url} {...s} />)}
        </div>
      </Section>
      {advisories.length > 0 && (
        <Section title="Advisories"><AdvisoryList items={advisories} /></Section>
      )}
      {v.exploits.length > 0 && (
        <Section title="Public exploits">
          <LinkList items={v.exploits.map((e) => ({ url: e.url, label: e.title }))} />
        </Section>
      )}
      {v.affected.length > 0 && (
        <Section title="Affected">
          <p className="text-sm leading-relaxed text-ink/85">{v.affected.join(', ')}</p>
        </Section>
      )}
      {v.cwes.length > 0 && (
        <Section title="Weaknesses">
          <LinkList items={v.cwes.map((c) => ({ url: `https://cwe.mitre.org/data/definitions/${c.replace(/\D/g, '')}.html`, label: c }))} />
        </Section>
      )}
      {v.references.length > 0 && (
        <Section title="References"><LinkList items={v.references.map((url) => ({ url, label: url }))} /></Section>
      )}
    </div>
  );
}

export default async function CvePage(props: Props) {
  const id = await readId(props);
  return (
    <article>
      <h1 className="mb-4 break-all font-mono text-2xl font-semibold">{id}</h1>
      <Suspense fallback={<p role="status" className="text-sm text-muted">Asking each source.</p>}>
        <Detail id={id} />
      </Suspense>
    </article>
  );
}
