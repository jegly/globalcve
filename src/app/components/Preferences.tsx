'use client';

import { useRouter } from 'next/navigation';
import { LANGUAGES } from '@/lib/i18n';
import type { Theme } from '@/lib/preferences';
import { useText } from './Language';

/** Both choices live in cookies, so the server renders the right page straight away. */
export default function Preferences({ theme }: { theme: Theme }) {
  const router = useRouter();
  const { language, t } = useText();
  const select = (name: string, label: string, value: string, options: [string, string][]) => (
    <select
      aria-label={label}
      title={label}
      value={value}
      onChange={(e) => {
        document.cookie = `${name}=${e.target.value}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
      className="h-8 rounded-sm bg-coal/10 px-1.5 font-medium hover:bg-coal/15"
    >
      {options.map(([id, text]) => (
        <option key={id} value={id}>{text}</option>
      ))}
    </select>
  );
  return (
    <div className="flex gap-2 text-sm">
      {select('language', t('language'), language, Object.entries(LANGUAGES))}
      {select('theme', t('theme'), theme, [['system', t('theme.system')], ['light', t('theme.light')], ['dark', t('theme.dark')]])}
    </div>
  );
}
