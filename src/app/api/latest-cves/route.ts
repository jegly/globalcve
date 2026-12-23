import { NextResponse } from 'next/server';
import { parseDays, toListResponse } from '@/lib/respond';
import { latest } from '@/lib/search';

export const maxDuration = 60;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  return NextResponse.json(await toListResponse('', await latest(parseDays(params.get('days'))), params));
}
