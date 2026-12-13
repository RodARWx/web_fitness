'use client';

export function PageSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="mx-auto w-full max-w-md space-y-4 px-4 pb-28 pt-6 md:max-w-3xl md:pb-12 md:pt-24 lg:max-w-5xl">
      <div className="space-y-2">
        <div className="h-3 w-28 animate-pulse rounded bg-zinc-800" />
        <div className="h-7 w-48 animate-pulse rounded-lg bg-zinc-800" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-2xl border border-zinc-800/80 bg-zinc-900/60"
          />
        ))}
      </div>
    </div>
  );
}
