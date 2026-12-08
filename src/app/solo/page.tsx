'use client';

import { useCallback, useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import { CheckInView } from '@/components/CheckInView';
import { ProfileOption, ProfileSelector } from '@/components/ProfileSelector';

import { getProfileTheme } from '@/lib/theme';

export default function SoloPage() {
  const [loading, setLoading] = useState(true);
  const [activeUser, setActiveUser] = useState<ProfileOption | null>(null);
  const [profiles, setProfiles] = useState<ProfileOption[]>([]);

  const loadAuth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json();
      setActiveUser(data.activeUser ?? null);
      setProfiles(data.profiles ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAuth();
  }, [loadAuth]);

  const handleSwitchProfile = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setActiveUser(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
        Cargando perfiles...
      </div>
    );
  }

  if (!activeUser) {
    return (
      <>
        <ProfileSelector
          profiles={profiles}
          onAuthenticated={() => {
            void loadAuth();
          }}
        />
        <BottomNav />
      </>
    );
  }

  const theme = getProfileTheme(activeUser.themePreset, activeUser.accentColor);

  return (
    <div className="min-h-screen" style={{ backgroundColor: theme.bgHex }}>
      <div className="mx-auto flex w-full max-w-md justify-end px-4 pt-4 md:max-w-3xl md:pt-20 lg:max-w-5xl">
        <button
          type="button"
          onClick={handleSwitchProfile}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Cambiar perfil
        </button>
      </div>
      <CheckInView
        userName={activeUser.name}
        accentColor={activeUser.accentColor}
        themePreset={activeUser.themePreset}
      />
      <BottomNav />
    </div>
  );
}
