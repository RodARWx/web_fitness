'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Trophy, User, Users, MapPin, Calendar } from 'lucide-react';
import { fetchWithDedup, getCachedData } from '@/lib/clientCache';

const TAB_PREFETCH_ENDPOINTS: Record<string, string[]> = {
  '/': ['/api/dashboard', '/api/notifications/inbox'],
  '/solo': ['/api/auth/me', '/api/checkin/options'],
  '/together': ['/api/together/options'],
  '/schedule': ['/api/schedule'],
  '/gyms': ['/api/gyms'],
};

function prefetchTab(href: string) {
  const endpoints = TAB_PREFETCH_ENDPOINTS[href];
  if (!endpoints) return;
  for (const url of endpoints) {
    if (getCachedData(url) === undefined) {
      void fetchWithDedup(url).catch(() => undefined);
    }
  }
}

export function BottomNav() {
  const pathname = usePathname();

  useEffect(() => {
    const timer = setTimeout(() => {
      for (const href of Object.keys(TAB_PREFETCH_ENDPOINTS)) {
        if (href !== pathname) {
          prefetchTab(href);
        }
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [pathname]);

  const items = [
    { href: '/', label: 'Inicio', icon: Trophy, active: pathname === '/' },
    {
      href: '/solo',
      label: 'Solo',
      icon: User,
      active:
        pathname === '/solo' ||
        (pathname.startsWith('/workout/') &&
          !pathname.startsWith('/workout/together')),
    },
    {
      href: '/together',
      label: 'Juntos',
      icon: Users,
      active:
        pathname === '/together' || pathname.startsWith('/workout/together'),
    },
    {
      href: '/schedule',
      label: 'Agenda',
      icon: Calendar,
      active: pathname === '/schedule',
    },
    {
      href: '/gyms',
      label: 'Gyms',
      icon: MapPin,
      active: pathname === '/gyms',
    },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-800 bg-zinc-900/95 backdrop-blur-md md:bottom-auto md:left-1/2 md:right-auto md:top-3 md:w-auto md:min-w-[540px] md:-translate-x-1/2 md:rounded-2xl md:border md:shadow-2xl"
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-1 py-2 md:max-w-none md:px-4 md:py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
              <Link
                key={item.href}
                href={item.href}
                onMouseEnter={() => prefetchTab(item.href)}
                onTouchStart={() => prefetchTab(item.href)}
                style={
                  item.active
                    ? {
                        backgroundColor: 'var(--app-accent, #3b82f6)',
                        color: 'var(--app-accent-text, #ffffff)',
                      }
                    : undefined
                }
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[11px] font-medium transition md:px-3.5 ${
                  item.active
                    ? 'font-bold shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
