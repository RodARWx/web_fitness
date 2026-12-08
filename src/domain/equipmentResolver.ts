import { ExerciseCatalogItem, SubstitutionRule } from './types';

export interface EquipmentResolutionResult {
  resolved: ExerciseCatalogItem;
  originalExerciseId: string | null;
  wasSubstituted: boolean;
  reason: string | null;
}

/**
 * Verifica si todo el equipamiento requerido por un ejercicio está operativo en el gimnasio.
 */
export function hasRequiredEquipment(
  requiredEquipmentIds: string[],
  operationalGymEquipmentIds: Set<string>
): boolean {
  return requiredEquipmentIds.every((eqId) => operationalGymEquipmentIds.has(eqId));
}

/**
 * Resuelve qué ejercicio debe ejecutarse en el gimnasio seleccionado.
 * Si falta algún equipo o está fuera de servicio, busca en `exercise_substitutions`
 * el reemplazo de mayor prioridad (menor número) cuyo equipo sí esté operativo.
 */
export function resolveExerciseForGym(
  sourceExercise: ExerciseCatalogItem,
  substitutions: SubstitutionRule[],
  operationalGymEquipmentIds: Set<string>,
  catalogById: Map<string, ExerciseCatalogItem>
): EquipmentResolutionResult {
  if (hasRequiredEquipment(sourceExercise.requiredEquipmentIds, operationalGymEquipmentIds)) {
    return {
      resolved: sourceExercise,
      originalExerciseId: null,
      wasSubstituted: false,
      reason: null,
    };
  }

  const orderedSubstitutions = [...substitutions].sort((a, b) => a.priority - b.priority);

  for (const rule of orderedSubstitutions) {
    const candidate = catalogById.get(rule.substituteExerciseId);
    if (!candidate) continue;

    if (hasRequiredEquipment(candidate.requiredEquipmentIds, operationalGymEquipmentIds)) {
      return {
        resolved: candidate,
        originalExerciseId: sourceExercise.id,
        wasSubstituted: true,
        reason: `Equipo no disponible para "${sourceExercise.name}". Sustituido automáticamente por "${candidate.name}".`,
      };
    }
  }

  // Fallback seguro si ningún sustituto tiene equipo disponible
  return {
    resolved: sourceExercise,
    originalExerciseId: null,
    wasSubstituted: false,
    reason: `Advertencia: falta equipo para "${sourceExercise.name}" y no hay sustituto operativo en este gimnasio.`,
  };
}

/**
 * Devuelve las alternativas operativas disponibles para el botón "Alternativa rápida"
 * cuando una máquina está ocupada durante la sesión.
 */
export function getQuickAlternatives(
  currentExerciseId: string,
  substitutionsBySourceId: Map<string, SubstitutionRule[]>,
  operationalGymEquipmentIds: Set<string>,
  catalogById: Map<string, ExerciseCatalogItem>
): ExerciseCatalogItem[] {
  const rules = substitutionsBySourceId.get(currentExerciseId) ?? [];
  return [...rules]
    .sort((a, b) => a.priority - b.priority)
    .map((rule) => catalogById.get(rule.substituteExerciseId))
    .filter((ex): ex is ExerciseCatalogItem => Boolean(ex))
    .filter((ex) => hasRequiredEquipment(ex.requiredEquipmentIds, operationalGymEquipmentIds));
}
