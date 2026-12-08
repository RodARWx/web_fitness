import { SessionScoreInput, SessionScoreResult } from './types';

const BASE_CONSISTENCY_POINTS = 50;
const WARMUP_COMPLIANCE_BONUS = 25;
const INTENSITY_SCALE_FACTOR = 60;
const PR_BONUS_PER_EXERCISE = 20;

/**
 * Fórmula de Epley para 1RM estimado: peso * (1 + reps / 30)
 */
export function calculateEpley1rm(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  return Number((weight * (1 + reps / 30)).toFixed(2));
}

/**
 * Calcula la puntuación relativa justa de la sesión para el duelo en pareja:
 * 1. Consistencia: puntos base por completar + bono por cumplir todas las aproximaciones.
 * 2. Intensidad Relativa: promedio de (% de estimated1rm * RPE / 10) en series efectivas.
 * 3. Sobrecarga Progresiva: bono por cada ejercicio con nuevo Récord Personal (Epley).
 */
export function calculateSessionScore(input: SessionScoreInput): SessionScoreResult {
  const warmupSets = input.sets.filter((s) => s.isWarmup);
  const completedWarmups = warmupSets.filter((s) => s.completed);

  const warmupCompliance =
    input.hasRequiredWarmups && warmupSets.length > 0
      ? completedWarmups.length === warmupSets.length
      : false;

  // 1. Consistencia
  let consistencyScore = 0;
  if (input.routineCompleted) {
    consistencyScore += BASE_CONSISTENCY_POINTS;
  }
  if (warmupCompliance) {
    consistencyScore += WARMUP_COMPLIANCE_BONUS;
  }

  // 2. Intensidad Relativa & 3. Sobrecarga Progresiva (PRs)
  const workingSets = input.sets.filter((s) => !s.isWarmup && s.completed);
  let relativeEffortSum = 0;
  let scoredWorkingSets = 0;
  const prExerciseSet = new Set<string>();

  for (const set of workingSets) {
    const weight = set.actualWeight ?? 0;
    const reps = set.actualReps ?? 0;
    const rpe = Math.min(10, Math.max(1, set.rpe ?? 7)); // RPE default conservador 7 si no se registró
    const baseline = input.baselinesByExerciseId.get(set.exerciseId);

    if (weight > 0 && baseline && baseline.estimated1rm > 0) {
      const pct1rm = Math.min(1.15, weight / baseline.estimated1rm);
      const setEffort = pct1rm * (rpe / 10);
      relativeEffortSum += setEffort;
      scoredWorkingSets++;
    }

    if (weight > 0 && reps > 0) {
      const epley1rm = calculateEpley1rm(weight, reps);
      const historicalBest = baseline?.bestCalculated1rm ?? 0;
      if (epley1rm > historicalBest) {
        prExerciseSet.add(set.exerciseId);
      }
    }
  }

  const avgRelativeEffort =
    scoredWorkingSets > 0 ? relativeEffortSum / scoredWorkingSets : 0;
  const intensityScore = Number((avgRelativeEffort * INTENSITY_SCALE_FACTOR).toFixed(1));

  const prExerciseIds = Array.from(prExerciseSet);
  const prCount = prExerciseIds.length;
  const prBonusScore = prCount * PR_BONUS_PER_EXERCISE;

  const sessionScore = Number(
    (consistencyScore + intensityScore + prBonusScore).toFixed(1)
  );

  return {
    sessionScore,
    consistencyScore,
    intensityScore,
    prBonusScore,
    warmupCompliance,
    prCount,
    prExerciseIds,
  };
}
