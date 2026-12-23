import { NextResponse } from 'next/server';
import { parseFilters } from '@/lib/filters';
import { toListResponse } from '@/lib/respond';
import { browse, QueryError, search } from '@/lib/search';

export const maxDuration = 60;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get('query')?.trim() ?? '';
  if (query.length > 200) return NextResponse.json({ error: 'Query is too long (200 characters max).' }, { status: 400 });

  try {
    // Without words, list the newest from the chosen source, or from the exploit catalogs if that is the filter.
    const { source, isKev, hasExploit } = parseFilters(params);
    const found = query ? await search(query) : await browse(source ?? (isKev ? 'KEV' : hasExploit ? 'EXPLOITDB' : null));
    return NextResponse.json(await toListResponse(query, found, params));
  } catch (err) {
    if (err instanceof QueryError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }
}
