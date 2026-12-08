'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Trophy, User, Users, MapPin, Calendar } from 'lucide-react';

export function BottomNav() {
  const pathname = usePathname();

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
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-md items-center justify-around py-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[11px] font-medium transition ${
                item.active
                  ? 'text-blue-400'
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
