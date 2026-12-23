'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { SOURCES, sourceName, type SourceMeta } from '@/lib/sources/meta';
import Band from './Band';
import { useText } from './Language';
import Results from './Results';

/** Any of these is enough to list CVEs without typing anything. */
export const BROWSE_BY = ['severity', 'source', 'within', 'isKev', 'hasExploit'];
const FILTERS = [...BROWSE_BY, 'sort'];

const KINDS: SourceMeta['kind'][] = ['vendor', 'cert', 'database', 'enrichment'];
const SHORTCUTS = ['ANDROID', 'CHROME', 'GOOGLE', 'APPLE', 'SAMSUNG', 'MSRC', 'QUALCOMM', 'KEV'];

type Control = HTMLSelectElement | HTMLInputElement;

/** The page URL holds the whole search, so results can be linked and the back button works. */
export default function SearchView() {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useText();
  const query = params.get('q')?.trim() ?? '';
  const active = !!query || BROWSE_BY.some((name) => params.get(name));

  const read = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const next = new URLSearchParams();
    for (const name of ['q', ...FILTERS]) {
      const value = String(data.get(name) ?? '').trim();
      if (value) next.set(name, value);
    }
    return next;
  };
  const submit = (form: HTMLFormElement) => {
    const next = read(form);
    const empty = !['q', ...BROWSE_BY].some((name) => next.has(name));
    router.push(empty ? '/latest' : `/?${next}`);
  };
  const refine = (e: React.ChangeEvent<Control>) => {
    if (!e.target.form) return;
    const next = read(e.target.form);
    router.push(next.size ? `/?${next}` : '/');
  };

  const api = new URLSearchParams(query ? { query } : {});
  for (const name of FILTERS) {
    const value = params.get(name);
    if (value) api.set(name, value);
  }
  const url = `/api/cves?${api}`;

  const select = (name: string, label: string, options: React.ReactNode) => (
    <select
      name={name}
      aria-label={label}
      defaultValue={params.get(name) ?? ''}
      onChange={refine}
      className="h-10 min-w-0 max-w-52 rounded-sm bg-coal/10 px-2.5 font-medium hover:bg-coal/15"
    >
      {options}
    </select>
  );
  const option = (value: string, text: string) => <option key={value} value={value}>{text}</option>;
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
              maxLength={200}
              defaultValue={query}
              aria-label={t('search.label')}
              placeholder={t('search.label')}
              className="h-14 min-w-0 flex-1 rounded-sm bg-white px-4 text-lg text-coal placeholder:text-[#5a616c]"
            />
            <button className="h-14 rounded-sm bg-coal px-5 font-semibold text-white hover:bg-black sm:px-8">{t('nav.search')}</button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {select('source', t('source'), (
              <>
                {option('', t('source.any'))}
                {KINDS.map((kind) => (
                  <optgroup key={kind} label={t(`kind.${kind}`)}>
                    {SOURCES.filter((s) => s.kind === kind && s.browsable)
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((s) => option(s.id, s.region ? `${s.name} (${s.region})` : s.name))}
                  </optgroup>
                ))}
              </>
            ))}
            {select('severity', t('severity'), [
              option('', t('severity.any')),
              ...(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'UNKNOWN'] as const).map((s) => option(s, t(s))),
            ])}
            {select('within', t('date'), [option('', t('date.any')), option('7', t('date.7')), option('30', t('date.30')), option('365', t('date.365'))])}
            {select('sort', t('sort'), [option('', t('sort.newest')), option('oldest', t('sort.oldest')), option('score', t('sort.score'))])}
            {checkbox('isKev', t('kev'))}
            {checkbox('hasExploit', t('publicExploit'))}
          </div>
        </form>
        {!active && (
          <nav aria-label={t('nav.sources')} className="flex flex-wrap gap-x-5 gap-y-2 font-semibold">
            {SHORTCUTS.map((id) => (
              <Link key={id} href={`/?source=${id}`} prefetch={false} className="link">{sourceName(id)}</Link>
            ))}
          </nav>
        )}
      </Band>
      {active && (
        <div className="wrap mt-10">
          <Results key={url} url={url} />
        </div>
      )}
    </>
  );
}
