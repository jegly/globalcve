'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { SOURCES } from '@/lib/sources/meta';
import Results from './Results';

const FILTERS = ['severity', 'source', 'within', 'sort', 'isKev', 'hasExploit'];

type Control = HTMLSelectElement | HTMLInputElement;

/** The page URL holds the whole search, so results can be linked and the back button works. */
export default function SearchView() {
  const router = useRouter();
  const params = useSearchParams();
  const query = params.get('q')?.trim() ?? '';

  const submit = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const next = new URLSearchParams();
    for (const name of ['q', ...FILTERS]) {
      const value = String(data.get(name) ?? '').trim();
      if (value) next.set(name, value);
    }
    if (next.get('q')) router.push(`/?${next}`);
  };
  const refine = (e: React.ChangeEvent<Control>) => {
    if (query && e.target.form) submit(e.target.form);
  };

  const api = new URLSearchParams({ query });
  for (const name of FILTERS) {
    const value = params.get(name);
    if (value) api.set(name, value);
  }
  const url = `/api/cves?${api}`;

  const select = (name: string, label: string, options: [string, string][]) => (
    <select name={name} aria-label={label} defaultValue={params.get(name) ?? ''} onChange={refine} className="field">
      {options.map(([value, text]) => (
        <option key={value} value={value}>{text}</option>
      ))}
    </select>
  );
  const checkbox = (name: string, label: string) => (
    <label className="flex h-10 items-center gap-2 px-1">
      <input type="checkbox" name={name} value="true" defaultChecked={params.has(name)} onChange={refine} className="size-4 accent-accent" />
      {label}
    </label>
  );

  return (
    <>
      <form
        key={params.toString()}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit(e.currentTarget);
        }}
        className="space-y-3"
      >
        <div className="flex gap-2">
          <input
            name="q"
            type="search"
            required
            maxLength={200}
            defaultValue={query}
            aria-label="CVE ID, product or keyword"
            placeholder="CVE-2021-44228, openssl, nginx|apache"
            className="field h-12 min-w-0 flex-1 text-base placeholder:text-muted/70"
          />
          <button className="button h-12">Search</button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {select('severity', 'Severity', [
            ['', 'Any severity'], ['CRITICAL', 'Critical'], ['HIGH', 'High'], ['MEDIUM', 'Medium'], ['LOW', 'Low'], ['UNKNOWN', 'Not scored'],
          ])}
          {select('source', 'Source', [
            ['', 'Any source'],
            ...SOURCES.filter((s) => s.id !== 'EPSS').map((s): [string, string] => [s.id, s.region ? `${s.name} (${s.region})` : s.name]),
          ])}
          {select('within', 'Published', [['', 'Any date'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['365', 'Last year']])}
          {select('sort', 'Sort', [['', 'Newest first'], ['oldest', 'Oldest first'], ['score', 'Highest score']])}
          {checkbox('isKev', 'Known exploited')}
          {checkbox('hasExploit', 'Public exploit')}
        </div>
      </form>
      {query && (
        <div className="mt-8">
          <Results key={url} url={url} />
        </div>
      )}
    </>
  );
}
