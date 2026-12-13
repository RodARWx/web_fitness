'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Target,
  Palette,
  Check,
  Dumbbell,
  Camera,
  Trash2,
} from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import { BodyMeasurementsCard } from '@/components/BodyMeasurementsCard';
import { UserAvatar } from '@/components/UserAvatar';
import { WebPushSetup } from '@/components/WebPushSetup';
import { useCachedFetch } from '@/lib/clientCache';
import { TRAINING_GOAL_PRESETS, TrainingGoalType } from '@/domain';
import {
  BG_COLOR_SWATCHES,
  CARD_COLOR_SWATCHES,
  COLOR_SWATCHES,
  THEME_PRESETS,
  applyGlobalTheme,
  getProfileTheme,
  isValidHexColor,
  parseThemePreset,
  serializeThemePreset,
} from '@/lib/theme';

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
  avatarUrl: string | null;
  onboarded: boolean;
}

/**
 * Redimensiona y recorta al centro una imagen a 256x256 JPEG comprimido
 * para guardarla como avatar ligero sin requerir storage externo.
 */
async function compressAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Formato de imagen no válido.'));
    el.src = dataUrl;
  });

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo procesar la imagen.');

  const minSide = Math.min(img.width, img.height);
  const sx = (img.width - minSide) / 2;
  const sy = (img.height - minSide) / 2;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

  return canvas.toDataURL('image/jpeg', 0.82);
}

export default function ProfileSetupPage() {
  const {
    data: authData,
    loading,
    refresh: refreshProfiles,
  } = useCachedFetch<{
    activeUser?: { id: string } | null;
    profiles?: ProfileRecord[];
  }>('/api/auth/me', { staleTimeMs: 30_000 });

  const profiles = authData?.profiles ?? [];
  const [selectedId, setSelectedId] = useState<string>('');

  const [name, setName] = useState('');
  const [trainingGoal, setTrainingGoal] =
    useState<TrainingGoalType>('HYPERTROPHY');
  const [themePreset, setThemePreset] = useState('crimson_black');
  const [accentColor, setAccentColor] = useState('#dc2626');
  const [hexInput, setHexInput] = useState('#dc2626');
  const [bgColor, setBgColor] = useState('#000000');
  const [bgHexInput, setBgHexInput] = useState('#000000');
  const [cardColor, setCardColor] = useState('#141417');
  const [cardHexInput, setCardHexInput] = useState('#141417');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hydrateForm = (p: ProfileRecord) => {
    setName(p.name);
    setTrainingGoal(p.trainingGoal);
    const parsed = parseThemePreset(p.themePreset);
    setThemePreset(parsed.presetId);
    setBgColor(parsed.bgHex);
    setBgHexInput(parsed.bgHex);
    setCardColor(parsed.cardHex);
    setCardHexInput(parsed.cardHex);
    const color = isValidHexColor(p.accentColor) ? p.accentColor : '#dc2626';
    setAccentColor(color);
    setHexInput(color);
    applyGlobalTheme({
      bgHex: parsed.bgHex,
      cardHex: parsed.cardHex,
      accentHex: color,
    });
    setAvatarUrl(p.avatarUrl ?? null);
    setPhotoError(null);
  };

  useEffect(() => {
    if (profiles.length === 0) return;
    setSelectedId((prev) => {
      const target =
        profiles.find((p) => p.id === prev) ??
        profiles.find((p) => p.id === authData?.activeUser?.id) ??
        profiles[0];
      if (target && target.id !== prev) {
        hydrateForm(target);
        return target.id;
      }
      return prev || target?.id || '';
    });
  }, [profiles, authData?.activeUser?.id]);

  const loadProfiles = async () => {
    await refreshProfiles();
  };

  const persistActiveProfile = async (slug?: string) => {
    if (!slug) return;
    try {
      await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
    } catch {
      // ignore
    }
  };

  const handleSelectProfile = (p: ProfileRecord) => {
    setSelectedId(p.id);
    hydrateForm(p);
    setSavedMsg(null);
    void persistActiveProfile(p.slug);
  };

  const handleSelectPreset = (
    presetId: string,
    defaultAccent: string,
    previewBg: string,
    previewCard: string
  ) => {
    setThemePreset(presetId);
    setAccentColor(defaultAccent);
    setHexInput(defaultAccent);
    setBgColor(previewBg);
    setBgHexInput(previewBg);
    setCardColor(previewCard);
    setCardHexInput(previewCard);
    applyGlobalTheme({
      bgHex: previewBg,
      cardHex: previewCard,
      accentHex: defaultAccent,
    });
  };

  const handleHexChange = (val: string) => {
    setHexInput(val);
    if (isValidHexColor(val)) {
      const normalized = val.trim().toLowerCase();
      setAccentColor(normalized);
      applyGlobalTheme({ bgHex: bgColor, cardHex: cardColor, accentHex: normalized });
    }
  };

  const handleBgHexChange = (val: string) => {
    setBgHexInput(val);
    if (isValidHexColor(val)) {
      const normalized = val.trim().toLowerCase();
      setBgColor(normalized);
      applyGlobalTheme({ bgHex: normalized, cardHex: cardColor, accentHex: accentColor });
    }
  };

  const handleCardHexChange = (val: string) => {
    setCardHexInput(val);
    if (isValidHexColor(val)) {
      const normalized = val.trim().toLowerCase();
      setCardColor(normalized);
      applyGlobalTheme({ bgHex: bgColor, cardHex: normalized, accentHex: accentColor });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const compressed = await compressAvatarFile(file);
      setAvatarUrl(compressed);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Error al procesar la foto.'
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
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
          themePreset: serializeThemePreset(themePreset, bgColor, cardColor),
          accentColor,
          avatarUrl,
        }),
      });
      if (res.ok) {
        const selected = profiles.find((p) => p.id === selectedId);
        await persistActiveProfile(selected?.slug);
        applyGlobalTheme({ bgHex: bgColor, cardHex: cardColor, accentHex: accentColor });
        setSavedMsg('¡Perfil guardado correctamente!');
        await loadProfiles();
      }
    } finally {
      setSaving(false);
    }
  };

  const theme = getProfileTheme(
    serializeThemePreset(themePreset, bgColor),
    accentColor
  );
  const goalInfo = TRAINING_GOAL_PRESETS[trainingGoal];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
        Cargando perfiles...
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: bgColor }}>
      <div className="mx-auto w-full max-w-md space-y-5 px-4 pb-36 pt-6 md:max-w-3xl md:pb-12 md:pt-24 lg:max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Registro & Preferencias
            </p>
            <h1 className="text-2xl font-bold text-white">
              Perfiles y Objetivos
            </h1>
          </div>
          <Link
            href="/routines"
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-700"
          >
            <Dumbbell className="h-3.5 w-3.5" />
            Rutinas
          </Link>
        </header>

        {/* Selector de quién editar */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:max-w-lg">
          {profiles.map((p) => {
            const active = p.id === selectedId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectProfile(p)}
                style={{
                  borderColor: active ? p.accentColor : undefined,
                  backgroundColor: active ? `${p.accentColor}14` : undefined,
                }}
                className={`flex items-center gap-2.5 rounded-2xl border-2 p-3 text-left transition ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <UserAvatar
                  name={p.name}
                  avatarUrl={p.avatarUrl}
                  accentColor={p.accentColor}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{p.name}</p>
                  <p className="truncate text-[11px] text-zinc-400">
                    {TRAINING_GOAL_PRESETS[p.trainingGoal]?.label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form onSubmit={handleSave} className="space-y-4 lg:col-span-7">
            {/* Foto de Perfil y Nombre */}
            <section
              className="rounded-2xl border p-4 space-y-4 bg-zinc-900/60"
              style={{ borderColor: theme.accentBorderHex }}
            >
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Foto de Perfil y Datos
              </h2>

              <div className="flex flex-wrap items-center gap-4">
                <UserAvatar
                  name={name || 'Perfil'}
                  avatarUrl={avatarUrl}
                  accentColor={theme.accentHex}
                  size="xl"
                />

                <div className="min-w-0 flex-1 space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white hover:border-zinc-500"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {avatarUrl ? 'Cambiar foto' : 'Subir foto'}
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl(null)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-950/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Quitar
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Se recorta automáticamente en formato cuadrado para tu avatar.
                  </p>
                  {photoError && (
                    <p className="text-[11px] font-medium text-red-400">
                      {photoError}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">Nombre</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>

              {selectedId && (
                <WebPushSetup userId={selectedId} userName={name || 'Perfil'} />
              )}
            </section>

            {/* Objetivo de Entrenamiento */}
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <Target className="h-3.5 w-3.5" />
                Objetivo Principal
              </h2>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {Object.values(TRAINING_GOAL_PRESETS).map((preset) => {
                  const selected = trainingGoal === preset.goal;
                  return (
                    <button
                      key={preset.goal}
                      type="button"
                      onClick={() => setTrainingGoal(preset.goal)}
                      style={{
                        borderColor: selected ? theme.accentHex : undefined,
                        backgroundColor: selected
                          ? theme.accentSoftBg
                          : undefined,
                      }}
                      className={`rounded-xl border p-2.5 text-left text-xs transition ${
                        selected
                          ? 'text-white'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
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

            {/* Personalización Completa de Colores */}
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  <Palette className="h-3.5 w-3.5" />
                  Personalización de Colores
                </h2>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: theme.accentHex,
                    color: theme.accentTextHex,
                  }}
                >
                  {theme.accentHex.toUpperCase()}
                </span>
              </div>

              {/* Temas Base */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-zinc-400">
                  Estilos predefinidos
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {THEME_PRESETS.map((preset) => {
                    const active = themePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          handleSelectPreset(
                            preset.id,
                            preset.defaultAccent,
                            preset.previewBg,
                            preset.previewCard
                          )
                        }
                        style={{
                          borderColor: active ? preset.defaultAccent : undefined,
                        }}
                        className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs transition ${
                          active
                            ? 'bg-zinc-950 text-white'
                            : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
                        }`}
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full ring-2 ring-zinc-800"
                          style={{ backgroundColor: preset.defaultAccent }}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{preset.label}</p>
                          <p className="truncate text-[10px] text-zinc-500">
                            {preset.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selector libre de color acento */}
              <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                <p className="text-[11px] font-medium text-zinc-400">
                  Color de acento personalizado
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_SWATCHES.map((swatch) => {
                    const isSelected =
                      accentColor.toLowerCase() === swatch.toLowerCase();
                    return (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => handleHexChange(swatch)}
                        aria-label={`Color ${swatch}`}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          isSelected
                            ? 'scale-110 border-white'
                            : 'border-zinc-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch }}
                      />
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <label className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => handleHexChange(e.target.value)}
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span>Elegir color</span>
                  </label>
                  <input
                    type="text"
                    value={hexInput}
                    onChange={(e) => handleHexChange(e.target.value)}
                    maxLength={7}
                    placeholder="#dc2626"
                    className="w-28 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Selector libre de color de fondo */}
              <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-medium text-zinc-400">
                    Color de fondo de la app
                  </p>
                  <span className="font-mono text-[10px] text-zinc-400">
                    {bgColor.toUpperCase()}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {BG_COLOR_SWATCHES.map((swatch) => {
                    const isSelected =
                      bgColor.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.label}
                        onClick={() => handleBgHexChange(swatch.hex)}
                        aria-label={`Fondo ${swatch.label}`}
                        className={`h-7 w-7 rounded-lg border-2 transition ${
                          isSelected
                            ? 'scale-110 border-white ring-2 ring-blue-500/60'
                            : 'border-zinc-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300">
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => handleBgHexChange(e.target.value)}
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span>Elegir fondo</span>
                  </label>
                  <input
                    type="text"
                    value={bgHexInput}
                    onChange={(e) => handleBgHexChange(e.target.value)}
                    maxLength={7}
                    placeholder="#09090b"
                    className="w-28 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Selector libre de color de tarjetas */}
              <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-medium text-zinc-400">
                    Color de tarjetas / cartas
                  </p>
                  <span className="font-mono text-[10px] text-zinc-400">
                    {cardColor.toUpperCase()}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {CARD_COLOR_SWATCHES.map((swatch) => {
                    const isSelected =
                      cardColor.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.label}
                        onClick={() => handleCardHexChange(swatch.hex)}
                        aria-label={`Tarjeta ${swatch.label}`}
                        className={`h-7 w-7 rounded-lg border-2 transition ${
                          isSelected
                            ? 'scale-110 border-white ring-2 ring-blue-500/60'
                            : 'border-zinc-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300">
                    <input
                      type="color"
                      value={cardColor}
                      onChange={(e) => handleCardHexChange(e.target.value)}
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span>Elegir tarjeta</span>
                  </label>
                  <input
                    type="text"
                    value={cardHexInput}
                    onChange={(e) => handleCardHexChange(e.target.value)}
                    maxLength={7}
                    placeholder="#18181b"
                    className="w-28 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-white focus:outline-none"
                  />
                </div>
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
              disabled={saving || !selectedId}
              style={{
                backgroundColor: theme.accentHex,
                color: theme.accentTextHex,
              }}
              className="w-full rounded-2xl py-3.5 text-sm font-bold shadow-lg transition hover:opacity-95 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Perfil'}
            </button>
          </form>

          <div className="lg:col-span-5">
            {selectedId && (
              <BodyMeasurementsCard
                userId={selectedId}
                userName={name || 'Perfil'}
                theme={theme}
              />
            )}
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
