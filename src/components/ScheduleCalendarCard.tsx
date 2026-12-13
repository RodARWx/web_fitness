'use client';

import { useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { invalidateCache, useCachedFetch } from '@/lib/clientCache';

export type CalendarDayStatus =
  | 'COMPLETED'
  | 'MISSED'
  | 'EXCUSED'
  | 'SCHEDULED'
  | 'REST';

interface CalendarDayItem {
  dateKey: string;
  dayOfMonth: number;
  dayOfWeek: number;
  status: CalendarDayStatus;
  note: string | null;
  isToday: boolean;
  isPast: boolean;
  slots: {
    id: string;
    startTime: string;
    endTime: string;
    gymName: string | null;
  }[];
  workoutsCount: number;
  routineNames: string[];
}

interface CalendarResponse {
  month: string;
  userId: string;
  days: CalendarDayItem[];
  summary: {
    completed: number;
    missed: number;
    excused: number;
    adherencePct: number;
  };
}

interface UserOption {
  id: string;
  name: string;
  accentColor: string;
}

const WEEKDAY_HEADERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function getInitialMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function ScheduleCalendarCard({ users }: { users: UserOption[] }) {
  const [monthKey, setMonthKey] = useState(getInitialMonthKey);
  const [selectedUserId, setSelectedUserId] = useState(
    () => users[0]?.id ?? ''
  );
  const [selectedDay, setSelectedDay] = useState<CalendarDayItem | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [savingDay, setSavingDay] = useState(false);

  const effectiveUserId = selectedUserId || users[0]?.id || '';
  const apiUrl = effectiveUserId
    ? `/api/schedule/calendar?month=${monthKey}&userId=${effectiveUserId}`
    : null;

  const { data, loading, refresh } = useCachedFetch<CalendarResponse>(apiUrl);

  const days = data?.days ?? [];
  const summary = data?.summary ?? {
    completed: 0,
    missed: 0,
    excused: 0,
    adherencePct: 100,
  };

  const [yearNum, monthNum] = monthKey.split('-').map(Number);
  const monthLabel = `${MONTH_NAMES[(monthNum || 1) - 1]} ${yearNum}`;
  const leadingEmptyCells = days[0] ? days[0].dayOfWeek - 1 : 0;

  const handleOpenDay = (day: CalendarDayItem) => {
    setSelectedDay(day);
    setNoteInput(day.note ?? '');
  };

  const handleUpdateDayStatus = async (status: 'MISSED' | 'EXCUSED') => {
    if (!selectedDay || !effectiveUserId || savingDay) return;
    setSavingDay(true);
    try {
      const res = await fetch('/api/schedule/calendar', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: effectiveUserId,
          dateKey: selectedDay.dateKey,
          status,
          note: noteInput,
        }),
      });
      if (res.ok) {
        invalidateCache('/api/schedule/calendar');
        await refresh();
        setSelectedDay((prev) =>
          prev ? { ...prev, status, note: noteInput.trim() || null } : null
        );
      }
    } finally {
      setSavingDay(false);
    }
  };

  const getCellStyle = (day: CalendarDayItem) => {
    switch (day.status) {
      case 'COMPLETED':
        return 'border-emerald-500/40 bg-emerald-500/20 text-emerald-200';
      case 'MISSED':
        return 'border-red-500/45 bg-red-500/20 text-red-200';
      case 'EXCUSED':
        return 'border-amber-500/45 bg-amber-500/20 text-amber-200';
      case 'SCHEDULED':
        return 'border-blue-500/40 bg-blue-500/15 text-blue-200';
      case 'REST':
      default:
        return 'border-zinc-800/80 bg-zinc-950/60 text-zinc-500';
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-white">
            Calendario y Días Perdidos
          </h2>
        </div>

        <a
          href={`/api/schedule/ics${effectiveUserId ? `?userId=${effectiveUserId}` : ''}`}
          download="duofit-agenda.ics"
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-zinc-500"
        >
          <Download className="h-3.5 w-3.5 text-blue-400" />
          Exportar .ics (Google Calendar)
        </a>
      </div>

      {/* Selector de perfil */}
      {users.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {users.map((u) => {
            const active = u.id === effectiveUserId;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedUserId(u.id);
                  setSelectedDay(null);
                }}
                className={`rounded-xl border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-white/30 bg-zinc-800 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                }`}
                style={
                  active
                    ? { borderColor: u.accentColor, color: '#ffffff' }
                    : undefined
                }
              >
                {u.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Navegación de mes + Resumen */}
      <div className="flex items-center justify-between rounded-xl bg-zinc-950/70 px-3 py-2">
        <button
          type="button"
          onClick={() => {
            setMonthKey((m) => shiftMonthKey(m, -1));
            setSelectedDay(null);
          }}
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-bold uppercase tracking-wider text-white">
          {monthLabel}
        </span>
        <button
          type="button"
          onClick={() => {
            setMonthKey((m) => shiftMonthKey(m, 1));
            setSelectedDay(null);
          }}
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Métricas rápidas */}
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-2">
          <p className="text-sm font-bold text-emerald-400">
            {summary.completed}
          </p>
          <p className="text-[10px] text-zinc-400">Cumplidos</p>
        </div>
        <div className="rounded-xl border border-red-500/20 bg-red-950/20 p-2">
          <p className="text-sm font-bold text-red-400">{summary.missed}</p>
          <p className="text-[10px] text-zinc-400">Perdidos</p>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-950/20 p-2">
          <p className="text-sm font-bold text-amber-400">{summary.excused}</p>
          <p className="text-[10px] text-zinc-400">Justif.</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-2">
          <p className="text-sm font-bold text-white">
            {summary.adherencePct}%
          </p>
          <p className="text-[10px] text-zinc-400">Asistencia</p>
        </div>
      </div>

      {/* Grid del mes */}
      {loading && !data ? (
        <div className="h-48 animate-pulse rounded-xl bg-zinc-950/60" />
      ) : (
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-zinc-500">
            {WEEKDAY_HEADERS.map((h) => (
              <div key={h} className="py-1">
                {h}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: leadingEmptyCells }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-9" />
            ))}
            {days.map((day) => {
              const isSelected = selectedDay?.dateKey === day.dateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => handleOpenDay(day)}
                  className={`relative flex h-9 flex-col items-center justify-center rounded-lg border text-xs font-bold transition ${getCellStyle(
                    day
                  )} ${
                    day.isToday ? 'ring-2 ring-white/70' : ''
                  } ${isSelected ? 'scale-95 ring-2 ring-amber-400' : ''}`}
                >
                  <span>{day.dayOfMonth}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-3 text-[10px] text-zinc-400">
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/60" />
          Completado
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-red-500/60" />
          Día perdido
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-500/60" />
          Justificado
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-blue-500/60" />
          Agendado
        </span>
      </div>

      {/* Detalle del día seleccionado */}
      {selectedDay && (
        <div className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/90 p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white">{selectedDay.dateKey}</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
              {selectedDay.status === 'COMPLETED' && (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Entrenado</span>
                </>
              )}
              {selectedDay.status === 'MISSED' && (
                <>
                  <XCircle className="h-3.5 w-3.5 text-red-400" />
                  <span className="text-red-300">Día perdido</span>
                </>
              )}
              {selectedDay.status === 'EXCUSED' && (
                <>
                  <AlertCircle className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-amber-300">Justificado</span>
                </>
              )}
              {selectedDay.status === 'SCHEDULED' && (
                <>
                  <Clock className="h-3.5 w-3.5 text-blue-400" />
                  <span className="text-blue-300">Agendado</span>
                </>
              )}
              {selectedDay.status === 'REST' && (
                <span className="text-zinc-400">Día libre</span>
              )}
            </span>
          </div>

          {selectedDay.routineNames.length > 0 && (
            <p className="text-[11px] text-emerald-300">
              Rutina: {selectedDay.routineNames.join(', ')}
            </p>
          )}

          {selectedDay.slots.length > 0 && (
            <p className="text-[11px] text-zinc-400">
              Horario:{' '}
              {selectedDay.slots
                .map(
                  (s) =>
                    `${s.startTime}-${s.endTime}${s.gymName ? ` (${s.gymName})` : ''}`
                )
                .join(' • ')}
            </p>
          )}

          {selectedDay.isPast && selectedDay.status !== 'COMPLETED' && (
            <div className="space-y-2 border-t border-zinc-800 pt-2">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Motivo opcional (ej. Viaje, Descanso, Trabajo...)"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={savingDay}
                  onClick={() => handleUpdateDayStatus('EXCUSED')}
                  className="flex-1 rounded-lg border border-amber-500/40 bg-amber-500/15 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 disabled:opacity-50"
                >
                  Justificar día
                </button>
                <button
                  type="button"
                  disabled={savingDay}
                  onClick={() => handleUpdateDayStatus('MISSED')}
                  className="flex-1 rounded-lg border border-red-500/40 bg-red-500/15 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-500/25 disabled:opacity-50"
                >
                  Marcar perdido
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
