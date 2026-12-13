'use client';

import { LogOut } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import { CheckInView } from '@/components/CheckInView';
import { PageSkeleton } from '@/components/PageSkeleton';
import { ProfileOption, ProfileSelector } from '@/components/ProfileSelector';
import { invalidateCache, useCachedFetch } from '@/lib/clientCache';
import { getProfileTheme } from '@/lib/theme';

interface AuthMeResponse {
  activeUser: ProfileOption | null;
  profiles: ProfileOption[];
}

export default function SoloPage() {
  const { data, loading, refresh, mutate } = useCachedFetch<AuthMeResponse>(
    '/api/auth/me',
    { staleTimeMs: 30_000 }
  );

  const activeUser = data?.activeUser ?? null;
  const profiles = data?.profiles ?? [];

  const handleSwitchProfile = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    mutate((prev) => ({
      activeUser: null,
      profiles: prev?.profiles ?? [],
    }));
    invalidateCache('/api/checkin/options');
  };

  if (loading && !data) {
    return (
      <>
        <PageSkeleton cards={3} />
        <BottomNav />
      </>
    );
  }

  if (!activeUser) {
    return (
      <>
        <ProfileSelector
          profiles={profiles}
          onAuthenticated={() => {
            invalidateCache('/api/checkin/options');
            void refresh();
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
