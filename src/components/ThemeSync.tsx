'use client';

import { useEffect } from 'react';
import { applyGlobalBackground, isValidHexColor, parseThemePreset } from '@/lib/theme';

export function ThemeSync() {
  useEffect(() => {
    try {
      const cached = localStorage.getItem('duofit_bg_hex');
      if (isValidHexColor(cached)) {
        applyGlobalBackground(cached);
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
        if (target?.themePreset) {
          const { bgHex } = parseThemePreset(target.themePreset);
          applyGlobalBackground(bgHex);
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
