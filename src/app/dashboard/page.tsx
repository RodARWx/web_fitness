'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trophy, Flame, Award } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';

interface Competitor {
  id: string;
  name: string;
  accentColor: string;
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
  user: { name: string; accentColor: string };
  routine: { name: string } | null;
  gym: { name: string };
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [activeUserId, setActiveUserId] = useState<string>('');
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<RecentLogItem[]>([]);

  useEffect(() => {
    fetch('/api/dashboard', { cache: 'no-store' })
      .then((res) => {
        if (res.status === 401) {
          router.push('/');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setActiveUserId(data.activeUserId);
        setCompetitors(data.competitors ?? []);
        setAchievements(data.allAchievements ?? []);
        setRecentLogs(data.recentLogs ?? []);
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
        Cargando duelo...
      </div>
    );
  }

  const maxScore = Math.max(1, ...competitors.map((c) => c.weeklyScore));
  const activeCompetitor = competitors.find((c) => c.id === activeUserId);
  const unlockedSet = new Set(activeCompetitor?.unlockedAchievementIds ?? []);

  return (
    <div className="mx-auto w-full max-w-md space-y-6 px-4 pb-28 pt-6 md:max-w-3xl lg:max-w-5xl">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Competencia Justa (Últimos 7 días)
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-white">
          <Trophy className="h-6 w-6 text-amber-400" />
          Duelo de Esfuerzo
        </h1>
      </header>

      {/* Marcador Comparativo */}
      <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        {competitors.map((comp) => {
          const widthPct = Math.round((comp.weeklyScore / maxScore) * 100);
          return (
            <div key={comp.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-white">
                  {comp.name}{' '}
                  {comp.id === activeUserId && (
                    <span className="text-xs font-normal text-zinc-400">
                      (Tú)
                    </span>
                  )}
                </span>
                <span className="font-mono font-bold text-white">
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
      </section>

      {/* Medallero de Logros */}
      <section className="space-y-2.5">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Award className="h-4 w-4 text-pink-400" />
          Tus Medallas ({unlockedSet.size}/{achievements.length})
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {achievements.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border p-3 ${
                  unlocked
                    ? 'border-amber-500/40 bg-amber-950/20'
                    : 'border-zinc-800 bg-zinc-900/30 opacity-50'
                }`}
              >
                <div className="text-2xl">{ach.icon}</div>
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
            Aún no hay sesiones completadas. ¡Completen la primera hoy!
          </p>
        ) : (
          <div className="space-y-2">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-white">
                    <span style={{ color: log.user.accentColor }}>
                      {log.user.name}
                    </span>{' '}
                    • {log.routine?.name ?? 'Entrenamiento'}
                  </p>
                  <p className="text-[11px] text-zinc-400">{log.gym.name}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-400">
                    {log.sessionScore} pts
                  </p>
                  {log.prCount > 0 && (
                    <p className="text-[10px] text-amber-400">
                      {log.prCount} PR
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <BottomNav />
    </div>
  );
}
