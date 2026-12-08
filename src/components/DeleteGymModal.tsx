'use client';

import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface DeleteGymModalProps {
  gym: { id: string; name: string } | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteGymModal({
  gym,
  onClose,
  onDeleted,
}: DeleteGymModalProps) {
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!gym) return null;

  const isConfirmed =
    confirmText.trim().toLowerCase() === gym.name.trim().toLowerCase();

  const handleDelete = async () => {
    if (!isConfirmed || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/gyms/${gym.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se pudo eliminar el gimnasio.');
        return;
      }
      setConfirmText('');
      onDeleted();
    } catch {
      setError('Error de conexión.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-sm rounded-3xl border border-red-500/30 bg-zinc-950 p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 text-red-400">
            <AlertTriangle className="h-5 w-5" />
            <h2 className="text-base font-bold text-white">
              Eliminar Gimnasio
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmText('');
              setError(null);
              onClose();
            }}
            className="rounded-full bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-zinc-300">
          Esta acción eliminará permanentemente a{' '}
          <strong className="text-white">{gym.name}</strong> y su inventario de
          máquinas.
        </p>

        <div className="space-y-1.5">
          <label className="block text-[11px] text-zinc-400">
            Para confirmar, escribe{' '}
            <strong className="text-red-300">{gym.name}</strong>:
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => {
              setConfirmText(e.target.value);
              setError(null);
            }}
            placeholder={gym.name}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-xl border border-red-500/30 bg-red-950/30 p-2.5 text-xs text-red-300">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setConfirmText('');
              setError(null);
              onClose();
            }}
            className="flex-1 rounded-xl border border-zinc-700 py-2.5 text-xs font-semibold text-zinc-300"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!isConfirmed || deleting}
            onClick={handleDelete}
            className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white disabled:opacity-35"
          >
            {deleting ? 'Eliminando...' : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}
