'use client';

import { placeName } from '@/lib/format';
import { REGIONS } from '@/lib/sources/meta';
import { useText } from './Language';

/** One cell per country, always in the same order, filled where its agency has warned. */
export default function Regions({ codes }: { codes: string[] }) {
  const { language, t } = useText();
  const names = REGIONS.filter((code) => codes.includes(code)).map((code) => placeName(code, language));
  return (
    <div role="img" aria-label={`${t('warnings')}: ${names.join(', ')}`} className="flex gap-0.5 text-[11px] font-semibold leading-none">
      {REGIONS.map((code) => (
        <span
          key={code}
          title={placeName(code, language)}
          className={`grid h-6 w-[22px] place-items-center rounded-[2px] sm:w-6 ${codes.includes(code) ? 'bg-ink text-ground' : 'bg-panel text-muted/70'}`}
        >
          {code}
        </span>
      ))}
    </div>
  );
}
