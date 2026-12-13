import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getIsoDayOfWeek(d: Date): number {
  const jsDay = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return jsDay === 0 ? 7 : jsDay;
}

export type CalendarDayStatus =
  | 'COMPLETED'
  | 'MISSED'
  | 'EXCUSED'
  | 'SCHEDULED'
  | 'REST';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthParam = searchParams.get('month') || defaultMonth;
    let userId = searchParams.get('userId') || '';

    if (!userId) {
      const firstUser = await prisma.user.findFirst({
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      if (!firstUser) {
        return NextResponse.json({ days: [], summary: { completed: 0, missed: 0, excused: 0, adherencePct: 100 } });
      }
      userId = firstUser.id;
    }

    const [yearStr, monthStr] = monthParam.split('-');
    const year = Number(yearStr) || now.getFullYear();
    const monthIndex = (Number(monthStr) || now.getMonth() + 1) - 1;

    const monthStart = new Date(year, monthIndex, 1, 0, 0, 0, 0);
    const monthEnd = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999);
    const daysInMonth = monthEnd.getDate();
    const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    const todayKey = toDateKey(now);

    const [slots, completedLogs, attendances] = await Promise.all([
      prisma.weeklyScheduleSlot.findMany({
        where: { userId },
        include: { preferredGym: { select: { name: true } } },
        orderBy: { startTime: 'asc' },
      }),
      prisma.workoutLog.findMany({
        where: {
          userId,
          status: 'COMPLETED',
          completedAt: { gte: monthStart, lte: monthEnd },
        },
        select: {
          id: true,
          completedAt: true,
          sessionScore: true,
          routine: { select: { name: true } },
        },
      }),
      prisma.scheduleAttendance.findMany({
        where: {
          userId,
          dateKey: { startsWith: monthPrefix },
        },
      }),
    ]);

    const slotsByDayOfWeek = new Map<number, typeof slots>();
    for (const slot of slots) {
      const list = slotsByDayOfWeek.get(slot.dayOfWeek) ?? [];
      list.push(slot);
      slotsByDayOfWeek.set(slot.dayOfWeek, list);
    }

    const logsByDateKey = new Map<
      string,
      { count: number; routines: string[]; topScore: number }
    >();
    for (const log of completedLogs) {
      if (!log.completedAt) continue;
      const key = toDateKey(new Date(log.completedAt));
      const existing = logsByDateKey.get(key) ?? {
        count: 0,
        routines: [],
        topScore: 0,
      };
      existing.count += 1;
      if (log.routine?.name && !existing.routines.includes(log.routine.name)) {
        existing.routines.push(log.routine.name);
      }
      existing.topScore = Math.max(existing.topScore, log.sessionScore);
      logsByDateKey.set(key, existing);
    }

    const attendanceByDateKey = new Map(
      attendances.map((a) => [a.dateKey, a])
    );

    const missingToPersist: {
      userId: string;
      dateKey: string;
      status: 'MISSED';
    }[] = [];

    const days = [];
    let completedCount = 0;
    let missedCount = 0;
    let excusedCount = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(year, monthIndex, day);
      const dateKey = toDateKey(dateObj);
      const dayOfWeek = getIsoDayOfWeek(dateObj);
      const daySlots = slotsByDayOfWeek.get(dayOfWeek) ?? [];
      const logInfo = logsByDateKey.get(dateKey);
      const attendance = attendanceByDateKey.get(dateKey);
      const isPast = dateKey < todayKey;

      let status: CalendarDayStatus = 'REST';
      if (logInfo && logInfo.count > 0) {
        status = 'COMPLETED';
        completedCount += 1;
      } else if (attendance?.status === 'EXCUSED') {
        status = 'EXCUSED';
        excusedCount += 1;
      } else if (attendance?.status === 'MISSED') {
        status = 'MISSED';
        missedCount += 1;
      } else if (daySlots.length > 0) {
        const earliestSlotCreatedKey = daySlots.reduce((min, s) => {
          const k = toDateKey(new Date(s.createdAt));
          return k < min ? k : min;
        }, '9999-12-31');

        if (isPast && dateKey >= earliestSlotCreatedKey) {
          status = 'MISSED';
          missedCount += 1;
          missingToPersist.push({
            userId,
            dateKey,
            status: 'MISSED',
          });
        } else {
          status = 'SCHEDULED';
        }
      }

      days.push({
        dateKey,
        dayOfMonth: day,
        dayOfWeek,
        status,
        note: attendance?.note ?? null,
        isToday: dateKey === todayKey,
        isPast,
        slots: daySlots.map((s) => ({
          id: s.id,
          startTime: s.startTime,
          endTime: s.endTime,
          gymName: s.preferredGym?.name ?? null,
        })),
        workoutsCount: logInfo?.count ?? 0,
        routineNames: logInfo?.routines ?? [],
      });
    }

    if (missingToPersist.length > 0) {
      await prisma.scheduleAttendance.createMany({
        data: missingToPersist,
        skipDuplicates: true,
      });
    }

    const totalDecided = completedCount + missedCount;
    const adherencePct =
      totalDecided > 0 ? Math.round((completedCount / totalDecided) * 100) : 100;

    return NextResponse.json({
      month: monthPrefix,
      userId,
      days,
      summary: {
        completed: completedCount,
        missed: missedCount,
        excused: excusedCount,
        adherencePct,
      },
    });
  } catch (error) {
    console.error('Error loading schedule calendar:', error);
    return NextResponse.json(
      { error: 'No se pudo cargar el calendario.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const { userId, dateKey, status, note } = (await req.json()) as {
      userId?: string;
      dateKey?: string;
      status?: 'MISSED' | 'EXCUSED';
      note?: string | null;
    };

    if (!userId || !dateKey || !status) {
      return NextResponse.json(
        { error: 'userId, dateKey y status requeridos.' },
        { status: 400 }
      );
    }

    const record = await prisma.scheduleAttendance.upsert({
      where: { userId_dateKey: { userId, dateKey } },
      update: {
        status,
        note: note?.trim() || null,
      },
      create: {
        userId,
        dateKey,
        status,
        note: note?.trim() || null,
      },
    });

    return NextResponse.json({ record });
  } catch (error) {
    console.error('Error updating schedule attendance:', error);
    return NextResponse.json(
      { error: 'No se pudo actualizar el día.' },
      { status: 500 }
    );
  }
}
