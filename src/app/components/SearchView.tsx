'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { SOURCES } from '@/lib/sources/meta';
import Band from './Band';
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
    <select name={name} aria-label={label} defaultValue={params.get(name) ?? ''} onChange={refine} className="h-10 min-w-0 rounded-sm bg-coal/10 px-2.5 font-medium hover:bg-coal/15">
      {options.map(([value, text]) => (
        <option key={value} value={value}>{text}</option>
      ))}
    </select>
  );
  const checkbox = (name: string, label: string) => (
    <label className="flex h-10 items-center gap-2 px-1">
      <input type="checkbox" name={name} value="true" defaultChecked={params.has(name)} onChange={refine} className="size-4 accent-coal" />
      {label}
    </label>
  );

  return (
    <>
      <Band>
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
              className="h-14 min-w-0 flex-1 rounded-sm bg-white px-4 text-lg text-coal placeholder:text-[#5a616c]"
            />
            <button className="h-14 rounded-sm bg-coal px-5 font-semibold text-white hover:bg-black sm:px-8">Search</button>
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
      </Band>
      {query && (
        <div className="wrap mt-10">
          <Results key={url} url={url} />
        </div>
      )}
    </>
  );
}
