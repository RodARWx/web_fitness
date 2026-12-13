'use client';

import { useEffect } from 'react';
import { fetchWithDedup } from '@/lib/clientCache';
import { applyGlobalTheme, parseThemePreset } from '@/lib/theme';

export function ThemeSync() {
  useEffect(() => {
    try {
      const raw = localStorage.getItem('duofit_theme_v2');
      if (raw) {
        const parsed = JSON.parse(raw) as {
          bgHex?: string;
          cardHex?: string;
          accentHex?: string;
        };
        applyGlobalTheme(parsed);
      }
    } catch {
      // ignore
    }

    let cancelled = false;
    fetchWithDedup<{
      activeUser?: { themePreset?: string; accentColor?: string } | null;
      profiles?: { themePreset?: string; accentColor?: string }[];
    }>('/api/auth/me')
      .then((data) => {
        if (cancelled || !data) return;
        const target = data.activeUser ?? data.profiles?.[0];
        if (target) {
          const { bgHex, cardHex } = parseThemePreset(target.themePreset);
          applyGlobalTheme({
            bgHex,
            cardHex,
            accentHex: target.accentColor,
          });
        }
      })
      .catch(() => {
        // ignore network errors
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
