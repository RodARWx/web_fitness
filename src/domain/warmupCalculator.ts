import { PlannedSet } from './types';

export interface WarmupOptions {
  requiresWarmup: boolean;
  incrementKg?: number;
  minBarWeightKg?: number;
}

/**
 * Redondea un peso al múltiplo más cercano de discos estándar (por defecto 2.5 kg).
 */
export function roundToNearestPlate(weight: number, incrementKg = 2.5): number {
  if (weight <= 0) return 0;
  return Math.round(weight / incrementKg) * incrementKg;
}

/**
 * Calcula las series de aproximación obligatorias para ejercicios Tier 1
 * o configurados con calentamiento, basadas en el 1RM estimado histórico:
 * - Serie 1: 50% x 10 reps
 * - Serie 2: 75% x 5 reps
 */
export function calculateWarmupSets(
  estimated1rm: number | null | undefined,
  options: WarmupOptions
): PlannedSet[] {
  if (!options.requiresWarmup) {
    return [];
  }

  const increment = options.incrementKg ?? 2.5;
  const minWeight = options.minBarWeightKg ?? 20;

  if (!estimated1rm || estimated1rm <= 0) {
    // Si aún no hay historial de 1RM, sugiere barra vacía / peso ligero de técnica
    return [
      { setNumber: 1, isWarmup: true, targetWeight: minWeight, targetReps: 10 },
      { setNumber: 2, isWarmup: true, targetWeight: minWeight, targetReps: 5 },
    ];
  }

  const warmup1 = Math.max(minWeight, roundToNearestPlate(estimated1rm * 0.5, increment));
  const warmup2 = Math.max(minWeight, roundToNearestPlate(estimated1rm * 0.75, increment));

  return [
    {
      setNumber: 1,
      isWarmup: true,
      targetWeight: warmup1,
      targetReps: 10,
    },
    {
      setNumber: 2,
      isWarmup: true,
      targetWeight: warmup2,
      targetReps: 5,
    },
  ];
}
