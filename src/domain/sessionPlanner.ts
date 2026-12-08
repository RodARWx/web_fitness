import { resolveExerciseForGym } from './equipmentResolver';
import { optimizeForAvailableTime } from './timeOptimizer';
import {
  BuildSessionPlanInput,
  ExerciseTier,
  PlannedExercise,
  PlannedSet,
  SessionPlan,
} from './types';
import { calculateWarmupSets } from './warmupCalculator';

/**
 * Calcula los minutos disponibles efectivos a partir de una hora límite ("tengo hasta las 19:30"),
 * restando el margen de movilidad inicial (5 minutos por defecto).
 */
export function calculateAvailableMinutes(
  targetEndTime: Date,
  now: Date = new Date(),
  mobilityBufferMinutes = 5
): number {
  const diffMs = targetEndTime.getTime() - now.getTime();
  const totalMinutes = Math.floor(diffMs / 60_000);
  return Math.max(0, totalMinutes - mobilityBufferMinutes);
}

/**
 * Construye el plan de sesión para un gimnasio y tiempo disponible específicos:
 * 1. Valida equipo disponible en el gimnasio y sustituye por prioridad si falta.
 * 2. Conserva el historial (`UserBaseline`) del ejercicio efectivamente ejecutado.
 * 3. Genera series de aproximación obligatorias para Tier 1 / ejercicios con calentamiento.
 * 4. Aplica optimización progresiva por tiempo sin eliminar ningún grupo muscular.
 */
export function buildSessionPlan(input: BuildSessionPlanInput): SessionPlan {
  const orderedRoutine = [...input.routineExercises].sort(
    (a, b) => a.orderIndex - b.orderIndex
  );

  const initialExercises: PlannedExercise[] = [];

  for (const item of orderedRoutine) {
    const sourceExercise = input.catalogById.get(item.exerciseId);
    if (!sourceExercise) continue;

    const substitutions = input.substitutionsBySourceId.get(sourceExercise.id) ?? [];
    const resolution = resolveExerciseForGym(
      sourceExercise,
      substitutions,
      input.operationalGymEquipmentIds,
      input.catalogById
    );

    const activeExercise = resolution.resolved;
    const tier: ExerciseTier = item.tierOverride ?? activeExercise.tier;
    const requiresWarmup =
      item.warmupOverride !== undefined && item.warmupOverride !== null
        ? item.warmupOverride
        : tier === 1 || activeExercise.requiresWarmup;

    const baseline = input.baselinesByExerciseId.get(activeExercise.id) ?? null;

    const warmupSets = calculateWarmupSets(baseline?.estimated1rm, { requiresWarmup });
    const workingSets: PlannedSet[] = Array.from({ length: item.targetSets }, (_, idx) => ({
      setNumber: warmupSets.length + idx + 1,
      isWarmup: false,
      targetWeight: baseline?.lastWeight ?? null,
      targetReps: item.targetRepsMin,
      targetRepsMax: item.targetRepsMax,
    }));

    initialExercises.push({
      orderIndex: item.orderIndex,
      exercise: activeExercise,
      originalExerciseId: resolution.originalExerciseId,
      wasSubstituted: resolution.wasSubstituted,
      substitutionReason: resolution.reason,
      tier,
      requiresWarmup,
      plannedSets: item.targetSets,
      plannedRestSeconds: item.restSeconds,
      supersetGroup: null,
      wasTimeAdjusted: false,
      timeAdjustmentNotes: [],
      baseline,
      sets: [...warmupSets, ...workingSets],
    });
  }

  const optimized = optimizeForAvailableTime(initialExercises, input.availableMinutes);

  return {
    exercises: optimized.exercises,
    estimatedDurationMinutes: optimized.estimatedDurationMinutes,
    availableMinutes: input.availableMinutes ?? null,
    fitsAvailableTime: optimized.fitsAvailableTime,
    appliedAdjustments: optimized.appliedAdjustments,
  };
}
