'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Trophy,
  Flame,
  Award,
  User,
  Users,
  MapPin,
  Plus,
  Settings,
  Dumbbell,
  Calendar,
  Bell,
  X,
  BarChart3,
} from 'lucide-react';
import type { DayScheduleSummary } from '@/domain';
import { UserAvatar } from '@/components/UserAvatar';

interface Competitor {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
  avatarUrl?: string | null;
  totalWorkouts: number;
  weeklyWorkouts: number;
  weeklyScore: number;
  weeklyConsistency: number;
  weeklyIntensity: number;
  weeklyPrBonus: number;
  weeklyPrs: number;
  unlockedAchievementIds: string[];
}

interface AchievementItem {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
}

interface RecentLogItem {
  id: string;
  sessionScore: number;
  prCount: number;
  completedAt: string;
  user: { name: string; accentColor: string; avatarUrl?: string | null };
  routine: { name: string } | null;
  gym: { name: string };
}

export function DashboardView() {
  const [loading, setLoading] = useState(true);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<RecentLogItem[]>([]);
  const [gymsCount, setGymsCount] = useState(0);
  const [weeklySchedule, setWeeklySchedule] = useState<DayScheduleSummary[]>(
    []
  );
  const [activeSessions, setActiveSessions] = useState<
    {
      id: string;
      gym: { name: string };
      user: { id: string; name: string; accentColor: string };
    }[]
  >([]);
  const [notifications, setNotifications] = useState<
    {
      id: string;
      title: string;
      body: string;
      sender: { name: string; accentColor: string };
    }[]
  >([]);

  useEffect(() => {
    Promise.all([
      fetch('/api/dashboard', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/notifications/inbox', { cache: 'no-store' }).then((r) =>
        r.json()
      ),
    ])
      .then(([data, notifData]) => {
        setCompetitors(data.competitors ?? []);
        setAchievements(data.allAchievements ?? []);
        setRecentLogs(data.recentLogs ?? []);
        setGymsCount(data.gymsCount ?? 0);
        setWeeklySchedule(data.weeklySchedule ?? []);
        setNotifications(notifData.notifications ?? []);
        setActiveSessions(data.activeSessions ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  const dismissNotification = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    await fetch('/api/notifications/inbox', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
        Cargando DuoFit...
      </div>
    );
  }

  const maxScore = Math.max(1, ...competitors.map((c) => c.weeklyScore));

  return (
    <div className="mx-auto w-full max-w-md space-y-6 px-4 pb-36 pt-6 md:max-w-3xl md:pb-12 md:pt-24 lg:max-w-5xl">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            DuoFit • Rodrigo & Domenica
          </span>
          <h1 className="mt-0.5 flex items-center gap-2 text-2xl font-bold text-white">
            <Trophy className="h-6 w-6 text-amber-400" />
            Duelo Semanal
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          <Link
            href="/routines"
            className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700"
            title="Rutinas y Objetivos"
          >
            <Dumbbell className="h-3.5 w-3.5 text-pink-300" />
          </Link>
          <Link
            href="/profile"
            className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700"
            title="Configurar Perfiles, Correo y WhatsApp"
          >
            <Settings className="h-3.5 w-3.5 text-red-400" />
          </Link>
          <Link
            href="/gyms"
            className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700"
          >
            <MapPin className="h-3.5 w-3.5 text-blue-400" />
            <span>{gymsCount}</span>
          </Link>
        </div>
      </header>

      {/* Notificaciones Web / In-App de pareja */}
      {notifications.length > 0 && (
        <section className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className="flex items-start justify-between gap-2 rounded-2xl border border-blue-500/35 bg-blue-950/25 p-3 text-xs"
            >
              <div className="flex items-start gap-2">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                <div>
                  <p className="font-bold text-white">{n.title}</p>
                  <p className="mt-0.5 text-zinc-300">{n.body}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismissNotification(n.id)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Banner de configuración de perfiles / notificaciones */}
      <Link
        href="/profile"
        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 px-4 py-2.5 text-xs text-zinc-300 hover:border-zinc-700"
      >
        <span className="min-w-0">
          Configurar foto, colores, objetivos y rutinas
        </span>
        <span className="shrink-0 font-semibold text-white">Editar →</span>
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">

      {/* Sesión en curso (para unirse desde cada celular) */}
      {activeSessions.length > 0 && (
        <section className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-3.5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Entrenamiento en curso • {activeSessions[0].gym.name}
          </p>
          <div className="flex flex-wrap gap-2">
            {activeSessions.map((s) => (
              <Link
                key={s.id}
                href={`/workout/${s.id}`}
                style={{ borderColor: s.user.accentColor }}
                className="flex-1 rounded-xl border bg-zinc-950/80 px-3 py-2 text-center text-xs font-bold text-white"
              >
                Abrir como {s.user.name} →
              </Link>
            ))}
          </div>
          {activeSessions.length >= 2 && (
            <Link
              href={`/workout/together?ids=${activeSessions.map((s) => s.id).join(',')}`}
              className="block w-full rounded-xl bg-emerald-600/90 py-1.5 text-center text-[11px] font-bold text-white"
            >
              Ver ambos en un solo celular →
            </Link>
          )}
        </section>
      )}

      {/* Acciones principales: Entrenar Solo / Entrenar Juntos */}
      <section className="grid grid-cols-2 gap-3">
        <Link
          href="/solo"
          style={{
            borderColor: `${competitors[0]?.accentColor ?? '#3b82f6'}55`,
            background: `linear-gradient(135deg, ${competitors[0]?.accentColor ?? '#3b82f6'}22, var(--app-card, #18181b))`,
          }}
          className="bg-zinc-900/60 flex flex-col justify-between rounded-2xl border p-4 transition active:scale-[0.98]"
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor: `${competitors[0]?.accentColor ?? '#3b82f6'}26`,
              color: competitors[0]?.accentColor ?? '#60a5fa',
            }}
          >
            <User className="h-5 w-5" />
          </div>
          <div className="mt-3">
            <p className="text-base font-bold text-white">Entrenar Solo</p>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              Elige tu perfil y guía segura
            </p>
          </div>
        </Link>

        <Link
          href="/together"
          style={{
            borderColor: `${competitors[1]?.accentColor ?? '#ec4899'}55`,
            background: `linear-gradient(135deg, ${competitors[1]?.accentColor ?? '#ec4899'}22, var(--app-card, #18181b))`,
          }}
          className="bg-zinc-900/60 flex flex-col justify-between rounded-2xl border p-4 transition active:scale-[0.98]"
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor: `${competitors[1]?.accentColor ?? '#ec4899'}26`,
              color: competitors[1]?.accentColor ?? '#f472b6',
            }}
          >
            <Users className="h-5 w-5" />
          </div>
          <div className="mt-3">
            <p className="text-base font-bold text-white">Entrenar Juntos</p>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              Modo pareja en un solo lugar
            </p>
          </div>
        </Link>
      </section>

      {/* Marcador Comparativo de ambos */}
      <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span className="font-semibold uppercase tracking-wider">
            Esfuerzo Relativo (7 días)
          </span>
          <Link
            href="/gyms"
            className="inline-flex items-center gap-1 text-zinc-200 hover:text-white hover:underline"
          >
            <Plus className="h-3 w-3" />
            Nuevo Gym
          </Link>
        </div>

        {competitors.map((comp) => {
          const widthPct = Math.round((comp.weeklyScore / maxScore) * 100);
          return (
            <div key={comp.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <div className="flex min-w-0 items-center gap-2">
                  <UserAvatar
                    name={comp.name}
                    avatarUrl={comp.avatarUrl}
                    accentColor={comp.accentColor}
                    size="xs"
                  />
                  <span className="truncate font-bold text-white">{comp.name}</span>
                </div>
                <span className="shrink-0 font-mono font-bold text-white">
                  {comp.weeklyScore} pts
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: comp.accentColor,
                  }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>
                  Consist: {comp.weeklyConsistency} • Intens:{' '}
                  {comp.weeklyIntensity} • PRs: {comp.weeklyPrs}
                </span>
                <span>{comp.weeklyWorkouts} ses.</span>
              </div>
            </div>
          );
        })}

        <Link
          href="/stats"
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950/70 px-3 py-2 text-center text-xs font-semibold text-zinc-200 hover:border-zinc-600"
        >
          <BarChart3 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>Ver Estadísticas y Gráficas Completas →</span>
        </Link>
      </section>

      {/* Agenda Semanal de Pareja */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Calendar className="h-4 w-4 text-zinc-300" />
            Agenda de la Semana
          </h2>
          <Link
            href="/schedule"
            className="text-xs font-medium text-zinc-200 hover:text-white hover:underline"
          >
            Editar →
          </Link>
        </div>

        {weeklySchedule.every((d) => d.slots.length === 0) ? (
          <p className="text-xs text-zinc-400">
            Aún no han guardado sus horarios. Toca <strong>Editar</strong> para agendar qué días pueden ir.
          </p>
        ) : (
          <div className="space-y-1.5">
            {weeklySchedule
              .filter((d) => d.slots.length > 0)
              .map((day) => (
                <div
                  key={day.dayOfWeek}
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    day.isTogetherOverlap
                      ? 'border-emerald-500/35 bg-emerald-950/20'
                      : 'border-zinc-800 bg-zinc-950/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">
                      {day.dayLabel}
                    </span>
                    {day.isTogetherOverlap && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        Juntos {day.overlapWindow}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-zinc-400">
                    {day.slots.map((s) => (
                      <span key={s.id}>
                        <strong style={{ color: s.accentColor }}>
                          {s.userName}
                        </strong>{' '}
                        {s.startTime}-{s.endTime}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
        </div>

        <div className="space-y-6 lg:col-span-5">

      {/* Medallero de Pareja */}
      <section className="space-y-2.5">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Award className="h-4 w-4 text-pink-400" />
          Logros de la Pareja
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {achievements.map((ach, idx) => {
            const owners = competitors.filter((c) =>
              c.unlockedAchievementIds.includes(ach.id)
            );
            const unlocked = owners.length > 0;
            const isLastOdd =
              achievements.length % 2 === 1 && idx === achievements.length - 1;
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border p-3 ${
                  isLastOdd ? 'col-span-2' : ''
                } ${
                  unlocked
                    ? 'border-amber-500/40 bg-amber-950/20'
                    : 'border-zinc-800 bg-zinc-900/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{ach.icon}</span>
                  <div className="flex gap-1">
                    {owners.map((o) => (
                      <span
                        key={o.id}
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: o.accentColor }}
                        title={o.name}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-1 text-xs font-bold text-white">{ach.name}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                  {ach.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Actividad Reciente */}
      <section className="space-y-2.5">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Flame className="h-4 w-4 text-orange-400" />
          Últimas Sesiones
        </h2>
        {recentLogs.length === 0 ? (
          <p className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 text-center text-xs text-zinc-500">
            Aún no hay sesiones completadas. ¡Elijan Solo o Juntos para empezar!
          </p>
        ) : (
          <div className="space-y-2">
            {recentLogs.map((log) => (
              <Link
                key={log.id}
                href={`/workout/${log.id}`}
                className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-xs transition hover:border-zinc-700"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <UserAvatar
                    name={log.user.name}
                    avatarUrl={log.user.avatarUrl}
                    accentColor={log.user.accentColor}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">
                      <span style={{ color: log.user.accentColor }}>
                        {log.user.name}
                      </span>{' '}
                      • {log.routine?.name ?? 'Entrenamiento'}
                    </p>
                    <p className="truncate text-[11px] text-zinc-400">
                      {log.gym.name} • Toca para ver detalle
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-bold text-emerald-400">
                    {log.sessionScore} pts
                  </p>
                  {log.prCount > 0 && (
                    <p className="text-[10px] text-amber-400">
                      {log.prCount} PR
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
        </div>
      </div>
    </div>
  );
}
