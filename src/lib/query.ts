export type ParsedQuery = {
  /** Every one of these must appear. */
  all: string[];
  /** At least one from each group must appear. */
  any: string[][];
  none: string[];
};

export const CVE_ID = /^CVE-\d{4}-\d{4,}$/i;

/** Supports: word, "exact phrase", -exclude, -"exclude phrase", a|b */
export function parseQuery(input: string): ParsedQuery {
  const parsed: ParsedQuery = { all: [], any: [], none: [] };
  for (const [, sign, phrase, word] of input.toLowerCase().matchAll(/([+-]?)(?:"([^"]*)"|([^\s"]+))/g)) {
    const term = (phrase ?? word).trim();
    if (!/[\p{L}\p{N}]/u.test(term)) continue;
    if (sign === '-') parsed.none.push(term);
    else if (word?.includes('|')) {
      const options = word.split('|').filter(Boolean);
      if (options.length) parsed.any.push(options);
    } else parsed.all.push(term);
  }
  return parsed;
}

export function matches(text: string, { all, any, none }: ParsedQuery): boolean {
  const haystack = text.toLowerCase();
  return (
    all.every((t) => haystack.includes(t)) &&
    any.every((group) => group.some((t) => haystack.includes(t))) &&
    !none.some((t) => haystack.includes(t))
  );
}

/** Upstream APIs have no OR, so a|b becomes one keyword search per option (three at most). */
export function upstreamKeywords({ all, any }: ParsedQuery): string[] {
  const base = all.join(' ');
  if (!any.length) return base ? [base] : [];
  return any[0].slice(0, 3).map((option) => `${base} ${option}`.trim());
}
