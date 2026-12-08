import { createHash } from 'crypto';
import { cookies } from 'next/headers';

export const USER_COOKIE_NAME = 'duofit_user_id';

export function hashPin(pin: string): string {
  return createHash('sha256').update(`webfitness:${pin}`).digest('hex');
}

export async function getActiveUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(USER_COOKIE_NAME)?.value ?? null;
}

export async function setActiveUserCookie(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(USER_COOKIE_NAME, userId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 días
  });
}

export async function clearActiveUserCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(USER_COOKIE_NAME);
}
