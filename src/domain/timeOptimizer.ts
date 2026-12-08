import { PlannedExercise } from './types';

const WORK_SET_EXECUTION_SEC = 45;
const WARMUP_SET_EXECUTION_SEC = 35;
const WARMUP_REST_SEC = 60;
const EXERCISE_TRANSITION_SEC = 60;

/**
 * Estima la duración total en minutos de la lista de ejercicios planificados,
 * considerando series de aproximación, series efectivas, descansos y biseries.
 */
export function estimateSessionDurationMinutes(exercises: PlannedExercise[]): number {
  let totalSeconds = 0;
  const processedSupersetGroups = new Set<number>();

  for (const ex of exercises) {
    const warmupCount = ex.sets.filter((s) => s.isWarmup).length;
    if (warmupCount > 0) {
      totalSeconds += warmupCount * (WARMUP_SET_EXECUTION_SEC + WARMUP_REST_SEC);
    }

    if (ex.supersetGroup !== null) {
      if (processedSupersetGroups.has(ex.supersetGroup)) {
        continue;
      }
      processedSupersetGroups.add(ex.supersetGroup);

      const pair = exercises.filter((item) => item.supersetGroup === ex.supersetGroup);
      const maxSets = Math.max(...pair.map((p) => p.plannedSets));
      const maxRest = Math.max(...pair.map((p) => p.plannedRestSeconds));
      const totalPairSets = pair.reduce((acc, p) => acc + p.plannedSets, 0);

      // En biserie se ejecuta A + B y se descansa una sola vez por ronda
      totalSeconds +=
        totalPairSets * WORK_SET_EXECUTION_SEC +
        Math.max(0, maxSets - 1) * maxRest +
        EXERCISE_TRANSITION_SEC;
    } else {
      totalSeconds +=
        ex.plannedSets * WORK_SET_EXECUTION_SEC +
        Math.max(0, ex.plannedSets - 1) * ex.plannedRestSeconds +
        EXERCISE_TRANSITION_SEC;
    }
  }

  return Math.ceil(totalSeconds / 60);
}

function trimWorkingSets(ex: PlannedExercise, targetWorkingCount: number) {
  const warmups = ex.sets.filter((s) => s.isWarmup);
  const working = ex.sets.filter((s) => !s.isWarmup).slice(0, targetWorkingCount);
  ex.sets = [...warmups, ...working].map((s, idx) => ({
    ...s,
    setNumber: idx + 1,
  }));
}

function areAntagonists(a: PlannedExercise, b: PlannedExercise): boolean {
  return (
    a.exercise.antagonistGroup === b.exercise.muscleGroup ||
    b.exercise.antagonistGroup === a.exercise.muscleGroup ||
    a.exercise.muscleGroup !== b.exercise.muscleGroup
  );
}

/**
 * Aplica recortes progresivos según el Tier para encajar dentro de `availableMinutes`
 * sin eliminar ningún ejercicio ni grupo muscular, y manteniendo intacto el Tier 1.
 */
export function optimizeForAvailableTime(
  exercises: PlannedExercise[],
  availableMinutes: number | null | undefined
): {
  exercises: PlannedExercise[];
  estimatedDurationMinutes: number;
  fitsAvailableTime: boolean;
  appliedAdjustments: string[];
} {
  const cloned: PlannedExercise[] = exercises.map((ex) => ({
    ...ex,
    timeAdjustmentNotes: [...ex.timeAdjustmentNotes],
    sets: ex.sets.map((s) => ({ ...s })),
  }));

  const appliedAdjustments: string[] = [];
  let estimated = estimateSessionDurationMinutes(cloned);

  if (!availableMinutes || availableMinutes <= 0 || estimated <= availableMinutes) {
    return {
      exercises: cloned,
      estimatedDurationMinutes: estimated,
      fitsAvailableTime: true,
      appliedAdjustments,
    };
  }

  // Paso 1: Reducir descanso en Tier 2 (máximo a 90s)
  let reducedTier2Rest = false;
  for (const ex of cloned) {
    if (ex.tier === 2 && ex.plannedRestSeconds > 90) {
      ex.plannedRestSeconds = 90;
      ex.wasTimeAdjusted = true;
      ex.timeAdjustmentNotes.push('Descanso reducido a 90s por tiempo disponible');
      reducedTier2Rest = true;
    }
  }
  if (reducedTier2Rest) {
    appliedAdjustments.push('Tier 2: descanso reducido a 90s');
    estimated = estimateSessionDurationMinutes(cloned);
    if (estimated <= availableMinutes) {
      return { exercises: cloned, estimatedDurationMinutes: estimated, fitsAvailableTime: true, appliedAdjustments };
    }
  }

  // Paso 2: Agrupar Tier 3 en biseries antagónicas
  const tier3Candidates = cloned.filter((ex) => ex.tier === 3 && ex.supersetGroup === null);
  let nextSupersetGroup = 1;
  const pairedIds = new Set<number>();

  for (let i = 0; i < tier3Candidates.length; i++) {
    const first = tier3Candidates[i];
    if (pairedIds.has(first.orderIndex)) continue;

    // Priorizar pareja antagónica exacta, luego distinto grupo muscular
    const exactMatch = tier3Candidates.find(
      (other, idx) =>
        idx > i &&
        !pairedIds.has(other.orderIndex) &&
        (first.exercise.antagonistGroup === other.exercise.muscleGroup ||
          other.exercise.antagonistGroup === first.exercise.muscleGroup)
    );
    const fallbackMatch =
      exactMatch ??
      tier3Candidates.find(
        (other, idx) =>
          idx > i && !pairedIds.has(other.orderIndex) && areAntagonists(first, other)
      );

    if (fallbackMatch) {
      first.supersetGroup = nextSupersetGroup;
      fallbackMatch.supersetGroup = nextSupersetGroup;
      first.wasTimeAdjusted = true;
      fallbackMatch.wasTimeAdjusted = true;
      first.timeAdjustmentNotes.push(`Biserie #${nextSupersetGroup} con ${fallbackMatch.exercise.name}`);
      fallbackMatch.timeAdjustmentNotes.push(`Biserie #${nextSupersetGroup} con ${first.exercise.name}`);
      pairedIds.add(first.orderIndex);
      pairedIds.add(fallbackMatch.orderIndex);
      nextSupersetGroup++;
    }
  }

  if (nextSupersetGroup > 1) {
    appliedAdjustments.push('Tier 3: agrupados en biseries antagónicas');
    estimated = estimateSessionDurationMinutes(cloned);
    if (estimated <= availableMinutes) {
      return { exercises: cloned, estimatedDurationMinutes: estimated, fitsAvailableTime: true, appliedAdjustments };
    }
  }

  // Paso 3: Reducir Tier 3 a 2 series efectivas
  let reducedTier3Sets = false;
  for (const ex of cloned) {
    if (ex.tier === 3 && ex.plannedSets > 2) {
      ex.plannedSets = 2;
      trimWorkingSets(ex, 2);
      ex.wasTimeAdjusted = true;
      ex.timeAdjustmentNotes.push('Reducido a 2 series efectivas');
      reducedTier3Sets = true;
    }
  }
  if (reducedTier3Sets) {
    appliedAdjustments.push('Tier 3: series reducidas a 2');
    estimated = estimateSessionDurationMinutes(cloned);
    if (estimated <= availableMinutes) {
      return { exercises: cloned, estimatedDurationMinutes: estimated, fitsAvailableTime: true, appliedAdjustments };
    }
  }

  // Paso 4: Recortar máximo 1 serie efectiva en Tier 2 (nunca tocar Tier 1)
  let reducedTier2Sets = false;
  for (const ex of cloned) {
    if (ex.tier === 2 && ex.plannedSets > 2) {
      ex.plannedSets = ex.plannedSets - 1;
      trimWorkingSets(ex, ex.plannedSets);
      ex.wasTimeAdjusted = true;
      ex.timeAdjustmentNotes.push('Recortada 1 serie efectiva por límite de tiempo');
      reducedTier2Sets = true;
    }
  }
  if (reducedTier2Sets) {
    appliedAdjustments.push('Tier 2: recortada 1 serie efectiva');
    estimated = estimateSessionDurationMinutes(cloned);
  }

  return {
    exercises: cloned,
    estimatedDurationMinutes: estimated,
    fitsAvailableTime: estimated <= availableMinutes,
    appliedAdjustments,
  };
}
