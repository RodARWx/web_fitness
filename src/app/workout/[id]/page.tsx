'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Info,
  CheckCircle2,
  ShieldAlert,
  ArrowLeft,
  Trophy,
  MessageCircle,
  Trash2,
} from 'lucide-react';
import { getProfileTheme } from '@/lib/theme';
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

interface WorkoutData {
  id: string;
  status: string;
  sessionScore?: number;
  prCount?: number;
  notes?: string | null;
  completedAt?: string | null;
  user?: { id: string; name: string; accentColor: string; themePreset?: string };
  gym: { name: string };
  routine: { name: string } | null;
  exercises: WorkoutExerciseData[];
}

interface FinishSummary {
  score: {
    sessionScore: number;
    consistencyScore: number;
    intensityScore: number;
    prBonusScore: number;
    warmupCompliance: boolean;
    prCount: number;
  };
  unlockedAchievements: string[];
}

export default function ActiveWorkoutPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [workout, setWorkout] = useState<WorkoutData | null>(null);
  const [loading, setLoading] = useState(true);
  const [guideExercise, setGuideExercise] =
    useState<WorkoutExerciseData | null>(null);
  const [swapping, setSwapping] = useState(false);

  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerKey, setTimerKey] = useState(0);

  const [finishing, setFinishing] = useState(false);
  const [abandoning, setAbandoning] = useState(false);
  const [notes, setNotes] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);
  const [summary, setSummary] = useState<FinishSummary | null>(null);
  const [unitByEx, setUnitByEx] = useState<Record<string, WeightUnit>>({});
  const [notifying, setNotifying] = useState(false);
  const [notifyToast, setNotifyToast] = useState<{
    text: string;
    whatsappUrl: string | null;
  } | null>(null);

  const handleNotifyPartner = async () => {
    if (!workout || notifying) return;
    setNotifying(true);
    try {
      const currentEx =
        workout.exercises.find((ex) => ex.sets.some((s) => !s.completed)) ??
        workout.exercises[0];
      const res = await fetch('/api/notifications/workout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workoutLogId: workout.id,
          eventType: currentEx ? 'EXERCISE_UPDATE' : 'STARTED',
          currentExerciseName: currentEx?.exercise.name ?? null,
        }),
      });
      const data = await res.json();
      setNotifyToast({
        text:
          data.webPushSentCount > 0
            ? 'Notificación web enviada a su dispositivo.'
            : 'Aviso enviado al Dashboard de tu pareja.',
        whatsappUrl: data.whatsappUrl ?? null,
      });
    } finally {
      setNotifying(false);
    }
  };

  const loadWorkout = useCallback(async () => {
    try {
      const res = await fetch(`/api/workout/${id}`, { cache: 'no-store' });
      if (res.status === 401) {
        router.push('/');
        return;
      }
      const data = await res.json();
      if (data.workout) {
        setWorkout(data.workout);
        setNotes(data.workout.notes ?? '');
        cacheWorkoutSnapshot(id, data.workout);
      }
    } catch {
      const cached = getCachedWorkoutSnapshot<WorkoutData>(id);
      if (cached) {
        setWorkout(cached);
        setNotes(cached.notes ?? '');
      }
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    void loadWorkout();
  }, [loadWorkout]);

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
    // Actualización optimista inmediata (funciona incluso sin señal)
    setWorkout((prev) => {
      if (!prev) return prev;
      const next: WorkoutData = {
        ...prev,
        exercises: prev.exercises.map((ex) => ({
          ...ex,
          sets: ex.sets.map((s) =>
            s.id === setId ? { ...s, ...payload } : s
          ),
        })),
      };
      cacheWorkoutSnapshot(id, next);
      return next;
    });

    if (payload.completed) {
      setTimerSeconds(restSeconds);
      setTimerKey((k) => k + 1);
    }

    const res = await sendWithOfflineSupport(`/api/workout/${id}/set`, 'PATCH', {
      setId,
      ...payload,
    });
    if (res.ok && !res.queuedOffline) {
      await loadWorkout();
    }
  };

  const handleSwapExercise = async (newExerciseId: string) => {
    if (!guideExercise) return;
    setSwapping(true);
    try {
      const res = await fetch(`/api/workout/${id}/swap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workoutExerciseId: guideExercise.id,
          newExerciseId,
        }),
      });
      if (res.ok) {
        setGuideExercise(null);
        await loadWorkout();
      }
    } finally {
      setSwapping(false);
    }
  };

  const handleFinish = async () => {
    setFinishing(true);
    try {
      const res = await fetch(`/api/workout/${id}/finish`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setSummary(data);
      }
    } finally {
      setFinishing(false);
    }
  };

  const handleAbandon = async () => {
    if (abandoning) return;
    setAbandoning(true);
    try {
      const res = await fetch(`/api/workout/${id}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/solo');
      }
    } finally {
      setAbandoning(false);
    }
  };

  const handleSaveNotes = async () => {
    const res = await sendWithOfflineSupport(`/api/workout/${id}`, 'PATCH', {
      notes,
    });
    if (res.ok) {
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 2000);
    }
  };

  if (loading || !workout) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
        Cargando sesión...
      </div>
    );
  }

  const theme = getProfileTheme(workout.user?.themePreset, workout.user?.accentColor);
  const isCompleted = workout.status === 'COMPLETED';

  return (
    <div className="min-h-screen" style={{ backgroundColor: theme.bgHex }}>
    <div className="mx-auto w-full max-w-md px-4 pb-36 pt-5 md:max-w-3xl lg:max-w-4xl">
      <header className="mb-5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => router.push(isCompleted ? '/' : '/solo')}
          className="flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {isCompleted ? 'Dashboard' : 'Check-in'}
        </button>

        {!isCompleted ? (
          <button
            type="button"
            disabled={notifying}
            onClick={handleNotifyPartner}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 active:bg-emerald-950/60"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            {notifying ? 'Enviando...' : 'Avisar pareja'}
          </button>
        ) : (
          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
            {workout.sessionScore ?? 0} pts • {workout.prCount ?? 0} PR
          </span>
        )}

        <div className="text-right">
          <p className="text-xs font-semibold text-white">
            {workout.routine?.name ?? 'Entrenamiento'}
          </p>
          <p className="text-[11px] text-zinc-400">{workout.gym.name}</p>
        </div>
      </header>

      {notifyToast && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">
          <span>{notifyToast.text}</span>
          <div className="flex items-center gap-2">
            {notifyToast.whatsappUrl && (
              <a
                href={notifyToast.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => setNotifyToast(null)}
              className="text-zinc-400"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {workout.exercises.map((ex) => {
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
                    className="flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-blue-300 active:bg-zinc-700"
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
                    Completa las series de aproximación para desbloquear las
                    series efectivas.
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

      {/* Notas de la sesión */}
      <section className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Notas de la sesión
          </label>
          {notesSaved && (
            <span className="text-[11px] text-emerald-400">Guardado ✓</span>
          )}
        </div>
        <textarea
          rows={2}
          disabled={isCompleted}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ej. Buena energía hoy, subí peso en el último set..."
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none disabled:opacity-70"
        />
        {!isCompleted && (
          <button
            type="button"
            onClick={handleSaveNotes}
            className="rounded-lg bg-zinc-800 px-3 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
          >
            Guardar nota
          </button>
        )}
      </section>

      {!isCompleted && (
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={finishing}
            onClick={handleFinish}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 text-base font-bold text-white shadow-lg shadow-emerald-600/20 active:bg-emerald-500 disabled:opacity-50"
          >
            <CheckCircle2 className="h-5 w-5" />
            {finishing ? 'Calculando puntuación...' : 'Finalizar Entrenamiento'}
          </button>

          <button
            type="button"
            disabled={abandoning}
            onClick={handleAbandon}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-950/20 py-2.5 text-xs font-semibold text-red-300 active:bg-red-950/40 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {abandoning ? 'Cancelando...' : 'Descartar sesión en curso'}
          </button>
        </div>
      )}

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

      {summary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-3xl border border-zinc-800 bg-zinc-950 p-6 text-center">
            <Trophy className="mx-auto h-12 w-12 text-amber-400" />
            <h2 className="mt-3 text-xl font-bold text-white">
              ¡Sesión Completada!
            </h2>
            <p className="mt-1 text-3xl font-extrabold text-emerald-400">
              {summary.score.sessionScore} pts
            </p>

            <div className="mt-4 space-y-1.5 rounded-2xl bg-zinc-900 p-3.5 text-left text-xs text-zinc-300">
              <div className="flex justify-between">
                <span>Consistencia & Aproximaciones:</span>
                <span className="font-bold text-white">
                  +{summary.score.consistencyScore}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Intensidad Relativa (% 1RM × RPE):</span>
                <span className="font-bold text-white">
                  +{summary.score.intensityScore}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Bono PRs ({summary.score.prCount}):</span>
                <span className="font-bold text-amber-400">
                  +{summary.score.prBonusScore}
                </span>
              </div>
            </div>

            {summary.unlockedAchievements.length > 0 && (
              <div className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-950/25 p-3 text-xs text-amber-200">
                <p className="font-bold text-amber-300">
                  ¡Logros desbloqueados!
                </p>
                {summary.unlockedAchievements.map((a, i) => (
                  <p key={i} className="mt-1">
                    {a}
                  </p>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="mt-5 w-full rounded-2xl bg-blue-600 py-3 text-sm font-bold text-white"
            >
              Ver Duelo Semanal →
            </button>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
    </div>
  );
}
