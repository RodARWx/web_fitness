'use client';

import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, AlignLeft } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import { PageSkeleton } from '@/components/PageSkeleton';
import { ChartDatum, ChartType, StatsChart } from '@/components/StatsChart';
import { useCachedFetch } from '@/lib/clientCache';
import { getProfileTheme } from '@/lib/theme';

type MetricKey = 'score' | 'strength' | 'weight' | 'muscle';

interface UserStats {
  id: string;
  name: string;
  accentColor: string;
  themePreset: string;
  totalSessions: number;
  totalPrs: number;
  scoreSeries: ChartDatum[];
  weightSeries: ChartDatum[];
  strengthSeries: ChartDatum[];
  muscleVolumeSeries: ChartDatum[];
}

export default function StatsPage() {
  const { data: statsData, loading } = useCachedFetch<{ users?: UserStats[] }>(
    '/api/stats'
  );
  const { data: authData } = useCachedFetch<{
    activeUser?: { id: string } | null;
  }>('/api/auth/me', { staleTimeMs: 30_000 });

  const users = statsData?.users ?? [];
  const [selectedUserId, setSelectedUserId] = useState(() => {
    const preferred =
      users.find((u) => u.id === authData?.activeUser?.id) ?? users[0];
    return preferred?.id ?? '';
  });
  const [metric, setMetric] = useState<MetricKey>('strength');
  const [chartType, setChartType] = useState<ChartType>('horizontal');

  useEffect(() => {
    if (!selectedUserId && users.length > 0) {
      const preferred =
        users.find((u) => u.id === authData?.activeUser?.id) ?? users[0];
      if (preferred) setSelectedUserId(preferred.id);
    }
  }, [users, authData, selectedUserId]);

  const active = users.find((u) => u.id === selectedUserId);
  const theme = getProfileTheme(active?.themePreset, active?.accentColor);

  const getMetricConfig = (): {
    title: string;
    unit: string;
    data: ChartDatum[];
  } => {
    if (!active) return { title: '', unit: '', data: [] };
    switch (metric) {
      case 'score':
        return {
          title: 'Puntuación Relativa por Sesión',
          unit: 'pts',
          data: active.scoreSeries,
        };
      case 'weight':
        return {
          title: 'Evolución de Peso Corporal',
          unit: 'kg',
          data: active.weightSeries,
        };
      case 'muscle':
        return {
          title: 'Series Completadas por Músculo',
          unit: 'series',
          data: active.muscleVolumeSeries,
        };
      case 'strength':
      default:
        return {
          title: '1RM Histórico por Ejercicio (Epley)',
          unit: 'kg',
          data: active.strengthSeries,
        };
    }
  };

  if (loading && !statsData) {
    return (
      <>
        <PageSkeleton cards={3} />
        <BottomNav />
      </>
    );
  }

  const metricCfg = getMetricConfig();

  return (
    <div className="min-h-screen">
      <div className="mx-auto w-full max-w-md space-y-5 px-4 pb-36 pt-6 md:max-w-3xl md:pb-12 md:pt-24 lg:max-w-5xl">
        <header>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <BarChart3 className="h-3.5 w-3.5" />
            Analítica de Progreso
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-white">Estadísticas</h1>
        </header>

        {/* Selector de Perfil */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {users.map((u) => {
            const isSel = u.id === selectedUserId;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelectedUserId(u.id)}
                style={{ borderColor: isSel ? u.accentColor : undefined }}
                className={`rounded-2xl border-2 py-2.5 text-sm font-bold transition ${
                  isSel
                    ? 'bg-zinc-900 text-white'
                    : 'border-zinc-800 bg-zinc-900/50 text-zinc-300'
                }`}
              >
                {u.name}
              </button>
            );
          })}
        </div>

        {/* KPIs rápidos */}
        {active && (
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 text-center">
              <p className="text-[10px] uppercase text-zinc-400">Sesiones</p>
              <p className="mt-0.5 text-lg font-extrabold text-white">
                {active.totalSessions}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 text-center">
              <p className="text-[10px] uppercase text-zinc-400">PRs</p>
              <p className="mt-0.5 text-lg font-extrabold text-amber-400">
                {active.totalPrs}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 text-center">
              <p className="text-[10px] uppercase text-zinc-400">Últ. Peso</p>
              <p className="mt-0.5 text-lg font-extrabold text-white">
                {active.weightSeries.at(-1)?.value
                  ? `${active.weightSeries.at(-1)?.value}kg`
                  : '—'}
              </p>
            </div>
          </div>
        )}

        {/* Selector de Métrica */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              { key: 'strength', label: 'Fuerza (1RM)' },
              { key: 'score', label: 'Esfuerzo (Pts)' },
              { key: 'weight', label: 'Peso Corporal' },
              { key: 'muscle', label: 'Músculos (Series)' },
            ] as { key: MetricKey; label: string }[]
          ).map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMetric(m.key)}
              className={`rounded-xl border py-2 text-xs font-semibold transition ${
                metric === m.key
                  ? `${theme.cardBorder} bg-zinc-800 text-white`
                  : 'border-zinc-800 bg-zinc-950/60 text-zinc-400'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Tarjeta de Gráfica con Selector de Tipo */}
        <section
          className={`rounded-2xl border p-4 space-y-4 ${theme.cardBorder} ${theme.cardBg}`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">{metricCfg.title}</h2>
            <div className="flex rounded-xl border border-zinc-800 bg-zinc-950 p-0.5">
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`rounded-lg p-1.5 ${
                  chartType === 'bar'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500'
                }`}
                title="Gráfica de Barras"
              >
                <BarChart3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setChartType('line')}
                className={`rounded-lg p-1.5 ${
                  chartType === 'line'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500'
                }`}
                title="Gráfica de Línea"
              >
                <TrendingUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setChartType('horizontal')}
                className={`rounded-lg p-1.5 ${
                  chartType === 'horizontal'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500'
                }`}
                title="Distribución Horizontal"
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <StatsChart
            data={metricCfg.data}
            chartType={chartType}
            accentColor={active?.accentColor ?? '#3b82f6'}
            unit={metricCfg.unit}
          />
        </section>
      </div>
      <BottomNav />
    </div>
  );
}
