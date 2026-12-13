'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  Clock,
  Play,
  RefreshCw,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import type { SessionPlan } from '@/domain';
import {
  getCachedData,
  setCachedData,
  useCachedFetch,
} from '@/lib/clientCache';
import { getProfileTheme } from '@/lib/theme';

interface GymOption {
  id: string;
  name: string;
  address: string | null;
}

interface RoutineOption {
  id: string;
  name: string;
  description: string | null;
  _count: { exercises: number };
}

interface CheckInViewProps {
  userName: string;
  accentColor: string;
  themePreset?: string;
}

export function CheckInView({
  userName,
  accentColor,
  themePreset,
}: CheckInViewProps) {
  const theme = getProfileTheme(themePreset, accentColor);
  const router = useRouter();
  const { data: optionsData, mutate: mutateOptions } = useCachedFetch<{
    gyms?: GymOption[];
    routines?: RoutineOption[];
    activeWorkout?: { id: string } | null;
  }>('/api/checkin/options');

  const gyms = optionsData?.gyms ?? [];
  const routines = optionsData?.routines ?? [];
  const activeWorkoutId = optionsData?.activeWorkout?.id ?? null;

  const [selectedGymId, setSelectedGymId] = useState<string>(
    () => optionsData?.gyms?.[0]?.id ?? ''
  );
  const [selectedRoutineId, setSelectedRoutineId] = useState<string>(
    () => optionsData?.routines?.[0]?.id ?? ''
  );
  const [targetEndTime, setTargetEndTime] = useState<string>('');
  const [previewPlan, setPreviewPlan] = useState<SessionPlan | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!selectedGymId && gyms[0]) setSelectedGymId(gyms[0].id);
    if (!selectedRoutineId && routines[0]) setSelectedRoutineId(routines[0].id);
  }, [gyms, routines, selectedGymId, selectedRoutineId]);

  useEffect(() => {
    if (!selectedGymId || !selectedRoutineId) return;
    const planKey = `plan:${selectedGymId}:${selectedRoutineId}:${targetEndTime}`;
    const cachedPlan = getCachedData<SessionPlan>(planKey);
    if (cachedPlan) {
      setPreviewPlan(cachedPlan);
    } else {
      setLoadingPlan(true);
    }

    let cancelled = false;
    fetch('/api/workout/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gymId: selectedGymId,
        routineId: selectedRoutineId,
        targetEndTime: targetEndTime || null,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data.plan) {
          setCachedData(planKey, data.plan);
          setPreviewPlan(data.plan);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPlan(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedGymId, selectedRoutineId, targetEndTime]);

  const handleStart = async () => {
    if (!selectedGymId || !selectedRoutineId || starting) return;
    setStarting(true);
    try {
      const res = await fetch('/api/workout/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gymId: selectedGymId,
          routineId: selectedRoutineId,
          targetEndTime: targetEndTime || null,
        }),
      });
      const data = await res.json();
      if (data.workoutLogId) {
        router.push(`/workout/${data.workoutLogId}`);
      }
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-5 px-4 pb-28 pt-6 md:max-w-3xl lg:max-w-4xl">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Check-in rápido
          </p>
          <h1 className="text-2xl font-bold text-white">
            Hola, <span style={{ color: accentColor }}>{userName}</span>
          </h1>
        </div>
      </header>

      {activeWorkoutId && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-3.5">
          <button
            type="button"
            onClick={() => router.push(`/workout/${activeWorkoutId}`)}
            className="flex-1 text-left"
          >
            <p className="text-xs font-semibold uppercase text-emerald-400">
              Sesión en curso
            </p>
            <p className="text-sm font-medium text-white">
              Toca para continuar entrenamiento →
            </p>
          </button>
          <button
            type="button"
            onClick={async () => {
              await fetch(`/api/workout/${activeWorkoutId}`, {
                method: 'DELETE',
              });
              mutateOptions((prev) => ({
                ...prev,
                activeWorkout: null,
              }));
            }}
            className="rounded-xl border border-red-500/30 bg-red-950/30 px-2.5 py-1.5 text-[11px] font-semibold text-red-300"
          >
            Descartar
          </button>
        </div>
      )}

      {/* 1. Selección de Gimnasio */}
      <section className="space-y-2">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <MapPin className="h-3.5 w-3.5" />
          1. ¿En qué gimnasio estás?
        </label>
        <div className="grid grid-cols-1 gap-2">
          {gyms.map((gym) => (
            <button
              key={gym.id}
              type="button"
              onClick={() => setSelectedGymId(gym.id)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                selectedGymId === gym.id
                  ? 'border-blue-500 bg-blue-950/25 text-white'
                  : 'border-zinc-800 bg-zinc-900/60 text-zinc-300'
              }`}
            >
              <p className="font-semibold">{gym.name}</p>
              {gym.address && (
                <p className="text-xs text-zinc-400">{gym.address}</p>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* 2. Selección de Rutina Fija */}
      <section className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          2. Rutina fija de hoy
        </label>
        <div className="grid grid-cols-1 gap-2">
          {routines.map((routine) => (
            <button
              key={routine.id}
              type="button"
              onClick={() => setSelectedRoutineId(routine.id)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                selectedRoutineId === routine.id
                  ? 'border-pink-500 bg-pink-950/20 text-white'
                  : 'border-zinc-800 bg-zinc-900/60 text-zinc-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold">{routine.name}</p>
                <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
                  {routine._count.exercises} ej.
                </span>
              </div>
              {routine.description && (
                <p className="mt-1 text-xs text-zinc-400">
                  {routine.description}
                </p>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Tiempo Disponible */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Clock className="h-3.5 w-3.5" />
          3. ¿Hasta qué hora tienes disponible? (Opcional)
        </label>
        <div className="mt-2.5 flex items-center gap-3">
          <input
            type="time"
            value={targetEndTime}
            onChange={(e) => setTargetEndTime(e.target.value)}
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
          />
          {targetEndTime && (
            <button
              type="button"
              onClick={() => setTargetEndTime('')}
              className="text-xs text-zinc-400 underline"
            >
              Sin límite
            </button>
          )}
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">
          Se descuentan 5 min de movilidad y se optimizan descansos/biseries sin tocar Tier 1.
        </p>
      </section>

      {/* 4. Vista previa dinámica del plan */}
      {previewPlan && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Plan Adaptado
            </span>
            <span className="text-xs font-medium text-zinc-400">
              {loadingPlan ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                `~${previewPlan.estimatedDurationMinutes} min`
              )}
            </span>
          </div>

          {previewPlan.appliedAdjustments.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-2.5 text-xs text-amber-200 space-y-1">
              {previewPlan.appliedAdjustments.map((adj, idx) => (
                <p key={idx}>• {adj}</p>
              ))}
            </div>
          )}

          <div className="space-y-2">
            {previewPlan.exercises.map((ex) => (
              <div
                key={ex.orderIndex}
                className="flex items-start justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-white">
                    {ex.exercise.name}
                  </p>
                  {ex.wasSubstituted && ex.substitutionReason && (
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-400">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      {ex.substitutionReason}
                    </p>
                  )}
                  {ex.supersetGroup && (
                    <span className="mt-1 inline-block rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] text-purple-300">
                      Biserie #{ex.supersetGroup}
                    </span>
                  )}
                </div>
                <div className="shrink-0 text-right text-zinc-400">
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200">
                    T{ex.tier}
                  </span>
                  <p className="mt-1">
                    {ex.plannedSets}x • {ex.plannedRestSeconds}s
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <button
        type="button"
        disabled={starting || !selectedGymId || !selectedRoutineId}
        onClick={handleStart}
        className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold shadow-lg disabled:opacity-50 ${theme.primaryBtn}`}
      >
        <Play className="h-5 w-5 fill-current" />
        {starting ? 'Preparando sesión...' : 'Comenzar Entrenamiento'}
      </button>
    </div>
  );
}
