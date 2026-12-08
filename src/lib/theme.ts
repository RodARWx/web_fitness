export type ThemePresetId =
  | 'crimson_black'
  | 'pastel_pink'
  | 'electric_blue'
  | 'emerald_dark'
  | 'royal_purple'
  | 'amber_gold'
  | 'obsidian_mono';

export interface ThemePresetMeta {
  id: ThemePresetId;
  label: string;
  description: string;
  defaultAccent: string;
  pageBg: string;
  previewBg: string;
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'crimson_black',
    label: 'Rojo con Negro',
    description: 'Negro profundo con acento carmesí',
    defaultAccent: '#dc2626',
    pageBg: 'bg-black',
    previewBg: '#000000',
  },
  {
    id: 'pastel_pink',
    label: 'Rosado Pastel',
    description: 'Carbón oscuro con rosa suave',
    defaultAccent: '#f9a8d4',
    pageBg: 'bg-zinc-950',
    previewBg: '#09090b',
  },
  {
    id: 'electric_blue',
    label: 'Azul Eléctrico',
    description: 'Noche azulada con acento cobalto',
    defaultAccent: '#3b82f6',
    pageBg: 'bg-slate-950',
    previewBg: '#020617',
  },
  {
    id: 'emerald_dark',
    label: 'Esmeralda Pro',
    description: 'Fondo oscuro con verde neón',
    defaultAccent: '#10b981',
    pageBg: 'bg-zinc-950',
    previewBg: '#09090b',
  },
  {
    id: 'royal_purple',
    label: 'Púrpura Nocturno',
    description: 'Estética violeta de alto contraste',
    defaultAccent: '#a855f7',
    pageBg: 'bg-zinc-950',
    previewBg: '#09090b',
  },
  {
    id: 'amber_gold',
    label: 'Oro Atlético',
    description: 'Negro carbón con dorado cálido',
    defaultAccent: '#f59e0b',
    pageBg: 'bg-neutral-950',
    previewBg: '#0a0a0a',
  },
  {
    id: 'obsidian_mono',
    label: 'Obsidiana Minimal',
    description: 'Monocromo limpio de alto contraste',
    defaultAccent: '#f4f4f5',
    pageBg: 'bg-black',
    previewBg: '#000000',
  },
];

export const COLOR_SWATCHES = [
  '#dc2626', // Rojo
  '#f9a8d4', // Rosa pastel
  '#ec4899', // Fucsia
  '#3b82f6', // Azul
  '#06b6d4', // Cian
  '#10b981', // Esmeralda
  '#84cc16', // Lima
  '#f59e0b', // Ámbar
  '#a855f7', // Púrpura
  '#f4f4f5', // Blanco
];

export function isValidHexColor(hex?: string | null): hex is string {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

/**
 * Calcula color de texto legible (#09090b o #ffffff) sobre un color hex dado.
 */
export function getContrastTextColor(hex: string): string {
  if (!isValidHexColor(hex)) return '#ffffff';
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.56 ? '#09090b' : '#ffffff';
}

export interface ProfileTheme {
  preset: ThemePresetId;
  accentHex: string;
  accentTextHex: string;
  accentSoftBg: string;
  accentBorderHex: string;
  pageBg: string;
  cardBorder: string;
  cardBg: string;
  primaryBtn: string;
  badgeBg: string;
  badgeText: string;
  headingAccent: string;
}

export function getProfileTheme(
  themePreset?: string | null,
  customAccentColor?: string | null
): ProfileTheme {
  const presetMeta =
    THEME_PRESETS.find((t) => t.id === themePreset) ?? THEME_PRESETS[0];

  const accentHex = isValidHexColor(customAccentColor)
    ? customAccentColor.trim().toLowerCase()
    : presetMeta.defaultAccent;

  const accentTextHex = getContrastTextColor(accentHex);

  return {
    preset: presetMeta.id,
    accentHex,
    accentTextHex,
    accentSoftBg: `${accentHex}24`,
    accentBorderHex: `${accentHex}59`,
    pageBg: presetMeta.pageBg,
    cardBorder: 'border-zinc-800',
    cardBg: 'bg-zinc-900/60',
    primaryBtn:
      presetMeta.id === 'pastel_pink'
        ? 'bg-pink-300 text-zinc-950 hover:bg-pink-200'
        : 'bg-red-600 text-white hover:bg-red-500',
    badgeBg: 'bg-zinc-800',
    badgeText: 'text-zinc-200',
    headingAccent: 'text-white',
  };
}
