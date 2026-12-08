'use client';

import { useCallback, useEffect, useState } from 'react';
import { Calendar, Plus, Trash2, Users, Clock, Sparkles } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import {
  DAY_LABELS,
  DayScheduleSummary,
  TRAINING_SPLITS,
  TrainingGoalType,
  TrainingSplitType,
} from '@/domain';

interface UserItem {
  id: string;
  name: string;
  accentColor: string;
  trainingGoal: TrainingGoalType;
  scheduledDaysCount: number;
  activeRoutinesCount: number;
  needsAdaptation: boolean;
  recommendedSplit: TrainingSplitType;
}

interface GymItem {
  id: string;
  name: string;
}

export default function SchedulePage() {
  const [overview, setOverview] = useState<DayScheduleSummary[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [gyms, setGyms] = useState<GymItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [userId, setUserId] = useState('');
  const [togetherMode, setTogetherMode] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:30');
  const [preferredGymId, setPreferredGymId] = useState('');
  const [saving, setSaving] = useState(false);

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/schedule', { cache: 'no-store' });
      const data = await res.json();
      setOverview(data.overview ?? []);
      const uList: UserItem[] = data.users ?? [];
      const gList: GymItem[] = data.gyms ?? [];
      setUsers(uList);
      setGyms(gList);
      if (!userId && uList[0]) setUserId(uList[0].id);
      if (!preferredGymId && gList[0]) setPreferredGymId(gList[0].id);
    } finally {
      setLoading(false);
    }
  }, [userId, preferredGymId]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!userId && !togetherMode) || saving) return;
    setSaving(true);
    try {
      const payload = togetherMode
        ? {
            userIds: users.map((u) => u.id),
            dayOfWeek,
            startTime,
            endTime,
            preferredGymId: preferredGymId || null,
          }
        : {
            userId,
            dayOfWeek,
            startTime,
            endTime,
            preferredGymId: preferredGymId || null,
          };

      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await loadSchedule();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSlot = async (id: string) => {
    await fetch(`/api/schedule?id=${id}`, { method: 'DELETE' });
    void loadSchedule();
  };

  const [adaptingUserId, setAdaptingUserId] = useState<string | null>(null);

  const handleAdaptSplit = async (u: UserItem) => {
    setAdaptingUserId(u.id);
    try {
      const res = await fetch('/api/routines/generate-split', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: u.id,
          split: u.recommendedSplit,
          goal: u.trainingGoal,
          replaceExisting: true,
        }),
      });
      if (res.ok) {
        await loadSchedule();
      }
    } finally {
      setAdaptingUserId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-5 px-4 pb-36 pt-6 md:max-w-3xl md:pb-12 md:pt-24 lg:max-w-5xl">
      <header>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
          <Calendar className="h-3.5 w-3.5" />
          Planificación Semanal
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-white">
          Agenda de Pareja
        </h1>
        <p className="text-xs text-zinc-400">
          Guarden sus días y horarios disponibles; detectamos automáticamente cuándo coinciden para entrenar juntos.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
      {/* Formulario rápido de disponibilidad */}
      <form
        onSubmit={handleAddSlot}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
          Agregar disponibilidad
        </p>

        <div className="grid grid-cols-3 gap-2">
          {users.map((u) => {
            const active = !togetherMode && userId === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setTogetherMode(false);
                  setUserId(u.id);
                }}
                style={{ borderColor: active ? u.accentColor : undefined }}
                className={`rounded-xl border-2 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-zinc-950 text-white'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-400'
                }`}
              >
                {u.name}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setTogetherMode(true)}
            className={`flex items-center justify-center gap-1 rounded-xl border-2 py-2 text-xs font-bold transition ${
              togetherMode
                ? 'border-emerald-400 bg-emerald-950/40 text-emerald-200'
                : 'border-zinc-800 bg-zinc-950/60 text-zinc-400'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Juntos
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Día</label>
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-white"
            >
              {Object.entries(DAY_LABELS).map(([num, label]) => (
                <option key={num} value={num}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Gimnasio
            </label>
            <select
              value={preferredGymId}
              onChange={(e) => setPreferredGymId(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-white"
            >
              <option value="">Cualquiera</option>
              {gyms.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Desde
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Hasta
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-accent flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {saving
            ? 'Guardando...'
            : togetherMode
              ? 'Agendar Juntos'
              : 'Agregar a la Agenda'}
        </button>
      </form>

      {/* Sugerencia inteligente de adaptación según días agendados */}
      {users.some((u) => u.needsAdaptation) && (
        <section className="space-y-2">
          {users
            .filter((u) => u.needsAdaptation)
            .map((u) => (
              <div
                key={u.id}
                className="rounded-2xl border border-amber-500/35 bg-amber-950/20 p-3.5 text-xs space-y-2"
              >
                <div className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <p className="text-amber-100">
                    <strong>{u.name}</strong> agendó{' '}
                    <strong>{u.scheduledDaysCount} día(s)</strong> esta semana,
                    pero tiene <strong>{u.activeRoutinesCount} rutinas</strong>{' '}
                    activas. Recomendado:{' '}
                    <strong>{TRAINING_SPLITS[u.recommendedSplit].label}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={adaptingUserId === u.id}
                  onClick={() => handleAdaptSplit(u)}
                  className="w-full rounded-xl bg-amber-500 py-2 text-xs font-bold text-zinc-950 active:bg-amber-400 disabled:opacity-50"
                >
                  {adaptingUserId === u.id
                    ? 'Adaptando rutinas...'
                    : `Adaptar rutinas de ${u.name} a ${u.scheduledDaysCount} ${u.scheduledDaysCount === 1 ? 'día' : 'días'}`}
                </button>
              </div>
            ))}
        </section>
      )}
        </div>

        <div className="lg:col-span-7">
      {/* Vista por día de la semana */}
      {loading ? (
        <p className="py-6 text-center text-xs text-zinc-400">
          Cargando semana...
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {overview.map((day) => (
            <section
              key={day.dayOfWeek}
              className={`rounded-2xl border p-3.5 ${
                day.isTogetherOverlap
                  ? 'border-emerald-500/40 bg-emerald-950/15'
                  : 'border-zinc-800 bg-zinc-900/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">
                  {day.dayLabel}
                </h2>
                {day.isTogetherOverlap && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    <Users className="h-3 w-3" />
                    Coinciden ({day.overlapWindow})
                  </span>
                )}
              </div>

              {day.slots.length === 0 ? (
                <p className="mt-1 text-[11px] text-zinc-500">
                  Sin horarios registrados
                </p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {day.slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between rounded-xl bg-zinc-950/70 px-3 py-2 text-xs"
                    >
                      <div>
                        <span
                          className="font-bold"
                          style={{ color: slot.accentColor }}
                        >
                          {slot.userName}
                        </span>
                        <span className="ml-2 inline-flex items-center gap-1 text-zinc-300">
                          <Clock className="h-3 w-3 text-zinc-400" />
                          {slot.startTime} - {slot.endTime}
                        </span>
                        {slot.gymName && (
                          <span className="ml-2 text-[11px] text-zinc-400">
                            • {slot.gymName}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlot(slot.id)}
                        className="text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
