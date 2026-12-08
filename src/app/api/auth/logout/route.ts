import { NextResponse } from 'next/server';
import { clearActiveUserCookie } from '@/lib/auth';

export async function POST() {
  await clearActiveUserCookie();
  return NextResponse.json({ ok: true });
}
