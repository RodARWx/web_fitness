import { NextResponse } from 'next/server';
import { getActiveUserId } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const [activeUserId, profiles] = await Promise.all([
    getActiveUserId(),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        accentColor: true,
        themePreset: true,
        avatarUrl: true,
        email: true,
        whatsappPhone: true,
        notifyEmail: true,
        notifyWhatsapp: true,
        trainingGoal: true,
        trainingSplit: true,
        onboarded: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const activeUser = activeUserId
    ? profiles.find((p) => p.id === activeUserId) ?? null
    : null;

  return NextResponse.json({ activeUser, profiles });
}
