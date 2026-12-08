import { prisma } from '@/lib/prisma';

export async function evaluateAndUnlockAchievements(
  userId: string,
  workoutLogId: string
): Promise<string[]> {
  const [allAchievements, userUnlocked, completedLogs] = await Promise.all([
    prisma.achievement.findMany(),
    prisma.userAchievement.findMany({
      where: { userId },
      select: { achievementId: true },
    }),
    prisma.workoutLog.findMany({
      where: { userId, status: 'COMPLETED' },
      select: { warmupCompliance: true, prCount: true, completedAt: true },
    }),
  ]);

  const unlockedSet = new Set(userUnlocked.map((u) => u.achievementId));
  const totalWorkouts = completedLogs.length;
  const totalWarmupCompliant = completedLogs.filter((l) => l.warmupCompliance).length;
  const totalPrs = completedLogs.reduce((acc, l) => acc + l.prCount, 0);

  // Verificar sincronía semanal en pareja (ambos >= 3 sesiones en los últimos 7 días)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentByUsers = await prisma.workoutLog.groupBy({
    by: ['userId'],
    where: {
      status: 'COMPLETED',
      completedAt: { gte: sevenDaysAgo },
    },
    _count: { id: true },
  });
  const coupleSynced =
    recentByUsers.length >= 2 && recentByUsers.every((u) => u._count.id >= 3);

  const newlyUnlockedNames: string[] = [];

  for (const ach of allAchievements) {
    if (unlockedSet.has(ach.id)) continue;

    let earned = false;
    if (ach.category === 'INDIVIDUAL_STREAK') {
      earned = totalWorkouts >= ach.threshold;
    } else if (ach.category === 'WARMUP_DISCIPLINE') {
      earned = totalWarmupCompliant >= ach.threshold;
    } else if (ach.category === 'PERFORMANCE_PR') {
      earned = totalPrs >= ach.threshold;
    } else if (ach.category === 'COUPLE_STREAK') {
      earned = coupleSynced;
    }

    if (earned) {
      await prisma.userAchievement.create({
        data: {
          userId,
          achievementId: ach.id,
          workoutLogId,
        },
      });
      newlyUnlockedNames.push(`${ach.icon} ${ach.name}`);
    }
  }

  return newlyUnlockedNames;
}
