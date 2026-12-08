'use client';

import { useCallback, useEffect, useState } from 'react';
import { Ruler, Plus, Trash2 } from 'lucide-react';
import { ProfileTheme } from '@/lib/theme';

interface MeasurementEntry {
  id: string;
  recordedAt: string;
  weightKg: number;
  bodyFatPct: number | null;
  waistCm: number | null;
  hipCm: number | null;
  chestCm: number | null;
  armCm: number | null;
  thighCm: number | null;
}

interface BodyMeasurementsCardProps {
  userId: string;
  userName: string;
  theme: ProfileTheme;
}

export function BodyMeasurementsCard({
  userId,
  userName,
  theme,
}: BodyMeasurementsCardProps) {
  const [measurements, setMeasurements] = useState<MeasurementEntry[]>([]);
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [hipCm, setHipCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [armCm, setArmCm] = useState('');
  const [thighCm, setThighCm] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMeasurements = useCallback(async () => {
    if (!userId) return;
    const res = await fetch(`/api/profile/${userId}/measurements`, {
      cache: 'no-store',
    });
    const data = await res.json();
    setMeasurements(data.measurements ?? []);
    if (data.heightCm) setHeightCm(String(data.heightCm));
    const latest: MeasurementEntry | undefined = data.measurements?.[0];
    if (latest) {
      setWeightKg(String(latest.weightKg));
      setBodyFatPct(latest.bodyFatPct ? String(latest.bodyFatPct) : '');
      setWaistCm(latest.waistCm ? String(latest.waistCm) : '');
      setHipCm(latest.hipCm ? String(latest.hipCm) : '');
      setChestCm(latest.chestCm ? String(latest.chestCm) : '');
      setArmCm(latest.armCm ? String(latest.armCm) : '');
      setThighCm(latest.thighCm ? String(latest.thighCm) : '');
    } else {
      setWeightKg('');
      setBodyFatPct('');
      setWaistCm('');
      setHipCm('');
      setChestCm('');
      setArmCm('');
      setThighCm('');
    }
  }, [userId]);

  useEffect(() => {
    void loadMeasurements();
  }, [loadMeasurements]);

  const handleSave = async () => {
    if (!weightKg || saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/profile/${userId}/measurements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          heightCm: heightCm ? Number(heightCm) : null,
          weightKg: Number(weightKg),
          bodyFatPct: bodyFatPct ? Number(bodyFatPct) : null,
          waistCm: waistCm ? Number(waistCm) : null,
          hipCm: hipCm ? Number(hipCm) : null,
          chestCm: chestCm ? Number(chestCm) : null,
          armCm: armCm ? Number(armCm) : null,
          thighCm: thighCm ? Number(thighCm) : null,
        }),
      });
      if (res.ok) {
        await loadMeasurements();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (measurementId: string) => {
    await fetch(
      `/api/profile/${userId}/measurements?measurementId=${measurementId}`,
      { method: 'DELETE' }
    );
    void loadMeasurements();
  };

  const latest = measurements[0];
  const prev = measurements[1];
  const weightDiff =
    latest && prev ? Number((latest.weightKg - prev.weightKg).toFixed(1)) : null;

  return (
    <section
      className={`rounded-2xl border p-4 space-y-3 ${theme.cardBorder} ${theme.cardBg}`}
    >
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
          <Ruler className="h-3.5 w-3.5" />
          Peso y Medidas de {userName}
        </h2>
        {latest && (
          <span className="text-xs font-bold text-white">
            {latest.weightKg} kg
            {weightDiff !== null && weightDiff !== 0 && (
              <span
                className={`ml-1 text-[11px] ${
                  weightDiff < 0 ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                ({weightDiff > 0 ? `+${weightDiff}` : weightDiff})
              </span>
            )}
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <label className="mb-1 block text-[10px] text-zinc-400">
            Peso (kg) *
          </label>
          <input
            type="number"
            step="0.1"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            placeholder="68.5"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-center text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] text-zinc-400">
            Estatura (cm)
          </label>
          <input
            type="number"
            step="1"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            placeholder="170"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-center text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] text-zinc-400">
            % Grasa
          </label>
          <input
            type="number"
            step="0.1"
            value={bodyFatPct}
            onChange={(e) => setBodyFatPct(e.target.value)}
            placeholder="18.0"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-center text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-5 gap-1.5 text-xs">
        <div>
          <label className="mb-1 block text-center text-[10px] text-zinc-400">
            Cintura
          </label>
          <input
            type="number"
            step="0.5"
            value={waistCm}
            onChange={(e) => setWaistCm(e.target.value)}
            placeholder="cm"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-1.5 py-1.5 text-center text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-center text-[10px] text-zinc-400">
            Cadera
          </label>
          <input
            type="number"
            step="0.5"
            value={hipCm}
            onChange={(e) => setHipCm(e.target.value)}
            placeholder="cm"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-1.5 py-1.5 text-center text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-center text-[10px] text-zinc-400">
            Pecho
          </label>
          <input
            type="number"
            step="0.5"
            value={chestCm}
            onChange={(e) => setChestCm(e.target.value)}
            placeholder="cm"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-1.5 py-1.5 text-center text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-center text-[10px] text-zinc-400">
            Brazo
          </label>
          <input
            type="number"
            step="0.5"
            value={armCm}
            onChange={(e) => setArmCm(e.target.value)}
            placeholder="cm"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-1.5 py-1.5 text-center text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-center text-[10px] text-zinc-400">
            Muslo
          </label>
          <input
            type="number"
            step="0.5"
            value={thighCm}
            onChange={(e) => setThighCm(e.target.value)}
            placeholder="cm"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-1.5 py-1.5 text-center text-white"
          />
        </div>
      </div>

      <button
        type="button"
        disabled={!weightKg || saving}
        onClick={handleSave}
        className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition disabled:opacity-40 ${theme.primaryBtn}`}
      >
        <Plus className="h-3.5 w-3.5" />
        {saving ? 'Registrando...' : 'Registrar Peso y Medidas'}
      </button>

      {measurements.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Historial reciente
          </p>
          {measurements.slice(0, 4).map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-xl bg-zinc-950/70 px-3 py-1.5 text-[11px] text-zinc-300"
            >
              <div>
                <span className="font-bold text-white">{m.weightKg} kg</span>
                {m.waistCm && (
                  <span className="ml-2 text-zinc-400">
                    Cint: {m.waistCm}cm
                  </span>
                )}
                {m.hipCm && (
                  <span className="ml-2 text-zinc-400">Cad: {m.hipCm}cm</span>
                )}
                {m.armCm && (
                  <span className="ml-2 text-zinc-400">Br: {m.armCm}cm</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-500">
                  {new Date(m.recordedAt).toLocaleDateString('es-EC', {
                    day: '2-digit',
                    month: 'short',
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(m.id)}
                  className="text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
