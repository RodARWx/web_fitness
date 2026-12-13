import {
  buildSessionPlan,
  calculateEpley1rm,
  calculateSessionScore,
  calculateWarmupSets,
  ExerciseCatalogItem,
  ExerciseTier,
  MuscleGroup,
  SessionPlan,
  SubstitutionRule,
  UserBaseline,
} from '@/domain';
import { prisma } from '@/lib/prisma';
import { evaluateAndUnlockAchievements } from './achievementService';

const CATALOG_TTL_MS = 5 * 60 * 1000;
let catalogCache: {
  expiresAt: number;
  catalogById: Map<string, ExerciseCatalogItem>;
  substitutionsBySourceId: Map<string, SubstitutionRule[]>;
} | null = null;

export async function getExerciseCatalogAndSubstitutions() {
  if (catalogCache && Date.now() < catalogCache.expiresAt) {
    return catalogCache;
  }

  const [exercises, substitutions] = await Promise.all([
    prisma.exercise.findMany({
      include: { requiredEquipment: true },
    }),
    prisma.exerciseSubstitution.findMany(),
  ]);

  const catalogById = new Map<string, ExerciseCatalogItem>();
  for (const ex of exercises) {
    catalogById.set(ex.id, {
      id: ex.id,
      name: ex.name,
      slug: ex.slug,
      muscleGroup: ex.muscleGroup as MuscleGroup,
      antagonistGroup: (ex.antagonistGroup as MuscleGroup | null) ?? null,
      tier: ex.tier as ExerciseTier,
      mediaUrl: ex.mediaUrl,
      biomechanicsNotes: ex.biomechanicsNotes,
      requiresWarmup: ex.requiresWarmup,
      requiredEquipmentIds: ex.requiredEquipment.map((re) => re.equipmentId),
    });
  }

  const substitutionsBySourceId = new Map<string, SubstitutionRule[]>();
  for (const sub of substitutions) {
    const list = substitutionsBySourceId.get(sub.sourceExerciseId) ?? [];
    list.push({
      sourceExerciseId: sub.sourceExerciseId,
      substituteExerciseId: sub.substituteExerciseId,
      priority: sub.priority,
    });
    substitutionsBySourceId.set(sub.sourceExerciseId, list);
  }

  catalogCache = {
    expiresAt: Date.now() + CATALOG_TTL_MS,
    catalogById,
    substitutionsBySourceId,
  };

  return catalogCache;
}

export async function buildPlanForUser(params: {
  userId: string;
  routineId: string;
  gymId: string;
  availableMinutes?: number | null;
}): Promise<SessionPlan> {
  const [routine, catalogData, gymEquipment, baselines] = await Promise.all([
    prisma.routine.findUniqueOrThrow({
      where: { id: params.routineId },
      include: {
        exercises: { orderBy: { orderIndex: 'asc' } },
      },
    }),
    getExerciseCatalogAndSubstitutions(),
    prisma.gymEquipment.findMany({
      where: { gymId: params.gymId, isOperational: true },
      select: { equipmentId: true },
    }),
    prisma.userExerciseBaseline.findMany({
      where: { userId: params.userId },
    }),
  ]);

  const { catalogById, substitutionsBySourceId } = catalogData;

  const operationalGymEquipmentIds = new Set(
    gymEquipment.map((ge) => ge.equipmentId)
  );

  const baselinesByExerciseId = new Map<string, UserBaseline>();
  for (const b of baselines) {
    baselinesByExerciseId.set(b.exerciseId, {
      exerciseId: b.exerciseId,
      estimated1rm: b.estimated1rm,
      bestCalculated1rm: b.bestCalculated1rm,
      lastWeight: b.lastWeight,
      lastReps: b.lastReps,
    });
  }

  return buildSessionPlan({
    routineExercises: routine.exercises.map((re) => ({
      exerciseId: re.exerciseId,
      orderIndex: re.orderIndex,
      targetSets: re.targetSets,
      targetRepsMin: re.targetRepsMin,
      targetRepsMax: re.targetRepsMax,
      restSeconds: re.restSeconds,
      tierOverride: re.tierOverride as ExerciseTier | null,
      warmupOverride: re.warmupOverride,
    })),
    catalogById,
    substitutionsBySourceId,
    operationalGymEquipmentIds,
    baselinesByExerciseId,
    availableMinutes: params.availableMinutes,
  });
}

export async function startWorkoutSession(params: {
  userId: string;
  routineId: string;
  gymId: string;
  availableMinutes?: number | null;
}) {
  const plan = await buildPlanForUser(params);

  const workoutLog = await prisma.workoutLog.create({
    data: {
      userId: params.userId,
      routineId: params.routineId,
      gymId: params.gymId,
      status: 'IN_PROGRESS',
      availableMinutes: params.availableMinutes ?? null,
      estimatedDurationMinutes: plan.estimatedDurationMinutes,
      exercises: {
        create: plan.exercises.map((ex) => ({
          exerciseId: ex.exercise.id,
          originalExerciseId: ex.originalExerciseId,
          orderIndex: ex.orderIndex,
          tier: ex.tier,
          plannedSets: ex.plannedSets,
          plannedRestSeconds: ex.plannedRestSeconds,
          supersetGroup: ex.supersetGroup,
          wasTimeAdjusted: ex.wasTimeAdjusted,
          sets: {
            create: ex.sets.map((s) => ({
              setNumber: s.setNumber,
              isWarmup: s.isWarmup,
              targetWeight: s.targetWeight,
              targetReps: s.targetReps,
            })),
          },
        })),
      },
    },
  });

  return { workoutLogId: workoutLog.id, plan };
}

export async function swapWorkoutExercise(params: {
  workoutExerciseId: string;
  newExerciseId: string;
  userId: string;
}) {
  const current = await prisma.workoutExercise.findUniqueOrThrow({
    where: { id: params.workoutExerciseId },
    include: { sets: true },
  });

  const [newExercise, baseline] = await Promise.all([
    prisma.exercise.findUniqueOrThrow({ where: { id: params.newExerciseId } }),
    prisma.userExerciseBaseline.findUnique({
      where: {
        userId_exerciseId: {
          userId: params.userId,
          exerciseId: params.newExerciseId,
        },
      },
    }),
  ]);

  const requiresWarmup = newExercise.tier === 1 || newExercise.requiresWarmup;
  const warmupSets = calculateWarmupSets(baseline?.estimated1rm, { requiresWarmup });
  const workingCount = current.plannedSets;

  const newSetsData = [
    ...warmupSets.map((s) => ({
      setNumber: s.setNumber,
      isWarmup: true,
      targetWeight: s.targetWeight,
      targetReps: s.targetReps,
    })),
    ...Array.from({ length: workingCount }, (_, idx) => ({
      setNumber: warmupSets.length + idx + 1,
      isWarmup: false,
      targetWeight: baseline?.lastWeight ?? null,
      targetReps: current.sets.find((s) => !s.isWarmup)?.targetReps ?? 10,
    })),
  ];

  await prisma.$transaction([
    prisma.workoutSet.deleteMany({ where: { workoutExerciseId: current.id } }),
    prisma.workoutExercise.update({
      where: { id: current.id },
      data: {
        exerciseId: newExercise.id,
        originalExerciseId: current.originalExerciseId ?? current.exerciseId,
        tier: newExercise.tier,
        sets: { create: newSetsData },
      },
    }),
  ]);
}

export async function finishWorkoutSession(workoutLogId: string) {
  const log = await prisma.workoutLog.findUniqueOrThrow({
    where: { id: workoutLogId },
    include: {
      exercises: {
        include: {
          exercise: true,
          sets: { orderBy: { setNumber: 'asc' } },
        },
      },
    },
  });

  const baselines = await prisma.userExerciseBaseline.findMany({
    where: { userId: log.userId },
  });

  const baselinesByExerciseId = new Map<string, UserBaseline>();
  for (const b of baselines) {
    baselinesByExerciseId.set(b.exerciseId, {
      exerciseId: b.exerciseId,
      estimated1rm: b.estimated1rm,
      bestCalculated1rm: b.bestCalculated1rm,
      lastWeight: b.lastWeight,
      lastReps: b.lastReps,
    });
  }

  const flatSets = log.exercises.flatMap((ex) =>
    ex.sets.map((s) => ({
      id: s.id,
      exerciseId: ex.exerciseId,
      isWarmup: s.isWarmup,
      completed: s.completed,
      actualWeight: s.actualWeight,
      actualReps: s.actualReps,
      rpe: s.rpe,
    }))
  );

  const hasRequiredWarmups = log.exercises.some(
    (ex) => ex.tier === 1 || ex.exercise.requiresWarmup
  );

  const score = calculateSessionScore({
    sets: flatSets,
    baselinesByExerciseId,
    routineCompleted: true,
    hasRequiredWarmups,
  });

  // Actualizar PRs en sets y baselines
  for (const ex of log.exercises) {
    const completedWorking = ex.sets.filter(
      (s) => !s.isWarmup && s.completed && s.actualWeight && s.actualReps
    );
    if (completedWorking.length === 0) continue;

    let bestSetId: string | null = null;
    let bestEpley = 0;
    let latestWeight = 0;
    let latestReps = 0;

    for (const s of completedWorking) {
      const w = s.actualWeight ?? 0;
      const r = s.actualReps ?? 0;
      const epley = calculateEpley1rm(w, r);
      latestWeight = w;
      latestReps = r;
      if (epley > bestEpley) {
        bestEpley = epley;
        bestSetId = s.id;
      }
      await prisma.workoutSet.update({
        where: { id: s.id },
        data: { calculated1rm: epley },
      });
    }

    const avgRpe =
      completedWorking.reduce((acc, s) => acc + (s.rpe ?? 8.5), 0) /
      completedWorking.length;
    const minTargetReps = completedWorking[0]?.targetReps ?? 8;
    const suggestedNextWeight =
      avgRpe <= 8 && latestReps >= minTargetReps
        ? latestWeight + 2.5
        : latestWeight;

    const prevBaseline = baselinesByExerciseId.get(ex.exerciseId);
    const prevBest = prevBaseline?.bestCalculated1rm ?? 0;
    const isPr = bestEpley > prevBest;

    if (isPr && bestSetId) {
      await prisma.workoutSet.update({
        where: { id: bestSetId },
        data: { isPr: true },
      });
    }

    await prisma.userExerciseBaseline.upsert({
      where: {
        userId_exerciseId: { userId: log.userId, exerciseId: ex.exerciseId },
      },
      update: {
        lastWeight: suggestedNextWeight,
        lastReps: latestReps,
        bestCalculated1rm: Math.max(prevBest, bestEpley),
        estimated1rm: isPr
          ? bestEpley
          : prevBaseline?.estimated1rm ?? bestEpley,
      },
      create: {
        userId: log.userId,
        exerciseId: ex.exerciseId,
        lastWeight: latestWeight,
        lastReps: latestReps,
        bestCalculated1rm: bestEpley,
        estimated1rm: bestEpley,
      },
    });
  }

  const updatedLog = await prisma.workoutLog.update({
    where: { id: workoutLogId },
    data: {
      status: 'COMPLETED',
      completedAt: new Date(),
      sessionScore: score.sessionScore,
      consistencyScore: score.consistencyScore,
      intensityScore: score.intensityScore,
      prBonusScore: score.prBonusScore,
      warmupCompliance: score.warmupCompliance,
      prCount: score.prCount,
    },
  });

  const unlockedAchievements = await evaluateAndUnlockAchievements(
    log.userId,
    workoutLogId
  );

  return { updatedLog, score, unlockedAchievements };
}
