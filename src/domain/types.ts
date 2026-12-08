export type MuscleGroup =
  | 'CHEST'
  | 'BACK'
  | 'QUADS'
  | 'HAMSTRINGS'
  | 'GLUTES'
  | 'SHOULDERS'
  | 'BICEPS'
  | 'TRICEPS'
  | 'CALVES'
  | 'CORE';

export type ExerciseTier = 1 | 2 | 3;

export interface ExerciseCatalogItem {
  id: string;
  name: string;
  slug: string;
  muscleGroup: MuscleGroup;
  antagonistGroup: MuscleGroup | null;
  tier: ExerciseTier;
  mediaUrl: string | null;
  biomechanicsNotes: string[];
  requiresWarmup: boolean;
  requiredEquipmentIds: string[];
}

export interface SubstitutionRule {
  sourceExerciseId: string;
  substituteExerciseId: string;
  priority: number; // 1 = mayor prioridad
}

export interface RoutineExerciseInput {
  exerciseId: string;
  orderIndex: number;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
  tierOverride?: ExerciseTier | null;
  warmupOverride?: boolean | null;
}

export interface UserBaseline {
  exerciseId: string;
  estimated1rm: number;
  bestCalculated1rm: number;
  lastWeight?: number | null;
  lastReps?: number | null;
}

export interface PlannedSet {
  setNumber: number;
  isWarmup: boolean;
  targetWeight: number | null;
  targetReps: number | null;
  targetRepsMax?: number | null;
}

export interface PlannedExercise {
  orderIndex: number;
  exercise: ExerciseCatalogItem;
  originalExerciseId: string | null;
  wasSubstituted: boolean;
  substitutionReason: string | null;
  tier: ExerciseTier;
  requiresWarmup: boolean;
  plannedSets: number;
  plannedRestSeconds: number;
  supersetGroup: number | null;
  wasTimeAdjusted: boolean;
  timeAdjustmentNotes: string[];
  baseline: UserBaseline | null;
  sets: PlannedSet[];
}

export interface BuildSessionPlanInput {
  routineExercises: RoutineExerciseInput[];
  catalogById: Map<string, ExerciseCatalogItem>;
  substitutionsBySourceId: Map<string, SubstitutionRule[]>;
  operationalGymEquipmentIds: Set<string>;
  baselinesByExerciseId: Map<string, UserBaseline>;
  availableMinutes?: number | null;
}

export interface SessionPlan {
  exercises: PlannedExercise[];
  estimatedDurationMinutes: number;
  availableMinutes: number | null;
  fitsAvailableTime: boolean;
  appliedAdjustments: string[];
}

export interface SetLogInput {
  exerciseId: string;
  isWarmup: boolean;
  completed: boolean;
  actualWeight: number | null;
  actualReps: number | null;
  rpe: number | null; // 1 - 10
}

export interface SessionScoreInput {
  sets: SetLogInput[];
  baselinesByExerciseId: Map<string, UserBaseline>;
  routineCompleted: boolean;
  hasRequiredWarmups: boolean;
}

export interface SessionScoreResult {
  sessionScore: number;
  consistencyScore: number;
  intensityScore: number;
  prBonusScore: number;
  warmupCompliance: boolean;
  prCount: number;
  prExerciseIds: string[];
}
