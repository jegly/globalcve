'use client';

import { sourceName } from '@/lib/sources/meta';
import type { SourceStatus } from '@/lib/types';
import { useText } from './Language';

/** Says when results are incomplete, and why. */
export default function SourceNotes({ sources }: { sources: SourceStatus[] }) {
  const { language, t } = useText();
  const failed = sources.filter((s) => !s.ok);
  const partial = sources.filter((s) => s.available);
  if (!failed.length && !partial.length) return null;
  return (
    <div className="space-y-1 text-sm text-muted">
      {failed.length > 0 && <p>{t('noAnswer', { list: failed.map((s) => sourceName(s.source)).join(', ') })}</p>}
      {partial.map((s) => (
        <p key={s.source}>
          {t('partial', {
            source: sourceName(s.source),
            count: s.count.toLocaleString(language),
            total: s.available!.toLocaleString(language),
          })}
        </p>
      ))}
    </div>
  );
}
