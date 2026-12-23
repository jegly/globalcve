import { REGIONS } from '@/lib/sources/meta';

/** One cell per country, always in the same order, filled where its agency has warned. */
export default function Regions({ codes }: { codes: Iterable<string> }) {
  const warned = new Set(codes);
  const names = REGIONS.filter((r) => warned.has(r.code)).map((r) => r.name);
  return (
    <div role="img" aria-label={`Warnings from ${names.join(', ')}`} className="flex gap-0.5 text-[11px] font-semibold leading-none">
      {REGIONS.map(({ code, name }) => (
        <span
          key={code}
          title={warned.has(code) ? `${name} has warned about this` : name}
          className={`grid h-6 w-[22px] place-items-center rounded-[2px] sm:w-6 ${warned.has(code) ? 'bg-ink text-ground' : 'bg-panel text-muted/70'}`}
        >
          {code}
        </span>
      ))}
    </div>
  );
}
