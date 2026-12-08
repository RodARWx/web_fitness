'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Target, Palette, Check, Dumbbell } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import { BodyMeasurementsCard } from '@/components/BodyMeasurementsCard';
import { WebPushSetup } from '@/components/WebPushSetup';
import { TRAINING_GOAL_PRESETS, TrainingGoalType } from '@/domain';
import { getProfileTheme } from '@/lib/theme';

interface ProfileRecord {
  id: string;
  name: string;
  slug: string;
  email: string | null;
  whatsappPhone: string | null;
  notifyEmail: boolean;
  notifyWhatsapp: boolean;
  trainingGoal: TrainingGoalType;
  themePreset: string;
  accentColor: string;
  onboarded: boolean;
}

export default function ProfileSetupPage() {
  const [profiles, setProfiles] = useState<ProfileRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [trainingGoal, setTrainingGoal] =
    useState<TrainingGoalType>('HYPERTROPHY');
  const [themePreset, setThemePreset] = useState('crimson_black');

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const hydrateForm = (p: ProfileRecord) => {
    setName(p.name);
    setTrainingGoal(p.trainingGoal);
    setThemePreset(p.themePreset);
  };

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json();
      const list: ProfileRecord[] = data.profiles ?? [];
      setProfiles(list);
      const initial =
        list.find((p) => p.id === data.activeUser?.id) ?? list[0];
      if (initial) {
        setSelectedId(initial.id);
        hydrateForm(initial);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const handleSelectProfile = (p: ProfileRecord) => {
    setSelectedId(p.id);
    hydrateForm(p);
    setSavedMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch(`/api/profile/${selectedId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          trainingGoal,
          themePreset,
        }),
      });
      if (res.ok) {
        setSavedMsg('¡Perfil guardado correctamente!');
        await loadProfiles();
      }
    } finally {
      setSaving(false);
    }
  };

  const theme = getProfileTheme(themePreset);
  const goalInfo = TRAINING_GOAL_PRESETS[trainingGoal];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
        Cargando perfiles...
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${theme.pageBg}`}>
      <div className="mx-auto max-w-md space-y-5 px-4 pb-28 pt-6">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Registro & Preferencias
            </p>
            <h1 className="text-2xl font-bold text-white">
              Perfiles y Objetivos
            </h1>
          </div>
          <Link
            href="/routines"
            className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200"
          >
            <Dumbbell className="h-3.5 w-3.5" />
            Rutinas
          </Link>
        </header>

        {/* Selector de quién editar */}
        <div className="grid grid-cols-2 gap-2">
          {profiles.map((p) => {
            const active = p.id === selectedId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectProfile(p)}
                style={{ borderColor: active ? p.accentColor : undefined }}
                className={`rounded-2xl border-2 p-3 text-center transition ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                <p className="font-bold">{p.name}</p>
                <p className="text-[11px] text-zinc-400">
                  {TRAINING_GOAL_PRESETS[p.trainingGoal]?.label}
                </p>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Datos y Notificaciones Web */}
          <section
            className={`rounded-2xl border p-4 space-y-3 ${theme.cardBorder} ${theme.cardBg}`}
          >
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Perfil y Notificaciones Web
            </h2>

            {selectedId && (
              <WebPushSetup userId={selectedId} userName={name || 'Perfil'} />
            )}

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Nombre</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </div>
          </section>

          {/* Objetivo de Entrenamiento */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              <Target className="h-3.5 w-3.5" />
              Objetivo Principal
            </h2>

            <div className="grid grid-cols-2 gap-2">
              {Object.values(TRAINING_GOAL_PRESETS).map((preset) => {
                const selected = trainingGoal === preset.goal;
                return (
                  <button
                    key={preset.goal}
                    type="button"
                    onClick={() => setTrainingGoal(preset.goal)}
                    className={`rounded-xl border p-2.5 text-left text-xs transition ${
                      selected
                        ? `${theme.cardBorder} bg-zinc-800 text-white`
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                    }`}
                  >
                    <p className="font-bold">{preset.label}</p>
                    <p className="mt-0.5 text-[10px] text-zinc-400">
                      {preset.shortDesc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-zinc-950/80 p-3 text-[11px] text-zinc-300 space-y-1">
              <p className="font-semibold text-white">
                Parámetros científicos ({goalInfo.label}):
              </p>
              <p>{goalInfo.scienceSummary}</p>
              <p className="text-zinc-400">
                Tier 1: {goalInfo.byTier[1].targetSets}x
                {goalInfo.byTier[1].targetRepsMin}-
                {goalInfo.byTier[1].targetRepsMax} •{' '}
                {goalInfo.byTier[1].restSeconds}s • RPE{' '}
                {goalInfo.byTier[1].targetRpe}
              </p>
            </div>
          </section>

          {/* Paleta de Color y PIN */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              <Palette className="h-3.5 w-3.5" />
              Tema Visual
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setThemePreset('crimson_black')}
                className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs ${
                  themePreset === 'crimson_black'
                    ? 'border-red-600 bg-black text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                <span className="h-4 w-4 rounded-full bg-red-600 ring-2 ring-black" />
                Rojo con Negro
              </button>

              <button
                type="button"
                onClick={() => setThemePreset('pastel_pink')}
                className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs ${
                  themePreset === 'pastel_pink'
                    ? 'border-pink-300 bg-pink-950/30 text-pink-100'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                <span className="h-4 w-4 rounded-full bg-pink-300" />
                Rosado Pastel
              </button>
            </div>
          </section>

          {savedMsg && (
            <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-400">
              <Check className="h-4 w-4" />
              {savedMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className={`w-full rounded-2xl py-3.5 text-sm font-bold shadow-lg transition ${theme.primaryBtn}`}
          >
            {saving ? 'Guardando...' : 'Guardar Perfil'}
          </button>
        </form>

        {selectedId && (
          <BodyMeasurementsCard
            userId={selectedId}
            userName={name || 'Perfil'}
            theme={theme}
          />
        )}
      </div>
      <BottomNav />
    </div>
  );
}
