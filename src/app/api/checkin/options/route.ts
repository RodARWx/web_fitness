import { NextResponse } from 'next/server';
import { getActiveUserId } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const userId = await getActiveUserId();
  if (!userId) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const [gyms, routines, activeWorkout] = await Promise.all([
    prisma.gym.findMany({ orderBy: { name: 'asc' } }),
    prisma.routine.findMany({
      where: { userId, isActive: true },
      orderBy: { dayOrder: 'asc' },
      include: {
        _count: { select: { exercises: true } },
      },
    }),
    prisma.workoutLog.findFirst({
      where: { userId, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
      select: { id: true, startedAt: true, gym: { select: { name: true } } },
    }),
  ]);

  return NextResponse.json({ gyms, routines, activeWorkout });
}
