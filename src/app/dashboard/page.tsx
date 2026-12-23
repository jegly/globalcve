import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { localeOf, SEVERITY_FILL } from '@/lib/format';
import { getText } from '@/lib/preferences';
import { sourceName } from '@/lib/sources/meta';
import { getStats } from '@/lib/stats';
import AdvisoryList from '../components/AdvisoryList';
import Band from '../components/Band';
import { BarList, Columns } from '../components/Charts';
import SourceNotes from '../components/SourceNotes';

export const metadata: Metadata = { title: 'Dashboard' };
export const maxDuration = 60;

const day = (locale: string) => (iso: string) =>
  new Date(iso).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
const month = (locale: string) => (iso: string) =>
  new Date(`${iso}-01`).toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' });

function Figure({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <dd className="text-4xl font-bold tabular-nums tracking-tight sm:text-5xl">{value.toLocaleString('en')}</dd>
      <dt className="mt-1 text-muted">{label}</dt>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <h2 className="heading">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

async function Dashboard() {
  await connection();
  const [s, { language, t }] = await Promise.all([getStats(), getText()]);
  const locale = localeOf(language);
  return (
    <div className="space-y-16">
      <SourceNotes sources={s.failed} />
      <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Figure value={s.total} label={t('stat.new')} />
        <Figure value={s.exploited} label={t('exploited')} />
        <Figure value={s.kevTotal} label={t('stat.kev')} />
        <Figure value={s.kevRansomware} label={t('kev.ransomware')} />
      </dl>
      <div className="grid gap-x-16 gap-y-16 md:grid-cols-2">
        <Panel title={t('perDay')}>
          <Columns items={s.byDay} format={day(locale)} label={t('perDay')} />
        </Panel>
        <Panel title={t('severity')}>
          <BarList
            items={s.bySeverity.map(({ severity, count }) => ({ label: t(severity), count, fill: SEVERITY_FILL[severity] }))}
          />
        </Panel>
        <Panel title={t('exploitedPerMonth')}>
          <Columns items={s.kevByMonth} format={month(locale)} label={t('exploitedPerMonth')} />
        </Panel>
        <Panel title={t('exploitedVendors')}>
          <BarList items={s.kevVendors} />
        </Panel>
        <Panel title={t('weaknesses')}>
          <BarList
            items={s.weaknesses.map((w) => ({ ...w, href: `https://cwe.mitre.org/data/definitions/${w.label.slice(4)}.html` }))}
          />
        </Panel>
        <Panel title={t('advisoriesBySource')}>
          <BarList items={s.advisoriesBySource.map((a) => ({ label: sourceName(a.label), count: a.count }))} />
        </Panel>
      </div>
      <Panel title={t('advisories')}>
        <AdvisoryList items={s.advisories} columns />
      </Panel>
    </div>
  );
}

export default async function DashboardPage() {
  const { t } = await getText();
  return (
    <>
      <Band title={t('date.7')} />
      <div className="wrap mt-10">
        <Suspense fallback={<p role="status" className="text-muted">{t('loading')}</p>}>
          <Dashboard />
        </Suspense>
      </div>
    </>
  );
}
