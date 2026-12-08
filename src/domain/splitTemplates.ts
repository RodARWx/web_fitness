import { getRecommendedExerciseParams, TrainingGoalType } from './goalPresets';
import { ExerciseTier } from './types';

export type TrainingSplitType =
  | 'UPPER_LOWER'
  | 'PPL'
  | 'FULL_BODY'
  | 'GLUTE_FOCUS';

export interface SplitDayTemplate {
  name: string;
  description: string;
  exerciseSlugs: string[];
}

export interface SplitDefinition {
  split: TrainingSplitType;
  label: string;
  daysPerWeek: string;
  description: string;
  days: SplitDayTemplate[];
}

export const TRAINING_SPLITS: Record<TrainingSplitType, SplitDefinition> = {
  UPPER_LOWER: {
    split: 'UPPER_LOWER',
    label: 'Torso / Pierna',
    daysPerWeek: '4 días/sem',
    description:
      'Equilibrio ideal entre fuerza e hipertrofia con frecuencia 2 por grupo muscular.',
    days: [
      {
        name: 'Torso A (Fuerza & Empuje)',
        description: 'Press banca, tracción vertical/horizontal y brazos.',
        exerciseSlugs: [
          'press-banca-barra',
          'jalon-al-pecho',
          'remo-maquina',
          'elevaciones-laterales',
          'curl-biceps-mancuernas',
          'extension-triceps-polea',
        ],
      },
      {
        name: 'Pierna A (Cuádriceps & Posterior)',
        description: 'Sentadilla pesada, peso muerto rumano y accesorios.',
        exerciseSlugs: [
          'sentadilla-libre',
          'peso-muerto-rumano',
          'prensa-45',
          'curl-femoral-maquina',
          'extension-cuadriceps',
        ],
      },
      {
        name: 'Torso B (Hipertrofia & Postura)',
        description: 'Press inclinado, remos unilaterales y hombros.',
        exerciseSlugs: [
          'press-inclinado-mancuernas',
          'remo-mancuerna',
          'jalon-al-pecho',
          'elevaciones-laterales',
          'extension-triceps-polea',
          'curl-biceps-mancuernas',
        ],
      },
      {
        name: 'Pierna B (Glúteo & Unilateral)',
        description: 'Hip thrust pesado, búlgaras y cadena posterior.',
        exerciseSlugs: [
          'hip-thrust-barra',
          'sentadilla-bulgara',
          'curl-femoral-maquina',
          'extension-cuadriceps',
        ],
      },
    ],
  },
  PPL: {
    split: 'PPL',
    label: 'Push / Pull / Legs',
    daysPerWeek: '3 o 6 días/sem',
    description:
      'Divide por patrón de movimiento: Empuje (pecho/hombro/tríceps), Tirón (espalda/bíceps) y Pierna.',
    days: [
      {
        name: 'Push (Empuje)',
        description: 'Pectoral, deltoides lateral y tríceps.',
        exerciseSlugs: [
          'press-banca-barra',
          'press-inclinado-mancuernas',
          'elevaciones-laterales',
          'extension-triceps-polea',
        ],
      },
      {
        name: 'Pull (Tirón)',
        description: 'Dorsales, espalda media y bíceps.',
        exerciseSlugs: [
          'jalon-al-pecho',
          'remo-maquina',
          'remo-mancuerna',
          'curl-biceps-mancuernas',
        ],
      },
      {
        name: 'Legs (Pierna Completa)',
        description: 'Sentadilla, bisagra de cadera y aislamientos.',
        exerciseSlugs: [
          'sentadilla-libre',
          'peso-muerto-rumano',
          'prensa-45',
          'curl-femoral-maquina',
          'extension-cuadriceps',
        ],
      },
    ],
  },
  FULL_BODY: {
    split: 'FULL_BODY',
    label: 'Full Body (Cuerpo Completo)',
    daysPerWeek: '2 - 3 días/sem',
    description:
      'Ideal si entrenan pocos días por semana; trabaja todo el cuerpo en cada sesión.',
    days: [
      {
        name: 'Full Body A',
        description: 'Sentadilla + empuje horizontal + tracción vertical.',
        exerciseSlugs: [
          'sentadilla-libre',
          'press-banca-barra',
          'jalon-al-pecho',
          'curl-femoral-maquina',
          'elevaciones-laterales',
        ],
      },
      {
        name: 'Full Body B',
        description: 'Bisagra de cadera + press inclinado + remo.',
        exerciseSlugs: [
          'peso-muerto-rumano',
          'press-inclinado-mancuernas',
          'remo-maquina',
          'prensa-45',
          'curl-biceps-mancuernas',
          'extension-triceps-polea',
        ],
      },
    ],
  },
  GLUTE_FOCUS: {
    split: 'GLUTE_FOCUS',
    label: 'Énfasis Glúteo & Pierna',
    daysPerWeek: '3 - 4 días/sem',
    description:
      'Prioriza desarrollo de glúteo e isquiosurales manteniendo torso estilizado y fuerte.',
    days: [
      {
        name: 'Glúteo & Posterior (Fuerza)',
        description: 'Hip thrust pesado, peso muerto rumano y femoral.',
        exerciseSlugs: [
          'hip-thrust-barra',
          'peso-muerto-rumano',
          'sentadilla-bulgara',
          'curl-femoral-maquina',
        ],
      },
      {
        name: 'Torso & Postura',
        description: 'Espalda alta, pecho inclinado, hombros y brazos.',
        exerciseSlugs: [
          'press-inclinado-mancuernas',
          'jalon-al-pecho',
          'remo-maquina',
          'elevaciones-laterales',
          'curl-biceps-mancuernas',
          'extension-triceps-polea',
        ],
      },
      {
        name: 'Pierna Completa & Glúteo Bombeo',
        description: 'Prensa, hip thrust en máquina y cuádriceps.',
        exerciseSlugs: [
          'hip-thrust-maquina',
          'prensa-45',
          'sentadilla-bulgara',
          'extension-cuadriceps',
          'curl-femoral-maquina',
        ],
      },
    ],
  },
};

export function recommendSplitForDays(
  daysCount: number,
  currentSplit?: string | null
): TrainingSplitType {
  if (daysCount <= 2) return 'FULL_BODY';
  if (daysCount === 3) {
    return currentSplit === 'GLUTE_FOCUS' ? 'GLUTE_FOCUS' : 'PPL';
  }
  return currentSplit === 'GLUTE_FOCUS' ? 'GLUTE_FOCUS' : 'UPPER_LOWER';
}

export function buildSplitRoutinePayloads(
  split: TrainingSplitType,
  goal: TrainingGoalType,
  catalogBySlug: Map<string, { id: string; tier: number }>
) {
  const def = TRAINING_SPLITS[split];
  return def.days.map((day, dayIdx) => ({
    name: day.name,
    description: day.description,
    dayOrder: dayIdx + 1,
    exercises: day.exerciseSlugs
      .map((slug, exIdx) => {
        const found = catalogBySlug.get(slug);
        if (!found) return null;
        const tier = (found.tier as ExerciseTier) || 2;
        const params = getRecommendedExerciseParams(goal, tier);
        return {
          exerciseId: found.id,
          orderIndex: exIdx + 1,
          targetSets: params.targetSets,
          targetRepsMin: params.targetRepsMin,
          targetRepsMax: params.targetRepsMax,
          restSeconds: params.restSeconds,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null),
  }));
}
