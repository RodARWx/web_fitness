'use client';

import { useEffect, useRef, useState } from 'react';
import { Timer, Pause, Play, X, Plus, Minus } from 'lucide-react';

interface RestTimerProps {
  initialSeconds: number;
  triggerKey: number;
  onClose: () => void;
}

export function RestTimer({
  initialSeconds,
  triggerKey,
  onClose,
}: RestTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(true);
  const alertedRef = useRef(false);

  useEffect(() => {
    setSecondsLeft(initialSeconds);
    setIsRunning(true);
    alertedRef.current = false;
  }, [initialSeconds, triggerKey]);

  useEffect(() => {
    if (!isRunning) return;
    if (secondsLeft <= 0) {
      if (!alertedRef.current) {
        alertedRef.current = true;
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate([200, 100, 200]);
        }
      }
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, secondsLeft]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="fixed bottom-16 left-0 right-0 z-30 mx-auto max-w-md px-3 pb-2 md:bottom-24 md:max-w-xl">
      <div
        className={`flex items-center justify-between rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md ${
          secondsLeft === 0
            ? 'border-emerald-500/60 bg-emerald-950/95 text-emerald-100'
            : 'border-zinc-700 bg-zinc-900/95 text-white'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <Timer className="h-5 w-5 text-blue-400" />
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-400">
              {secondsLeft === 0 ? '¡Descanso terminado!' : 'Descanso'}
            </p>
            <p className="font-mono text-xl font-bold leading-none">
              {formatted}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSecondsLeft((s) => Math.max(0, s - 15))}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-xs text-zinc-200 active:bg-zinc-700"
            title="-15s"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSecondsLeft((s) => s + 15)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-xs text-zinc-200 active:bg-zinc-700"
            title="+15s"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsRunning((r) => !r)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white active:bg-blue-500"
          >
            {isRunning ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800/80 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
