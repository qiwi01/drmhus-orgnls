import { NextResponse } from 'next/server';
import { getSiteSettings, saveSiteSettings } from '@/lib/settings';

export const runtime = 'nodejs';

export async function GET() {
  try {
    return NextResponse.json(await getSiteSettings());
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not load settings.' },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const provided = req.headers.get('x-admin-password') || '';
  const expected = process.env.ADMIN_PASSWORD || 'admin123';
  if (!provided || provided !== expected) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => null)) as Partial<import('@/lib/admin').WebsiteSettings> | null;
    return NextResponse.json(await saveSiteSettings(body ?? {}));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not save settings.' },
      { status: 500 },
    );
  }
}