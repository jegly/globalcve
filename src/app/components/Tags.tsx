'use client';

import { SEVERITY_FILL } from '@/lib/format';
import { sourceName } from '@/lib/sources/meta';
import type { Severity } from '@/lib/types';
import { useText } from './Language';

/** The CVSS score on its severity colour. */
export function Score({ severity, score, large }: { severity: Severity; score: number | null; large?: boolean }) {
  const { t } = useText();
  const ink = severity === 'CRITICAL' ? 'text-white' : 'text-coal';
  return (
    <span
      title={t(severity)}
      className={`inline-grid shrink-0 place-items-center rounded-sm font-bold tabular-nums ${SEVERITY_FILL[severity]} ${ink} ${large ? 'h-16 w-20 text-3xl' : 'h-9 w-12 text-base'}`}
    >
      {score ? score.toFixed(1) : <span aria-hidden>–</span>}
      <span className="sr-only">{t(severity)}</span>
    </span>
  );
}

export function SeverityTag({ severity }: { severity: Severity }) {
  const { t } = useText();
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={`size-2.5 rounded-[2px] ${SEVERITY_FILL[severity]}`} aria-hidden />
      {t(severity)}
    </span>
  );
}

/** Source names as links, one per source. */
export function SourceLinks({ items }: { items: { source: string; url: string }[] }) {
  const unique = items.filter((item, i) => items.findIndex((other) => other.source === item.source) === i);
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {unique.map(({ source, url }) => (
        <a key={source} href={url} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap hover:text-ink">
          {sourceName(source)}
        </a>
      ))}
    </span>
  );
}

export function Flags({ kev, exploit }: { kev: boolean; exploit?: boolean }) {
  const { t } = useText();
  return (
    <>
      {kev && <span title="CISA KEV" className="whitespace-nowrap text-sm font-semibold text-alarm">{t('exploited')}</span>}
      {exploit && <span title="ExploitDB" className="whitespace-nowrap text-sm font-semibold text-alarm">{t('publicExploit')}</span>}
    </>
  );
}
