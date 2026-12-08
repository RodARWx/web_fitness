'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { UserAvatar } from '@/components/UserAvatar';

export interface ProfileOption {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
  themePreset?: string;
  avatarUrl?: string | null;
}

interface ProfileSelectorProps {
  profiles: ProfileOption[];
  onAuthenticated: () => void;
}

export function ProfileSelector({
  profiles,
  onAuthenticated,
}: ProfileSelectorProps) {
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);

  const handleSelect = async (slug: string) => {
    if (loadingSlug) return;
    setLoadingSlug(slug);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      if (res.ok) {
        onAuthenticated();
      }
    } finally {
      setLoadingSlug(null);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-8 md:max-w-2xl">
      <div className="mb-8 text-center">
        <span className="inline-block rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Entrenar Solo
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
          ¿Quién entrena hoy?
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Toca tu perfil para cargar tu rutina y pesos.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {profiles.map((profile) => {
          const isLoading = loadingSlug === profile.slug;
          return (
            <button
              key={profile.id}
              type="button"
              disabled={Boolean(loadingSlug)}
              onClick={() => handleSelect(profile.slug)}
              style={{ borderColor: `${profile.accentColor}66` }}
              className="flex items-center justify-between rounded-2xl border-2 bg-zinc-900/80 p-4 text-left transition active:scale-[0.99] disabled:opacity-60"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <UserAvatar
                  name={profile.name}
                  avatarUrl={profile.avatarUrl}
                  accentColor={profile.accentColor}
                  size="lg"
                />
                <div className="min-w-0">
                  <p className="text-base font-bold text-white">
                    {profile.name}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {isLoading ? 'Cargando perfil...' : 'Entrar a entrenar'}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-zinc-400" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
