'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Info,
  CheckCircle2,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import {
  ExerciseGuideModal,
  QuickAlternativeOption,
} from '@/components/ExerciseGuideModal';
import { RestTimer } from '@/components/RestTimer';
import { WorkoutSetItem, WorkoutSetRow } from '@/components/WorkoutSetRow';
import { calculatePlatesPerSide, WeightUnit } from '@/lib/weightUnits';
import {
  cacheWorkoutSnapshot,
  getCachedWorkoutSnapshot,
  sendWithOfflineSupport,
} from '@/lib/offlineQueue';

interface WorkoutExerciseData {
  id: string;
  orderIndex: number;
  tier: number;
  plannedRestSeconds: number;
  supersetGroup: number | null;
  exercise: {
    id: string;
    name: string;
    muscleGroup: string;
    mediaUrl: string | null;
    biomechanicsNotes: string[];
    requiresWarmup: boolean;
  };
  originalExercise: { id: string; name: string } | null;
  sets: WorkoutSetItem[];
  quickAlternatives: QuickAlternativeOption[];
}

interface PartnerWorkout {
  id: string;
  user: { id: string; name: string; accentColor: string };
  gym: { name: string };
  routine: { name: string } | null;
  exercises: WorkoutExerciseData[];
}

interface PartnerSummary {
  userName: string;
  accentColor: string;
  sessionScore: number;
  prCount: number;
  unlockedAchievements: string[];
}

function TogetherWorkoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const idsParam = searchParams.get('ids') ?? '';
  const workoutIds = idsParam.split(',').filter(Boolean);

  const [workouts, setWorkouts] = useState<PartnerWorkout[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const [guideExercise, setGuideExercise] =
    useState<WorkoutExerciseData | null>(null);
  const [swapping, setSwapping] = useState(false);

  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerKey, setTimerKey] = useState(0);

  const [finishing, setFinishing] = useState(false);
  const [summaries, setSummaries] = useState<PartnerSummary[] | null>(null);
  const [unitByEx, setUnitByEx] = useState<Record<string, WeightUnit>>({});

  const loadAll = useCallback(async () => {
    if (workoutIds.length === 0) {
      setLoading(false);
      return;
    }
    try {
      const results = await Promise.all(
        workoutIds.map((wid) =>
          fetch(`/api/workout/${wid}`, { cache: 'no-store' }).then((r) =>
            r.json()
          )
        )
      );
      const list: PartnerWorkout[] = results
        .map((r) => r.workout)
        .filter(Boolean);
      setWorkouts(list);
      list.forEach((w) => cacheWorkoutSnapshot(w.id, w));
    } catch {
      const cached = workoutIds
        .map((wid) => getCachedWorkoutSnapshot<PartnerWorkout>(wid))
        .filter((w): w is PartnerWorkout => Boolean(w));
      if (cached.length > 0) setWorkouts(cached);
    } finally {
      setLoading(false);
    }
  }, [idsParam]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const activeWorkout = workouts[activeIndex];

  const handleSaveSet = async (
    setId: string,
    payload: {
      actualWeight: number | null;
      actualReps: number | null;
      rpe: number | null;
      completed: boolean;
    },
    restSeconds: number
  ) => {
    if (!activeWorkout) return;
    const targetId = activeWorkout.id;

    setWorkouts((prev) =>
      prev.map((w) => {
        if (w.id !== targetId) return w;
        const updated: PartnerWorkout = {
          ...w,
          exercises: w.exercises.map((ex) => ({
            ...ex,
            sets: ex.sets.map((s) =>
              s.id === setId ? { ...s, ...payload } : s
            ),
          })),
        };
        cacheWorkoutSnapshot(targetId, updated);
        return updated;
      })
    );

    if (payload.completed) {
      setTimerSeconds(restSeconds);
      setTimerKey((k) => k + 1);
    }

    const res = await sendWithOfflineSupport(
      `/api/workout/${targetId}/set`,
      'PATCH',
      { setId, ...payload }
    );
    if (res.ok && !res.queuedOffline) {
      await loadAll();
    }
  };

  const handleSwapExercise = async (newExerciseId: string) => {
    if (!guideExercise || !activeWorkout) return;
    setSwapping(true);
    try {
      const res = await fetch(`/api/workout/${activeWorkout.id}/swap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workoutExerciseId: guideExercise.id,
          newExerciseId,
        }),
      });
      if (res.ok) {
        setGuideExercise(null);
        await loadAll();
      }
    } finally {
      setSwapping(false);
    }
  };

  const handleFinishBoth = async () => {
    setFinishing(true);
    try {
      const results = await Promise.all(
        workouts.map(async (w) => {
          const res = await fetch(`/api/workout/${w.id}/finish`, {
            method: 'POST',
          });
          const data = await res.json();
          return {
            userName: w.user.name,
            accentColor: w.user.accentColor,
            sessionScore: data.score?.sessionScore ?? 0,
            prCount: data.score?.prCount ?? 0,
            unlockedAchievements: data.unlockedAchievements ?? [],
          };
        })
      );
      setSummaries(results);
    } finally {
      setFinishing(false);
    }
  };

  if (loading || !activeWorkout) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
        Cargando sesión en pareja...
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-36 pt-5 md:max-w-3xl lg:max-w-5xl">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-pink-400">
            <Users className="h-3.5 w-3.5" />
            Entrenando Juntos
          </p>
          <p className="text-xs text-zinc-400">{activeWorkout.gym.name}</p>
        </div>
        <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300">
          {activeWorkout.routine?.name}
        </span>
      </header>

      {/* Selector de pestaña Rod / Domenica */}
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-zinc-900 p-1.5">
        {workouts.map((w, idx) => {
          const totalSets = w.exercises.reduce(
            (acc, ex) => acc + ex.sets.length,
            0
          );
          const doneSets = w.exercises.reduce(
            (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
            0
          );
          const isActive = idx === activeIndex;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              style={{
                borderColor: isActive ? w.user.accentColor : 'transparent',
              }}
              className={`rounded-xl border-2 px-3 py-2 text-center transition ${
                isActive ? 'bg-zinc-950 text-white' : 'text-zinc-400'
              }`}
            >
              <p className="text-sm font-bold">{w.user.name}</p>
              <p className="text-[11px] text-zinc-400">
                {doneSets}/{totalSets} series
              </p>
            </button>
          );
        })}
      </div>

      {/* Ejercicios del perfil activo */}
      <div className="space-y-4">
        {activeWorkout.exercises.map((ex) => {
          const warmupSets = ex.sets.filter((s) => s.isWarmup);
          const allWarmupsDone =
            warmupSets.length === 0 || warmupSets.every((s) => s.completed);
          const unit: WeightUnit = unitByEx[ex.id] ?? 'kg';
          const firstWorkingWeight =
            ex.sets.find((s) => !s.isWarmup)?.targetWeight ?? null;
          const platesHint =
            ex.tier === 1
              ? calculatePlatesPerSide(firstWorkingWeight, unit)
              : null;

          return (
            <section
              key={ex.id}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200">
                      Tier {ex.tier}
                    </span>
                    {ex.supersetGroup && (
                      <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                        Biserie #{ex.supersetGroup}
                      </span>
                    )}
                    {ex.originalExercise && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        Sustituto de {ex.originalExercise.name}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 text-base font-bold text-white">
                    {ex.exercise.name}
                  </h2>
                  {platesHint && (
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      Discos: {platesHint}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setUnitByEx((prev) => ({
                        ...prev,
                        [ex.id]: unit === 'kg' ? 'lb' : 'kg',
                      }))
                    }
                    className="rounded-xl border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] font-bold uppercase text-zinc-200"
                    title="Cambiar entre kg y lb"
                  >
                    {unit}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuideExercise(ex)}
                    className="flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-blue-300"
                  >
                    <Info className="h-3.5 w-3.5" />
                    Técnica
                  </button>
                </div>
              </div>

              {!allWarmupsDone && (
                <div className="mb-2.5 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-950/25 px-3 py-2 text-xs text-amber-200">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    Completa las series de aproximación primero.
                  </span>
                </div>
              )}

              <div className="mb-1.5 grid grid-cols-12 gap-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <span className="col-span-2">Serie</span>
                <span className="col-span-3 text-center">Peso ({unit})</span>
                <span className="col-span-3 text-center">Reps</span>
                <span className="col-span-2 text-center">RPE</span>
                <span className="col-span-2 text-right">OK</span>
              </div>

              <div className="space-y-2">
                {ex.sets.map((s) => (
                  <WorkoutSetRow
                    key={s.id}
                    set={s}
                    unit={unit}
                    lockedByWarmup={!s.isWarmup && !allWarmupsDone}
                    onSaveSet={(setId, payload) =>
                      handleSaveSet(setId, payload, ex.plannedRestSeconds)
                    }
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <button
        type="button"
        disabled={finishing}
        onClick={handleFinishBoth}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 text-base font-bold text-white shadow-lg active:bg-emerald-500 disabled:opacity-50"
      >
        <CheckCircle2 className="h-5 w-5" />
        {finishing ? 'Calculando duelo...' : 'Finalizar Entrenamiento Juntos'}
      </button>

      {timerSeconds !== null && (
        <RestTimer
          initialSeconds={timerSeconds}
          triggerKey={timerKey}
          onClose={() => setTimerSeconds(null)}
        />
      )}

      {guideExercise && (
        <ExerciseGuideModal
          isOpen={Boolean(guideExercise)}
          onClose={() => setGuideExercise(null)}
          exerciseName={guideExercise.exercise.name}
          mediaUrl={guideExercise.exercise.mediaUrl}
          biomechanicsNotes={guideExercise.exercise.biomechanicsNotes}
          quickAlternatives={guideExercise.quickAlternatives}
          onSelectAlternative={handleSwapExercise}
          swapping={swapping}
        />
      )}

      {summaries && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-3xl border border-zinc-800 bg-zinc-950 p-6 text-center">
            <Trophy className="mx-auto h-12 w-12 text-amber-400" />
            <h2 className="mt-3 text-xl font-bold text-white">
              ¡Duelo del Día Completado!
            </h2>

            <div className="mt-4 space-y-2.5">
              {summaries.map((s, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900 p-3.5 text-left"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="text-sm font-bold"
                      style={{ color: s.accentColor }}
                    >
                      {s.userName}
                    </span>
                    <span className="text-lg font-extrabold text-emerald-400">
                      {s.sessionScore} pts
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    PRs logrados: {s.prCount}
                  </p>
                  {s.unlockedAchievements.length > 0 && (
                    <p className="mt-1 text-xs text-amber-300">
                      Logros: {s.unlockedAchievements.join(', ')}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => router.push('/')}
              className="mt-5 w-full rounded-2xl bg-blue-600 py-3 text-sm font-bold text-white"
            >
              Volver al Dashboard
            </button>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}

export default function TogetherWorkoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
          Cargando...
        </div>
      }
    >
      <TogetherWorkoutContent />
    </Suspense>
  );
}
