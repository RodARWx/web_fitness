'use client';

import { X, ShieldCheck, ArrowLeftRight } from 'lucide-react';

export interface QuickAlternativeOption {
  id: string;
  name: string;
  muscleGroup: string;
}

interface ExerciseGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  exerciseName: string;
  mediaUrl: string | null;
  biomechanicsNotes: string[];
  quickAlternatives: QuickAlternativeOption[];
  onSelectAlternative: (newExerciseId: string) => void;
  swapping: boolean;
}

export function ExerciseGuideModal({
  isOpen,
  onClose,
  exerciseName,
  mediaUrl,
  biomechanicsNotes,
  quickAlternatives,
  onSelectAlternative,
  swapping,
}: ExerciseGuideModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-950 p-5 sm:max-w-lg sm:rounded-3xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Guía Biomecánica Segura
            </span>
            <h2 className="mt-1.5 text-lg font-bold text-white">
              {exerciseName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-zinc-900 p-2 text-zinc-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {mediaUrl && (
          <div className="mb-4 overflow-hidden rounded-2xl border border-zinc-800 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mediaUrl}
              alt={exerciseName}
              className="mx-auto max-h-52 w-auto object-contain"
            />
          </div>
        )}

        <div className="mb-5 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Cues técnicos clave
          </h3>
          {biomechanicsNotes.map((note, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-sm text-zinc-200"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-xs font-bold text-blue-400">
                {idx + 1}
              </span>
              <span>{note}</span>
            </div>
          ))}
        </div>

        <div className="border-t border-zinc-800 pt-4">
          <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <ArrowLeftRight className="h-3.5 w-3.5" />
            ¿Máquina ocupada? Alternativa rápida
          </h3>
          {quickAlternatives.length === 0 ? (
            <p className="text-xs text-zinc-500">
              No hay alternativas configuradas operativas en este gimnasio.
            </p>
          ) : (
            <div className="space-y-2">
              {quickAlternatives.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  disabled={swapping}
                  onClick={() => onSelectAlternative(alt.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-left text-sm font-medium text-white hover:border-amber-500/50 active:bg-zinc-800 disabled:opacity-50"
                >
                  <span>{alt.name}</span>
                  <span className="text-xs text-amber-400">Cambiar →</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
