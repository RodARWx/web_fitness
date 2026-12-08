import { ExerciseTier } from './types';

export type TrainingGoalType =
  | 'STRENGTH'
  | 'HYPERTROPHY'
  | 'MAINTENANCE'
  | 'FAT_LOSS';

export interface GoalTierParams {
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
  targetRpe: string;
}

export interface GoalPresetInfo {
  goal: TrainingGoalType;
  label: string;
  shortDesc: string;
  scienceSummary: string;
  byTier: Record<ExerciseTier, GoalTierParams>;
}

export const TRAINING_GOAL_PRESETS: Record<TrainingGoalType, GoalPresetInfo> = {
  STRENGTH: {
    goal: 'STRENGTH',
    label: 'Fuerza Máxima',
    shortDesc: 'Cargas altas, bajas repeticiones y descansos largos.',
    scienceSummary:
      'Prioriza reclutamiento neuromuscular en Tier 1 (3-6 reps, 3 min descanso) manteniendo RPE 8-9 sin llegar al fallo técnico.',
    byTier: {
      1: {
        targetSets: 4,
        targetRepsMin: 3,
        targetRepsMax: 6,
        restSeconds: 180,
        targetRpe: '8 - 9',
      },
      2: {
        targetSets: 3,
        targetRepsMin: 6,
        targetRepsMax: 8,
        restSeconds: 120,
        targetRpe: '8',
      },
      3: {
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 12,
        restSeconds: 75,
        targetRpe: '8 - 9',
      },
    },
  },
  HYPERTROPHY: {
    goal: 'HYPERTROPHY',
    label: 'Hipertrofia Muscular',
    shortDesc: 'Volumen óptimo y tensión mecánica cercana al fallo.',
    scienceSummary:
      'Rango clásico de 8-12 reps en compuestos y 12-15 en aislamiento con RPE 8-9.5 para maximizar volumen efectivo.',
    byTier: {
      1: {
        targetSets: 4,
        targetRepsMin: 6,
        targetRepsMax: 10,
        restSeconds: 150,
        targetRpe: '8 - 9',
      },
      2: {
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        restSeconds: 120,
        targetRpe: '8.5 - 9',
      },
      3: {
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        restSeconds: 75,
        targetRpe: '9 - 9.5',
      },
    },
  },
  MAINTENANCE: {
    goal: 'MAINTENANCE',
    label: 'Mantenimiento',
    shortDesc: 'Volumen mínimo efectivo para conservar fuerza y masa.',
    scienceSummary:
      '2-3 series intensas por ejercicio son suficientes para retener adaptaciones con menor fatiga semanal.',
    byTier: {
      1: {
        targetSets: 3,
        targetRepsMin: 6,
        targetRepsMax: 8,
        restSeconds: 150,
        targetRpe: '7.5 - 8.5',
      },
      2: {
        targetSets: 2,
        targetRepsMin: 8,
        targetRepsMax: 10,
        restSeconds: 90,
        targetRpe: '8',
      },
      3: {
        targetSets: 2,
        targetRepsMin: 10,
        targetRepsMax: 12,
        restSeconds: 60,
        targetRpe: '8',
      },
    },
  },
  FAT_LOSS: {
    goal: 'FAT_LOSS',
    label: 'Definición / Recomposición',
    shortDesc: 'Retener músculo en déficit con mayor densidad metabólica.',
    scienceSummary:
      'Mantiene cargas pesadas en Tier 1 para proteger masa magra y acorta descansos en Tier 2-3 para elevar gasto calórico.',
    byTier: {
      1: {
        targetSets: 3,
        targetRepsMin: 6,
        targetRepsMax: 8,
        restSeconds: 150,
        targetRpe: '8 - 8.5',
      },
      2: {
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 12,
        restSeconds: 90,
        targetRpe: '8.5',
      },
      3: {
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        restSeconds: 60,
        targetRpe: '9',
      },
    },
  },
};

export function getRecommendedExerciseParams(
  goal: TrainingGoalType,
  tier: ExerciseTier
): GoalTierParams {
  return TRAINING_GOAL_PRESETS[goal].byTier[tier];
}
