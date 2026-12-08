import { NextResponse } from 'next/server';
import { buildWeeklyScheduleOverview, recommendSplitForDays } from '@/domain';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const [slots, gyms, users] = await Promise.all([
      prisma.weeklyScheduleSlot.findMany({
        include: {
          user: { select: { id: true, name: true, accentColor: true } },
          preferredGym: { select: { id: true, name: true } },
        },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      }),
      prisma.gym.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          accentColor: true,
          trainingGoal: true,
          trainingSplit: true,
          _count: {
            select: {
              routines: { where: { isActive: true } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const mapped = slots.map((s) => ({
      id: s.id,
      userId: s.userId,
      userName: s.user.name,
      accentColor: s.user.accentColor,
      dayOfWeek: s.dayOfWeek,
      startTime: s.startTime,
      endTime: s.endTime,
      gymName: s.preferredGym?.name ?? null,
      notes: s.notes,
    }));

    const userInsights = users.map((u) => {
      const uniqueDays = new Set(
        slots.filter((s) => s.userId === u.id).map((s) => s.dayOfWeek)
      );
      const scheduledDaysCount = uniqueDays.size;
      const activeRoutinesCount = u._count.routines;
      const needsAdaptation =
        scheduledDaysCount > 0 && scheduledDaysCount !== activeRoutinesCount;
      const recommendedSplit = recommendSplitForDays(
        scheduledDaysCount,
        u.trainingSplit
      );

      return {
        id: u.id,
        name: u.name,
        accentColor: u.accentColor,
        trainingGoal: u.trainingGoal,
        trainingSplit: u.trainingSplit,
        scheduledDaysCount,
        activeRoutinesCount,
        needsAdaptation,
        recommendedSplit,
      };
    });

    return NextResponse.json({
      overview: buildWeeklyScheduleOverview(mapped),
      gyms,
      users: userInsights,
    });
  } catch (error) {
    console.error('Error loading schedule:', error);
    return NextResponse.json(
      { error: 'No se pudo cargar la agenda.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { userId, userIds, dayOfWeek, startTime, endTime, preferredGymId, notes } =
      (await req.json()) as {
        userId?: string;
        userIds?: string[];
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        preferredGymId?: string | null;
        notes?: string | null;
      };

    const targetIds = userIds?.length ? userIds : userId ? [userId] : [];
    if (targetIds.length === 0 || !dayOfWeek || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'Completa perfil, día y horario.' },
        { status: 400 }
      );
    }

    await prisma.weeklyScheduleSlot.createMany({
      data: targetIds.map((uid) => ({
        userId: uid,
        dayOfWeek: Number(dayOfWeek),
        startTime,
        endTime,
        preferredGymId: preferredGymId || null,
        notes: notes?.trim() || null,
      })),
    });

    return NextResponse.json({ ok: true, count: targetIds.length }, { status: 201 });
  } catch (error) {
    console.error('Error creating schedule slot:', error);
    return NextResponse.json(
      { error: 'No se pudo guardar el horario.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id requerido' }, { status: 400 });
    }
    await prisma.weeklyScheduleSlot.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error deleting schedule slot:', error);
    return NextResponse.json(
      { error: 'No se pudo eliminar el horario.' },
      { status: 500 }
    );
  }
}
