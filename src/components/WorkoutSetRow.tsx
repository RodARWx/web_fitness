'use client';

import { useEffect, useState } from 'react';
import { Check, Lock, Flame } from 'lucide-react';
import {
  formatWeightForUnit,
  parseInputToKg,
  WeightUnit,
} from '@/lib/weightUnits';

export interface WorkoutSetItem {
  id: string;
  setNumber: number;
  isWarmup: boolean;
  targetWeight: number | null;
  targetReps: number | null;
  actualWeight: number | null;
  actualReps: number | null;
  rpe: number | null;
  completed: boolean;
}

interface WorkoutSetRowProps {
  set: WorkoutSetItem;
  unit: WeightUnit;
  lockedByWarmup: boolean;
  onSaveSet: (
    setId: string,
    payload: {
      actualWeight: number | null;
      actualReps: number | null;
      rpe: number | null;
      completed: boolean;
    }
  ) => Promise<void>;
}

export function WorkoutSetRow({
  set,
  unit,
  lockedByWarmup,
  onSaveSet,
}: WorkoutSetRowProps) {
  const baseKg = set.actualWeight ?? set.targetWeight;
  const [weight, setWeight] = useState<string>(
    formatWeightForUnit(baseKg, unit)
  );
  const [reps, setReps] = useState<string>(
    set.actualReps?.toString() ?? set.targetReps?.toString() ?? ''
  );
  const [rpe, setRpe] = useState<string>(set.rpe?.toString() ?? '8');
  const [saving, setSaving] = useState(false);

  // Sincroniza el input visual cuando el usuario cambia entre kg y lb
  useEffect(() => {
    setWeight(formatWeightForUnit(baseKg, unit));
  }, [unit, baseKg]);

  const toggleComplete = async () => {
    if (lockedByWarmup || saving) return;
    setSaving(true);
    try {
      await onSaveSet(set.id, {
        actualWeight: parseInputToKg(weight, unit),
        actualReps: reps ? Number(reps) : null,
        rpe: set.isWarmup ? null : rpe ? Number(rpe) : 8,
        completed: !set.completed,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`grid grid-cols-12 items-center gap-1 rounded-xl border px-1.5 py-2 transition sm:gap-1.5 sm:px-2.5 ${
        set.completed
          ? 'border-emerald-500/40 bg-emerald-950/25'
          : lockedByWarmup
            ? 'border-zinc-800/60 bg-zinc-950/40 opacity-50'
            : set.isWarmup
              ? 'border-amber-500/30 bg-amber-950/15'
              : 'border-zinc-800 bg-zinc-900/60'
      }`}
    >
      <div className="col-span-2 flex min-w-0 items-center gap-0.5 text-xs font-semibold">
        {set.isWarmup ? (
          <span className="inline-flex items-center gap-0.5 truncate rounded bg-amber-500/20 px-1 py-0.5 text-[10px] text-amber-300">
            <Flame className="h-3 w-3 shrink-0" />
            <span className="truncate">Aprox</span>
          </span>
        ) : (
          <span className="text-zinc-300">S{set.setNumber}</span>
        )}
      </div>

      <div className="col-span-3">
        <input
          type="number"
          step={unit === 'lb' ? '5' : '0.5'}
          disabled={lockedByWarmup}
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          placeholder={unit}
          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-center text-sm text-white focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="col-span-3">
        <input
          type="number"
          disabled={lockedByWarmup}
          value={reps}
          onChange={(e) => setReps(e.target.value)}
          placeholder="reps"
          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-center text-sm text-white focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="col-span-2">
        {set.isWarmup ? (
          <span className="block text-center text-[11px] text-zinc-500">—</span>
        ) : (
          <input
            type="number"
            step="0.5"
            min="1"
            max="10"
            disabled={lockedByWarmup}
            value={rpe}
            onChange={(e) => setRpe(e.target.value)}
            placeholder="RPE"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-1.5 py-1.5 text-center text-sm text-white focus:border-blue-500 focus:outline-none"
          />
        )}
      </div>

      <div className="col-span-2 flex justify-end">
        <button
          type="button"
          disabled={lockedByWarmup || saving}
          onClick={toggleComplete}
          className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
            lockedByWarmup
              ? 'bg-zinc-800 text-zinc-600'
              : set.completed
                ? 'bg-emerald-500 text-zinc-950'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
          }`}
        >
          {lockedByWarmup ? (
            <Lock className="h-4 w-4" />
          ) : (
            <Check className="h-4 w-4 stroke-[2.5]" />
          )}
        </button>
      </div>
    </div>
  );
}
