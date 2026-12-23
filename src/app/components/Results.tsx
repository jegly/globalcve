'use client';

import { useEffect, useState } from 'react';
import type { ListResponse } from '@/lib/respond';
import AdvisoryList from './AdvisoryList';
import SourceNotes from './SourceNotes';
import VulnerabilityList from './VulnerabilityList';

async function load(url: string, signal?: AbortSignal): Promise<ListResponse> {
  const res = await fetch(url, { signal });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(body?.error ?? `The server returned an error (${res.status}).`);
  return body;
}

/** Shows one API query. Give it a key of the URL so a new query starts clean. */
export default function Results({ url }: { url: string }) {
  const [data, setData] = useState<ListResponse | null>(null);
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(url, controller.signal).then(setData, (err: Error) => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, [url, attempt]);

  const loadMore = async () => {
    if (!data) return;
    setLoadingMore(true);
    setError('');
    try {
      const next = await load(`${url}&startIndex=${data.results.length}`);
      const seen = new Set(data.results.map((v) => v.id));
      setData({ ...data, total: next.total, results: [...data.results, ...next.results.filter((v) => !seen.has(v.id))] });
    } catch (err) {
      setError((err as Error).message);
    }
    setLoadingMore(false);
  };

  const retry = () => {
    setError('');
    if (data) loadMore();
    else setAttempt(attempt + 1);
  };

  const problem = error && (
    <p role="alert" className="flex flex-wrap items-center gap-4 py-4 text-sm">
      {error}
      <button onClick={retry} className="button-quiet">Try again</button>
    </p>
  );
  if (!data) {
    return problem || <p role="status" className="py-10 text-sm text-muted">Asking each source. New searches usually take a few seconds.</p>;
  }

  return (
    <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <section className="min-w-0 space-y-4">
        <h2 className="heading">
          {data.total.toLocaleString('en')} {data.total === 1 ? 'vulnerability' : 'vulnerabilities'}
        </h2>
        <SourceNotes sources={data.sources} />
        {data.results.length > 0 ? (
          <VulnerabilityList items={data.results} />
        ) : (
          data.sources.every((s) => s.ok) && <p className="text-muted">Nothing matched. Try fewer words or remove a filter.</p>
        )}
        {problem}
        {data.results.length < data.total && !error && (
          <button onClick={loadMore} disabled={loadingMore} className="button-quiet">
            {loadingMore ? 'Loading' : 'Show more'}
          </button>
        )}
      </section>
      <aside className="min-w-0 space-y-4">
        <h2 className="heading">
          Advisories <span className="font-normal text-muted">{data.advisoryTotal}</span>
        </h2>
        {data.advisories.length > 0 ? (
          <AdvisoryList items={data.advisories} />
        ) : (
          <p className="text-sm text-muted">No recent CERT or vendor bulletins match.</p>
        )}
      </aside>
    </div>
  );
}
