import { sourceName } from '@/lib/sources/meta';
import type { SourceStatus } from '@/lib/types';

/** Says when results are incomplete, and why. */
export default function SourceNotes({ sources }: { sources: SourceStatus[] }) {
  const failed = sources.filter((s) => !s.ok);
  const partial = sources.filter((s) => s.available);
  if (!failed.length && !partial.length) return null;
  return (
    <div className="space-y-1 text-sm text-muted">
      {failed.length > 0 && (
        <p>
          <span className="font-semibold text-ink">Results may be incomplete.</span> No answer from{' '}
          {failed.map((s) => `${sourceName(s.source)} (${s.error})`).join(', ')}.
        </p>
      )}
      {partial.map((s) => (
        <p key={s.source}>
          {sourceName(s.source)} has {s.available?.toLocaleString('en')} matches. Only the newest are loaded, so add a word to narrow it down.
        </p>
      ))}
    </div>
  );
}
