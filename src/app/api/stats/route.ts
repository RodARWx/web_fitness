import { NextResponse } from 'next/server';
import { getMuscleLabel, MUSCLE_COLORS } from '@/lib/muscleLabels';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        accentColor: true,
        themePreset: true,
        workoutLogs: {
          where: { status: 'COMPLETED' },
          orderBy: { completedAt: 'asc' },
          take: 15,
          select: {
            completedAt: true,
            sessionScore: true,
            prCount: true,
            exercises: {
              select: {
                exercise: { select: { muscleGroup: true } },
                _count: {
                  select: {
                    sets: { where: { isWarmup: false, completed: true } },
                  },
                },
              },
            },
          },
        },
        bodyMeasurements: {
          orderBy: { recordedAt: 'asc' },
          take: 15,
          select: { recordedAt: true, weightKg: true },
        },
        baselines: {
          orderBy: { bestCalculated1rm: 'desc' },
          take: 8,
          select: {
            bestCalculated1rm: true,
            exercise: { select: { name: true, muscleGroup: true } },
          },
        },
      },
    });

    const statsByUser = users.map((u) => {
      const scoreSeries = u.workoutLogs.map((log, idx) => ({
        label: log.completedAt
          ? new Date(log.completedAt).toLocaleDateString('es-EC', {
              day: '2-digit',
              month: 'short',
            })
          : `S${idx + 1}`,
        value: log.sessionScore,
      }));

      const weightSeries = u.bodyMeasurements.map((m) => ({
        label: new Date(m.recordedAt).toLocaleDateString('es-EC', {
          day: '2-digit',
          month: 'short',
        }),
        value: m.weightKg,
      }));

      const strengthSeries = u.baselines.map((b) => ({
        label: b.exercise.name,
        value: Number(b.bestCalculated1rm.toFixed(1)),
        color: MUSCLE_COLORS[b.exercise.muscleGroup] ?? u.accentColor,
      }));

      const muscleMap: Record<string, number> = {};
      for (const log of u.workoutLogs) {
        for (const we of log.exercises) {
          const mg = we.exercise.muscleGroup;
          muscleMap[mg] = (muscleMap[mg] ?? 0) + we._count.sets;
        }
      }

      const muscleVolumeSeries = Object.entries(muscleMap)
        .map(([mg, sets]) => ({
          label: getMuscleLabel(mg),
          value: sets,
          color: MUSCLE_COLORS[mg] ?? u.accentColor,
        }))
        .sort((a, b) => b.value - a.value);

      return {
        id: u.id,
        name: u.name,
        accentColor: u.accentColor,
        themePreset: u.themePreset,
        totalSessions: u.workoutLogs.length,
        totalPrs: u.workoutLogs.reduce((acc, l) => acc + l.prCount, 0),
        scoreSeries,
        weightSeries,
        strengthSeries,
        muscleVolumeSeries,
      };
    });

    return NextResponse.json({ users: statsByUser });
  } catch (error) {
    console.error('Stats API error:', error);
    return NextResponse.json(
      { error: 'Error cargando estadísticas.' },
      { status: 500 }
    );
  }
}
