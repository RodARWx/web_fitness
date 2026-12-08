export interface ProfileTheme {
  preset: 'crimson_black' | 'pastel_pink';
  accentHex: string;
  pageBg: string;
  cardBorder: string;
  cardBg: string;
  primaryBtn: string;
  badgeBg: string;
  badgeText: string;
  headingAccent: string;
}

export function getProfileTheme(themePreset?: string | null): ProfileTheme {
  if (themePreset === 'pastel_pink') {
    return {
      preset: 'pastel_pink',
      accentHex: '#f9a8d4', // Rosado pastel
      pageBg: 'bg-zinc-950',
      cardBorder: 'border-pink-300/30',
      cardBg: 'bg-pink-950/15',
      primaryBtn:
        'bg-pink-300 text-zinc-950 hover:bg-pink-200 shadow-pink-300/20',
      badgeBg: 'bg-pink-300/20',
      badgeText: 'text-pink-200',
      headingAccent: 'text-pink-300',
    };
  }

  // Rodrigo: Rojo con negro
  return {
    preset: 'crimson_black',
    accentHex: '#dc2626',
    pageBg: 'bg-black',
    cardBorder: 'border-red-600/35',
    cardBg: 'bg-red-950/20',
    primaryBtn: 'bg-red-600 text-white hover:bg-red-500 shadow-red-600/25',
    badgeBg: 'bg-red-600/20',
    badgeText: 'text-red-400',
    headingAccent: 'text-red-500',
  };
}
