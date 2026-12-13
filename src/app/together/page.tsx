'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MapPin, Clock, Users, Play, Plus } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import { PageSkeleton } from '@/components/PageSkeleton';
import { useCachedFetch } from '@/lib/clientCache';

interface GymOption {
  id: string;
  name: string;
  address: string | null;
}

interface PartnerOption {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
  routines: {
    id: string;
    name: string;
    description: string | null;
    _count: { exercises: number };
  }[];
}

interface ActiveSessionItem {
  id: string;
  gym: { name: string };
  user: { id: string; name: string; accentColor: string };
  routine: { name: string } | null;
}

export default function TogetherCheckInPage() {
  const router = useRouter();
  const { data: togetherData, loading } = useCachedFetch<{
    gyms?: GymOption[];
    users?: PartnerOption[];
    activeSessions?: ActiveSessionItem[];
  }>('/api/together/options');

  const gyms = togetherData?.gyms ?? [];
  const users = togetherData?.users ?? [];
  const activeSessions = togetherData?.activeSessions ?? [];

  const [selectedGymId, setSelectedGymId] = useState(
    () => togetherData?.gyms?.[0]?.id ?? ''
  );
  const [routineByUser, setRoutineByUser] = useState<Record<string, string>>(
    () => {
      const defaults: Record<string, string> = {};
      for (const u of togetherData?.users ?? []) {
        if (u.routines[0]) defaults[u.id] = u.routines[0].id;
      }
      return defaults;
    }
  );
  const [targetEndTime, setTargetEndTime] = useState('');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!selectedGymId && gyms[0]) {
      setSelectedGymId(gyms[0].id);
    }
    if (users.length > 0 && Object.keys(routineByUser).length === 0) {
      const defaults: Record<string, string> = {};
      for (const u of users) {
        if (u.routines[0]) defaults[u.id] = u.routines[0].id;
      }
      if (Object.keys(defaults).length > 0) setRoutineByUser(defaults);
    }
  }, [gyms, users, selectedGymId, routineByUser]);

  const handleStartTogether = async () => {
    if (!selectedGymId || starting) return;
    const selections = users
      .map((u) => ({ userId: u.id, routineId: routineByUser[u.id] }))
      .filter((s) => Boolean(s.routineId));

    if (selections.length === 0) return;

    setStarting(true);
    try {
      const res = await fetch('/api/together/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gymId: selectedGymId,
          targetEndTime: targetEndTime || null,
          selections,
        }),
      });
      const data = await res.json();
      if (data.workoutIds?.length) {
        router.push(`/workout/together?ids=${data.workoutIds.join(',')}`);
      }
    } finally {
      setStarting(false);
    }
  };

  if (loading && !togetherData) {
    return (
      <>
        <PageSkeleton cards={3} />
        <BottomNav />
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-5 px-4 pb-44 pt-6 md:max-w-3xl md:pb-12 md:pt-24 lg:max-w-5xl">
      <header>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
          <Users className="h-3.5 w-3.5" />
          Modo Pareja
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-white">
          Entrenar Juntos
        </h1>
        <p className="text-xs text-zinc-400">
          Cada quien conserva sus pesos, aproximaciones y puntuación relativa.
        </p>
      </header>

      {activeSessions.length > 0 && (
        <section className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-4 space-y-2.5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Sesión activa en {activeSessions[0].gym.name}
            </p>
            <p className="text-xs text-zinc-300">
              Elijan cómo quieren ver el entrenamiento:
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {activeSessions.map((s) => (
              <Link
                key={s.id}
                href={`/workout/${s.id}`}
                style={{ borderColor: s.user.accentColor }}
                className="rounded-xl border bg-zinc-950/80 px-3 py-2 text-center text-xs font-bold text-white"
              >
                Mi cel ({s.user.name}) →
              </Link>
            ))}
          </div>
          {activeSessions.length >= 2 && (
            <Link
              href={`/workout/together?ids=${activeSessions.map((s) => s.id).join(',')}`}
              className="block w-full rounded-xl bg-emerald-600 py-2 text-center text-xs font-bold text-white"
            >
              Ver ambos en 1 celular →
            </Link>
          )}
        </section>
      )}

      {/* 1. Gimnasio */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <MapPin className="h-3.5 w-3.5" />
            1. ¿Dónde entrenan hoy?
          </label>
          <Link
            href="/gyms"
            className="inline-flex items-center gap-1 text-xs text-zinc-200 hover:text-white hover:underline"
          >
            <Plus className="h-3 w-3" />
            Nuevo Gym
          </Link>
        </div>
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

      {/* 2. Rutina de cada uno */}
      <section className="space-y-3">
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
          2. Rutina de cada uno
        </label>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {users.map((u) => (
          <div
            key={u.id}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2"
          >
            <p className="text-sm font-bold" style={{ color: u.accentColor }}>
              {u.name}
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {u.routines.map((r) => {
                const selected = routineByUser[u.id] === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      setRoutineByUser((prev) => ({ ...prev, [u.id]: r.id }))
                    }
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                      selected
                        ? 'border-white/50 bg-zinc-800 text-white'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-400'
                    }`}
                  >
                    <span className="font-medium">{r.name}</span>
                    <span className="text-[11px] text-zinc-400">
                      {r._count.exercises} ej.
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        </div>
      </section>

      {/* 3. Hora límite */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Clock className="h-3.5 w-3.5" />
          3. ¿Hasta qué hora tienen disponible? (Opcional)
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
      </section>

      <button
        type="button"
        disabled={starting || !selectedGymId}
        onClick={handleStartTogether}
        className="btn-accent flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold shadow-lg active:opacity-90 disabled:opacity-50"
      >
        <Play className="h-5 w-5 fill-current" />
        {starting ? 'Preparando sesiones...' : '¡Comenzar Juntos!'}
      </button>

      <BottomNav />
    </div>
  );
}
