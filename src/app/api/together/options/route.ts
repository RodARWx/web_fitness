import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const [gyms, users, activeSessions] = await Promise.all([
      prisma.gym.findMany({ orderBy: { name: 'asc' } }),
      prisma.user.findMany({
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          accentColor: true,
          routines: {
            where: { isActive: true },
            orderBy: { dayOrder: 'asc' },
            include: { _count: { select: { exercises: true } } },
          },
        },
      }),
      prisma.workoutLog.findMany({
        where: { status: 'IN_PROGRESS', startedAt: { gte: sixHoursAgo } },
        orderBy: { startedAt: 'desc' },
        select: {
          id: true,
          userId: true,
          gym: { select: { name: true } },
          user: { select: { id: true, name: true, accentColor: true } },
          routine: { select: { name: true } },
        },
      }),
    ]);

    return NextResponse.json({ gyms, users, activeSessions });
  } catch (error) {
    console.error('Error loading together options:', error);
    return NextResponse.json(
      { error: 'No se pudieron cargar las opciones en pareja.' },
      { status: 500 }
    );
  }
}
