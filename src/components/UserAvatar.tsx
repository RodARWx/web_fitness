'use client';

import { getContrastTextColor } from '@/lib/theme';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  accentColor?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
};

export function UserAvatar({
  name,
  avatarUrl,
  accentColor = '#3b82f6',
  size = 'md',
  className = '',
}: UserAvatarProps) {
  const bg = accentColor || '#3b82f6';
  const textColor = getContrastTextColor(bg);
  const initial = (name?.trim()?.[0] ?? '?').toUpperCase();

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border-2 flex items-center justify-center font-bold select-none ${SIZE_CLASSES[size]} ${className}`}
      style={{
        borderColor: bg,
        backgroundColor: avatarUrl ? '#18181b' : bg,
        color: textColor,
      }}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt={name || 'Avatar'}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}
