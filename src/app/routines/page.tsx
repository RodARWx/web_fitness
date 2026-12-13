'use client';

import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Sparkles } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import {
  CatalogExerciseOption,
  RoutineBuilder,
} from '@/components/RoutineBuilder';
import {
  ExerciseTier,
  TRAINING_GOAL_PRESETS,
  TRAINING_SPLITS,
  TrainingGoalType,
  TrainingSplitType,
} from '@/domain';
import { invalidateCache, useCachedFetch } from '@/lib/clientCache';
import { getProfileTheme } from '@/lib/theme';
import { getMuscleLabel, MUSCLE_COLORS } from '@/lib/muscleLabels';

interface UserSummary {
  id: string;
  name: string;
  accentColor: string;
  themePreset: string;
  trainingGoal: TrainingGoalType;
  trainingSplit?: string;
}

interface RoutineData {
  id: string;
  name: string;
  description: string | null;
  exercises: {
    exerciseId: string;
    targetSets: number;
    targetRepsMin: number;
    targetRepsMax: number;
    restSeconds: number;
    exercise: { id: string; name: string; muscleGroup: string; tier: number };
  }[];
}

export default function RoutinesPage() {
  const { data: authData } = useCachedFetch<{
    activeUser?: { id: string } | null;
    profiles?: UserSummary[];
  }>('/api/auth/me', { staleTimeMs: 30_000 });
  const { data: exData } = useCachedFetch<{
    exercises?: CatalogExerciseOption[];
  }>('/api/exercises', { staleTimeMs: 5 * 60_000 });

  const users = authData?.profiles ?? [];
  const catalog = exData?.exercises ?? [];
  const [selectedUserId, setSelectedUserId] = useState(
    () => authData?.activeUser?.id ?? authData?.profiles?.[0]?.id ?? ''
  );

  useEffect(() => {
    if (!selectedUserId && users.length > 0) {
      setSelectedUserId(authData?.activeUser?.id ?? users[0]?.id ?? '');
    }
  }, [authData, users, selectedUserId]);

  const { data: routinesData, refresh: refreshRoutines } = useCachedFetch<{
    routines?: RoutineData[];
  }>(selectedUserId ? `/api/routines?userId=${selectedUserId}` : null);

  const routines = routinesData?.routines ?? [];
  const loadRoutines = async () => {
    invalidateCache('/api/checkin/options');
    invalidateCache('/api/together/options');
    invalidateCache('plan:');
    await refreshRoutines();
  };

  const [showBuilder, setShowBuilder] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<RoutineData | null>(
    null
  );
  const [selectedSplit, setSelectedSplit] =
    useState<TrainingSplitType>('UPPER_LOWER');
  const [generatingSplit, setGeneratingSplit] = useState(false);

  const activeUser = users.find((u) => u.id === selectedUserId);
  const theme = getProfileTheme(activeUser?.themePreset, activeUser?.accentColor);

  const handleArchive = async (id: string) => {
    await fetch(`/api/routines/${id}`, { method: 'DELETE' });
    void loadRoutines();
  };

  const handleGenerateSplit = async () => {
    if (!activeUser || generatingSplit) return;
    setGeneratingSplit(true);
    try {
      const res = await fetch('/api/routines/generate-split', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: activeUser.id,
          split: selectedSplit,
          goal: activeUser.trainingGoal,
          replaceExisting: true,
        }),
      });
      if (res.ok) {
        await loadRoutines();
      }
    } finally {
      setGeneratingSplit(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: theme.bgHex }}>
      <div className="mx-auto w-full max-w-md space-y-5 px-4 pb-36 pt-6 md:max-w-3xl md:pb-12 md:pt-24 lg:max-w-5xl">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Rutinas Personalizadas
            </p>
            <h1 className="text-2xl font-bold text-white">Armar Rutina</h1>
          </div>
          {!showBuilder && !editingRoutine && activeUser && (
            <button
              type="button"
              onClick={() => setShowBuilder(true)}
              className="btn-accent flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              <Plus className="h-4 w-4" />
              Nueva
            </button>
          )}
        </header>

        <div className="grid grid-cols-2 gap-2">
          {users.map((u) => {
            const active = u.id === selectedUserId;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedUserId(u.id);
                  setShowBuilder(false);
                  setEditingRoutine(null);
                }}
                style={{ borderColor: active ? u.accentColor : undefined }}
                className={`rounded-2xl border-2 p-2.5 text-center text-xs transition ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                <p className="text-sm font-bold">{u.name}</p>
                <p className="text-[10px] text-zinc-400">
                  {TRAINING_GOAL_PRESETS[u.trainingGoal]?.label}
                </p>
              </button>
            );
          })}
        </div>

        {/* Generador de Sistema / Split de Entrenamiento */}
        {activeUser && !showBuilder && !editingRoutine && (
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Sistema / Split de Entrenamiento
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                Elige un sistema y generamos los días calibrados para tu objetivo ({TRAINING_GOAL_PRESETS[activeUser.trainingGoal]?.label}).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {Object.values(TRAINING_SPLITS).map((sp) => {
                const isSel = selectedSplit === sp.split;
                return (
                  <button
                    key={sp.split}
                    type="button"
                    onClick={() => setSelectedSplit(sp.split)}
                    className={`rounded-xl border p-2.5 text-left text-xs transition ${
                      isSel
                        ? `${theme.cardBorder} bg-zinc-800 text-white`
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-400'
                    }`}
                  >
                    <p className="font-bold">{sp.label}</p>
                    <p className="text-[10px] text-zinc-400">{sp.daysPerWeek}</p>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-zinc-400">
              {TRAINING_SPLITS[selectedSplit].description}
            </p>

            <button
              type="button"
              disabled={generatingSplit}
              onClick={handleGenerateSplit}
              className="btn-accent w-full rounded-xl py-2.5 text-xs font-bold transition disabled:opacity-50"
            >
              {generatingSplit
                ? 'Generando rutinas...'
                : `Aplicar Split ${TRAINING_SPLITS[selectedSplit].label}`}
            </button>
          </section>
        )}

        {(showBuilder || editingRoutine) && activeUser && (
          <RoutineBuilder
            key={editingRoutine?.id ?? 'new'}
            userId={activeUser.id}
            trainingGoal={activeUser.trainingGoal}
            catalog={catalog}
            initialRoutine={
              editingRoutine
                ? {
                    id: editingRoutine.id,
                    name: editingRoutine.name,
                    description: editingRoutine.description,
                    exercises: editingRoutine.exercises.map((e) => ({
                      exerciseId: e.exercise.id,
                      name: e.exercise.name,
                      muscleGroup: e.exercise.muscleGroup,
                      tier: e.exercise.tier as ExerciseTier,
                      targetSets: e.targetSets,
                      targetRepsMin: e.targetRepsMin,
                      targetRepsMax: e.targetRepsMax,
                      restSeconds: e.restSeconds,
                    })),
                  }
                : null
            }
            onCancel={() => {
              setShowBuilder(false);
              setEditingRoutine(null);
            }}
            onSaved={() => {
              setShowBuilder(false);
              setEditingRoutine(null);
              void loadRoutines();
            }}
          />
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {routines.map((r) => (
            <section
              key={r.id}
              className={`rounded-2xl border p-4 space-y-2.5 ${theme.cardBorder} ${theme.cardBg}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-white">{r.name}</h2>
                  {r.description && (
                    <p className="text-xs text-zinc-400">{r.description}</p>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowBuilder(false);
                      setEditingRoutine(r);
                    }}
                    className="rounded-lg border border-zinc-700 bg-zinc-800 p-1.5 text-zinc-300"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchive(r.id)}
                    className="rounded-lg border border-red-500/30 bg-red-950/30 p-1.5 text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1 text-xs text-zinc-300">
                {r.exercises.map((ex, i) => (
                  <div
                    key={ex.exerciseId + i}
                    className="flex items-center justify-between gap-3 rounded-lg bg-zinc-950/60 px-2.5 py-1.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            MUSCLE_COLORS[ex.exercise.muscleGroup] ?? '#3b82f6',
                        }}
                      />
                      <span>
                        {i + 1}. {ex.exercise.name}
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        ({getMuscleLabel(ex.exercise.muscleGroup)})
                      </span>
                    </div>
                    <span className="text-zinc-400">
                      {ex.targetSets}x{ex.targetRepsMin}-{ex.targetRepsMax}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
