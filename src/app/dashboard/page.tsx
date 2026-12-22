import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { sourceName } from '@/lib/sources/meta';
import { getStats } from '@/lib/stats';
import AdvisoryList from '../components/AdvisoryList';
import { BarList, Columns } from '../components/Charts';
import SourceNotes from '../components/SourceNotes';
import { SEVERITY_FILL, SEVERITY_LABEL } from '../components/Tags';

export const metadata: Metadata = { title: 'Dashboard' };
export const maxDuration = 60;

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
const month = (iso: string) => new Date(`${iso}-01`).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });

function Figure({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <dd className="text-3xl font-semibold tracking-tight">{value.toLocaleString('en')}</dd>
      <dt className="mt-1 text-sm text-muted">{label}</dt>
    </div>
  );
}

function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-4 mt-0.5 text-sm text-muted">{note}</p>
      {children}
    </section>
  );
}

async function Dashboard() {
  await connection();
  const s = await getStats();
  return (
    <div className="space-y-12">
      <SourceNotes sources={s.failed} />
      <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Figure value={s.total} label={`CVEs published in ${s.days} days`} />
        <Figure value={s.exploited} label="of those, already exploited" />
        <Figure value={s.kevTotal} label="in CISA's exploited catalog" />
        <Figure value={s.kevRansomware} label="of those, used by ransomware" />
      </dl>
      <div className="grid gap-x-12 gap-y-12 md:grid-cols-2">
        <Panel title="Published per day" note="From NVD, in UTC. Today is still being counted.">
          <Columns items={s.byDay} format={day} label="CVEs published per day" />
        </Panel>
        <Panel title="Severity" note={`CVEs published in the last ${s.days} days`}>
          <BarList
            items={s.bySeverity.map(({ severity, count }) => ({ label: SEVERITY_LABEL[severity], count, fill: SEVERITY_FILL[severity] }))}
          />
        </Panel>
        <Panel title="Newly exploited per month" note="Added to the CISA KEV catalog">
          <Columns items={s.kevByMonth} format={month} label="KEV additions per month" />
        </Panel>
        <Panel title="Most exploited vendors" note="KEV additions over the last 12 months">
          <BarList items={s.kevVendors} />
        </Panel>
        <Panel title="Common weaknesses" note={`In CVEs published in the last ${s.days} days`}>
          <BarList
            items={s.weaknesses.map((w) => ({ ...w, href: `https://cwe.mitre.org/data/definitions/${w.label.slice(4)}.html` }))}
          />
        </Panel>
        <Panel title="Advisories by source" note={`CERT and vendor bulletins from the last ${s.days} days`}>
          <BarList items={s.advisoriesBySource.map((a) => ({ label: sourceName(a.label), count: a.count }))} />
        </Panel>
      </div>
      <Panel title="Newest advisories">
        <AdvisoryList items={s.advisories} />
      </Panel>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <>
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">Dashboard</h1>
      <Suspense fallback={<p role="status" className="text-sm text-muted">Collecting the last week of data.</p>}>
        <Dashboard />
      </Suspense>
    </>
  );
}
