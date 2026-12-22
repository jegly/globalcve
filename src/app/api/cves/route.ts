import { NextResponse } from 'next/server';
import { toListResponse } from '@/lib/respond';
import { QueryError, search } from '@/lib/search';

export const maxDuration = 60;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get('query')?.trim() ?? '';
  if (!query) return NextResponse.json({ error: 'The query parameter is required.' }, { status: 400 });
  if (query.length > 200) return NextResponse.json({ error: 'Query is too long (200 characters max).' }, { status: 400 });

  try {
    return NextResponse.json(await toListResponse(query, await search(query), params));
  } catch (err) {
    if (err instanceof QueryError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }
}
