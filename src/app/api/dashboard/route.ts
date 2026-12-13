import { NextResponse } from 'next/server';
import { buildWeeklyScheduleOverview } from '@/domain';
import { getActiveUserId } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const activeUserId = await getActiveUserId();
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);

    const [users, allAchievements, recentLogs, gymsCount, scheduleSlots, activeSessions] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          accentColor: true,
          themePreset: true,
          avatarUrl: true,
          workoutLogs: {
            where: { status: 'COMPLETED', completedAt: { gte: sevenDaysAgo } },
            select: {
              sessionScore: true,
              consistencyScore: true,
              intensityScore: true,
              prBonusScore: true,
              prCount: true,
            },
          },
          achievements: {
            select: { achievementId: true },
          },
          _count: {
            select: {
              workoutLogs: { where: { status: 'COMPLETED' } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.achievement.findMany({ orderBy: { category: 'asc' } }),
      prisma.workoutLog.findMany({
        where: { status: 'COMPLETED' },
        orderBy: { completedAt: 'desc' },
        take: 10,
        include: {
          user: { select: { name: true, accentColor: true, avatarUrl: true } },
          routine: { select: { name: true } },
          gym: { select: { name: true } },
        },
      }),
      prisma.gym.count(),
      prisma.weeklyScheduleSlot.findMany({
        include: {
          user: { select: { id: true, name: true, accentColor: true, avatarUrl: true } },
          preferredGym: { select: { name: true } },
        },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      }),
      prisma.workoutLog.findMany({
        where: { status: 'IN_PROGRESS', startedAt: { gte: sixHoursAgo } },
        orderBy: { startedAt: 'desc' },
        select: {
          id: true,
          gym: { select: { name: true } },
          user: { select: { id: true, name: true, accentColor: true, avatarUrl: true } },
          routine: { select: { name: true } },
        },
      }),
    ]);

    const competitors = users.map((u) => {
      const weeklyScore = Number(
        u.workoutLogs.reduce((acc, l) => acc + l.sessionScore, 0).toFixed(1)
      );
      const weeklyConsistency = Number(
        u.workoutLogs.reduce((acc, l) => acc + l.consistencyScore, 0).toFixed(1)
      );
      const weeklyIntensity = Number(
        u.workoutLogs.reduce((acc, l) => acc + l.intensityScore, 0).toFixed(1)
      );
      const weeklyPrBonus = Number(
        u.workoutLogs.reduce((acc, l) => acc + l.prBonusScore, 0).toFixed(1)
      );
      const weeklyWorkouts = u.workoutLogs.length;
      const weeklyPrs = u.workoutLogs.reduce((acc, l) => acc + l.prCount, 0);

      return {
        id: u.id,
        name: u.name,
        slug: u.slug,
        accentColor: u.accentColor,
        themePreset: u.themePreset,
        avatarUrl: u.avatarUrl,
        totalWorkouts: u._count.workoutLogs,
        weeklyWorkouts,
        weeklyScore,
        weeklyConsistency,
        weeklyIntensity,
        weeklyPrBonus,
        weeklyPrs,
        unlockedAchievementIds: u.achievements.map((a) => a.achievementId),
      };
    });

    const weeklySchedule = buildWeeklyScheduleOverview(
      scheduleSlots.map((s) => ({
        id: s.id,
        userId: s.userId,
        userName: s.user.name,
        accentColor: s.user.accentColor,
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        gymName: s.preferredGym?.name ?? null,
        notes: s.notes,
      }))
    );

    return NextResponse.json({
      activeUserId,
      competitors,
      allAchievements,
      recentLogs,
      gymsCount,
      weeklySchedule,
      activeSessions,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json(
      { error: 'Error cargando dashboard.' },
      { status: 500 }
    );
  }
}
