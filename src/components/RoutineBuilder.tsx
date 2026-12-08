'use client';

import { useState } from 'react';
import { Plus, Trash2, Sparkles } from 'lucide-react';
import {
  ExerciseTier,
  getRecommendedExerciseParams,
  TRAINING_GOAL_PRESETS,
  TrainingGoalType,
} from '@/domain';
import { getMuscleLabel, MUSCLE_COLORS, MUSCLE_LABELS } from '@/lib/muscleLabels';

export interface CatalogExerciseOption {
  id: string;
  name: string;
  muscleGroup: string;
  antagonistGroup?: string | null;
  tier: number;
}

export interface RoutineExerciseDraft {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  antagonistGroup?: string | null;
  tier: ExerciseTier;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
}

interface RoutineBuilderProps {
  userId: string;
  trainingGoal: TrainingGoalType;
  catalog: CatalogExerciseOption[];
  initialRoutine?: {
    id: string;
    name: string;
    description: string | null;
    exercises: RoutineExerciseDraft[];
  } | null;
  onSaved: () => void;
  onCancel: () => void;
}

export function RoutineBuilder({
  userId,
  trainingGoal,
  catalog,
  initialRoutine,
  onSaved,
  onCancel,
}: RoutineBuilderProps) {
  const isEdit = Boolean(initialRoutine);
  const [name, setName] = useState(initialRoutine?.name ?? '');
  const [description, setDescription] = useState(
    initialRoutine?.description ?? ''
  );
  const [items, setItems] = useState<RoutineExerciseDraft[]>(
    initialRoutine?.exercises ?? []
  );
  const [selectedExId, setSelectedExId] = useState(catalog[0]?.id ?? '');
  const [localCatalog, setLocalCatalog] =
    useState<CatalogExerciseOption[]>(catalog);
  const [showNewEx, setShowNewEx] = useState(false);
  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState('CHEST');
  const [newExTier, setNewExTier] = useState<ExerciseTier>(2);
  const [equipmentList, setEquipmentList] = useState<{ id: string; name: string }[]>([]);
  const [newExEquipmentId, setNewExEquipmentId] = useState('');
  const [newExSubstituteId, setNewExSubstituteId] = useState('');
  const [creatingEx, setCreatingEx] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goalInfo = TRAINING_GOAL_PRESETS[trainingGoal];

  const loadEquipmentForNewEx = async () => {
    setShowNewEx((v) => !v);
    if (equipmentList.length === 0) {
      const res = await fetch('/api/exercises', { cache: 'no-store' });
      const data = await res.json();
      setEquipmentList(data.equipment ?? []);
    }
  };

  const handleCreateCustomExercise = async () => {
    if (!newExName.trim() || creatingEx) return;
    setCreatingEx(true);
    try {
      const res = await fetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newExName,
          muscleGroup: newExMuscle,
          tier: newExTier,
          equipmentIds: newExEquipmentId ? [newExEquipmentId] : [],
          substituteExerciseId: newExSubstituteId || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.exercise) {
        setLocalCatalog((prev) => [...prev, data.exercise]);
        setSelectedExId(data.exercise.id);
        setNewExName('');
        setNewExEquipmentId('');
        setNewExSubstituteId('');
        setShowNewEx(false);
      }
    } finally {
      setCreatingEx(false);
    }
  };

  const addExercise = () => {
    const ex = localCatalog.find((c) => c.id === selectedExId);
    if (!ex) return;
    const tier = (ex.tier as ExerciseTier) || 2;
    const rec = getRecommendedExerciseParams(trainingGoal, tier);
    setItems((prev) => [
      ...prev,
      {
        exerciseId: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        antagonistGroup: ex.antagonistGroup,
        tier,
        targetSets: rec.targetSets,
        targetRepsMin: rec.targetRepsMin,
        targetRepsMax: rec.targetRepsMax,
        restSeconds: rec.restSeconds,
      },
    ]);
  };

  const applyGoalToAll = () => {
    setItems((prev) =>
      prev.map((item) => {
        const rec = getRecommendedExerciseParams(trainingGoal, item.tier);
        return {
          ...item,
          targetSets: rec.targetSets,
          targetRepsMin: rec.targetRepsMin,
          targetRepsMax: rec.targetRepsMax,
          restSeconds: rec.restSeconds,
        };
      })
    );
  };

  const updateItem = (
    idx: number,
    patch: Partial<RoutineExerciseDraft>
  ) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleSave = async () => {
    if (!name.trim() || items.length === 0) {
      setError('Ingresa un nombre y al menos 1 ejercicio.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const url = isEdit
        ? `/api/routines/${initialRoutine!.id}`
        : '/api/routines';
      const method = isEdit ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          name,
          description,
          exercises: items.map((i) => ({
            exerciseId: i.exerciseId,
            targetSets: i.targetSets,
            targetRepsMin: i.targetRepsMin,
            targetRepsMax: i.targetRepsMax,
            restSeconds: i.restSeconds,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se pudo guardar.');
        return;
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-white">
          {isEdit ? 'Editar Rutina' : 'Nueva Rutina'}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-zinc-400 hover:text-white"
        >
          Cancelar
        </button>
      </div>

      <div className="space-y-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre (Ej. Empuje / Glúteo Fuerza)"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descripción breve (opcional)"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Agregar ejercicio del catálogo
          </p>
          <button
            type="button"
            onClick={loadEquipmentForNewEx}
            className="text-[11px] font-semibold text-blue-400 hover:underline"
          >
            {showNewEx ? 'Cerrar' : '+ Crear nuevo'}
          </button>
        </div>

        {showNewEx && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-2.5 space-y-2">
            <input
              type="text"
              value={newExName}
              onChange={(e) => setNewExName(e.target.value)}
              placeholder="Nombre del ejercicio (Ej. Elevación de Gemelos)"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={newExMuscle}
                onChange={(e) => setNewExMuscle(e.target.value)}
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-white"
              >
                {Object.entries(MUSCLE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={newExTier}
                onChange={(e) =>
                  setNewExTier(Number(e.target.value) as ExerciseTier)
                }
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-white"
              >
                <option value={1}>Tier 1 (Compuesto)</option>
                <option value={2}>Tier 2 (Multiarticular)</option>
                <option value={3}>Tier 3 (Aislamiento)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={newExEquipmentId}
                onChange={(e) => setNewExEquipmentId(e.target.value)}
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-white"
              >
                <option value="">Equipo requerido (opc.)</option>
                {equipmentList.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.name}
                  </option>
                ))}
              </select>
              <select
                value={newExSubstituteId}
                onChange={(e) => setNewExSubstituteId(e.target.value)}
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-white"
              >
                <option value="">Sustituto (opc.)</option>
                {localCatalog.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={creatingEx || !newExName.trim()}
              onClick={handleCreateCustomExercise}
              className="w-full rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white disabled:opacity-40"
            >
              {creatingEx ? 'Creando...' : 'Guardar en Catálogo'}
            </button>
          </div>
        )}

        <div className="flex gap-2">
          <select
            value={selectedExId}
            onChange={(e) => setSelectedExId(e.target.value)}
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs text-white"
          >
            {localCatalog.map((ex) => (
              <option key={ex.id} value={ex.id}>
                [T{ex.tier} • {getMuscleLabel(ex.muscleGroup)}] {ex.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addExercise}
            className="flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Añadir
          </button>
        </div>
      </div>

      {items.length > 0 && (
        <div className="space-y-2">
          {/* Mapa muscular de la rutina */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Músculos trabajados en esta rutina
            </p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(
                items.reduce<Record<string, number>>((acc, it) => {
                  acc[it.muscleGroup] = (acc[it.muscleGroup] ?? 0) + it.targetSets;
                  return acc;
                }, {})
              ).map(([mg, setsCount]) => (
                <span
                  key={mg}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-200"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: MUSCLE_COLORS[mg] ?? '#3b82f6' }}
                  />
                  {getMuscleLabel(mg)}: {setsCount} series
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={applyGoalToAll}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-950/20 py-2 text-xs font-medium text-amber-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ajustar series/reps para objetivo: {goalInfo.label}
          </button>

          {items.map((item, idx) => (
            <div
              key={`${item.exerciseId}-${idx}`}
              className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-white">
                    {idx + 1}. {item.name}{' '}
                    <span className="text-zinc-400">(T{item.tier})</span>
                  </span>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1">
                    <span
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                      style={{
                        backgroundColor: `${MUSCLE_COLORS[item.muscleGroup] ?? '#3b82f6'}33`,
                      }}
                    >
                      Principal: {getMuscleLabel(item.muscleGroup)}
                    </span>
                    {item.antagonistGroup && (
                      <span className="text-[10px] text-zinc-400">
                        • Antagonista: {getMuscleLabel(item.antagonistGroup)}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                <div>
                  <label className="text-zinc-500">Series</label>
                  <input
                    type="number"
                    value={item.targetSets}
                    onChange={(e) =>
                      updateItem(idx, { targetSets: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-center text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-500">Min reps</label>
                  <input
                    type="number"
                    value={item.targetRepsMin}
                    onChange={(e) =>
                      updateItem(idx, { targetRepsMin: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-center text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-500">Max reps</label>
                  <input
                    type="number"
                    value={item.targetRepsMax}
                    onChange={(e) =>
                      updateItem(idx, { targetRepsMax: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-center text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-500">Desc (s)</label>
                  <input
                    type="number"
                    step="15"
                    value={item.restSeconds}
                    onChange={(e) =>
                      updateItem(idx, { restSeconds: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-center text-white"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}

      <button
        type="button"
        disabled={saving}
        onClick={handleSave}
        className="w-full rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {saving ? 'Guardando...' : 'Guardar Rutina'}
      </button>
    </div>
  );
}
