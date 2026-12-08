export const MUSCLE_LABELS: Record<string, string> = {
  CHEST: 'Pecho',
  BACK: 'Espalda',
  QUADS: 'Cuádriceps',
  HAMSTRINGS: 'Isquios / Femoral',
  GLUTES: 'Glúteos',
  SHOULDERS: 'Hombros',
  BICEPS: 'Bíceps',
  TRICEPS: 'Tríceps',
  CALVES: 'Gemelos',
  CORE: 'Abdomen / Core',
};

export const MUSCLE_COLORS: Record<string, string> = {
  CHEST: '#ef4444',
  BACK: '#3b82f6',
  QUADS: '#f59e0b',
  HAMSTRINGS: '#8b5cf6',
  GLUTES: '#ec4899',
  SHOULDERS: '#06b6d4',
  BICEPS: '#10b981',
  TRICEPS: '#f97316',
  CALVES: '#84cc16',
  CORE: '#a855f7',
};

export function getMuscleLabel(group?: string | null): string {
  if (!group) return '';
  return MUSCLE_LABELS[group] ?? group;
}
