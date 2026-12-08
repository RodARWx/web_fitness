'use client';

import { useEffect } from 'react';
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
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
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
