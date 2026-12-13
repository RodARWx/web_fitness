'use client';

import { useState } from 'react';
import { MapPin, Plus, Wrench, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import { DeleteGymModal } from '@/components/DeleteGymModal';
import {
  EditableGymData,
  EquipmentCatalogOption,
  NewGymWizard,
} from '@/components/NewGymWizard';
import { invalidateCache, useCachedFetch } from '@/lib/clientCache';

interface GymEquipmentItem {
  id: string;
  equipmentId: string;
  isOperational: boolean;
  equipment: { id: string; name: string };
}

interface GymItem {
  id: string;
  name: string;
  address: string | null;
  notes: string | null;
  equipment: GymEquipmentItem[];
}

export default function GymsPage() {
  const {
    data: gymsData,
    loading,
    refresh: loadGyms,
    mutate,
  } = useCachedFetch<{
    gyms?: GymItem[];
    equipmentCatalog?: EquipmentCatalogOption[];
  }>('/api/gyms');

  const gyms = gymsData?.gyms ?? [];
  const catalog = gymsData?.equipmentCatalog ?? [];
  const [showWizard, setShowWizard] = useState(false);
  const [editingGym, setEditingGym] = useState<EditableGymData | null>(null);
  const [deletingGym, setDeletingGym] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const toggleOperational = async (
    gymId: string,
    equipmentId: string,
    current: boolean
  ) => {
    mutate((prev) => ({
      ...prev,
      gyms: (prev?.gyms ?? []).map((g) =>
        g.id === gymId
          ? {
              ...g,
              equipment: g.equipment.map((eq) =>
                eq.equipmentId === equipmentId
                  ? { ...eq, isOperational: !current }
                  : eq
              ),
            }
          : g
      ),
    }));
    await fetch(`/api/gyms/${gymId}/equipment`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ equipmentId, isOperational: !current }),
    });
    invalidateCache('plan:');
    void loadGyms();
  };

  const openEdit = (gym: GymItem) => {
    setShowWizard(false);
    setEditingGym({
      id: gym.id,
      name: gym.name,
      address: gym.address,
      notes: gym.notes,
      equipmentIds: gym.equipment.map((e) => e.equipmentId),
    });
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-5 px-4 pb-36 pt-6 md:max-w-3xl md:pb-12 md:pt-24 lg:max-w-5xl">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Inventario Multi-Gimnasio
          </p>
          <h1 className="text-2xl font-bold text-white">Nuestros Gyms</h1>
        </div>
        {!showWizard && !editingGym && (
          <button
            type="button"
            onClick={() => setShowWizard(true)}
            className="btn-accent flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            <Plus className="h-4 w-4" />
            Nuevo Gym
          </button>
        )}
      </header>

      {(showWizard || editingGym) && (
        <NewGymWizard
          key={editingGym?.id ?? 'new'}
          equipmentCatalog={catalog}
          initialGym={editingGym}
          onCancel={() => {
            setShowWizard(false);
            setEditingGym(null);
          }}
          onCreated={() => {
            setShowWizard(false);
            setEditingGym(null);
            void loadGyms();
          }}
        />
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-zinc-400">
          Cargando gimnasios...
        </p>
      ) : gyms.length === 0 ? (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-950/60 text-zinc-200">
            <Plus className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white">
              Aún no hay gimnasios registrados
            </h2>
            <p className="mx-auto max-w-sm text-xs text-zinc-400">
              Agrega tus gimnasios y marca qué máquinas están operativas para que tus rutinas se adapten automáticamente.
            </p>
          </div>
          {!showWizard && !editingGym && (
            <button
              type="button"
              onClick={() => setShowWizard(true)}
              className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold"
            >
              <Plus className="h-4 w-4" />
              Crear mi primer gimnasio
            </button>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {gyms.map((gym) => {
            const operationalCount = gym.equipment.filter(
              (e) => e.isOperational
            ).length;
            return (
              <section
                key={gym.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        {gym.name}
                      </h2>
                      <span className="mt-0.5 inline-block rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                        {operationalCount}/{gym.equipment.length} operativos
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(gym)}
                        className="rounded-lg border border-zinc-700 bg-zinc-800 p-2 text-zinc-300 hover:text-white"
                        title="Editar gimnasio"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeletingGym({ id: gym.id, name: gym.name })
                        }
                        className="rounded-lg border border-red-500/30 bg-red-950/30 p-2 text-red-400 hover:bg-red-950/60"
                        title="Eliminar gimnasio"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {gym.address && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-zinc-400">
                      <MapPin className="h-3 w-3" />
                      {gym.address}
                    </p>
                  )}
                  {gym.notes && (
                    <p className="mt-1 text-xs text-zinc-500">{gym.notes}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {gym.equipment.map((ge) => (
                    <button
                      key={ge.id}
                      type="button"
                      onClick={() =>
                        toggleOperational(
                          gym.id,
                          ge.equipmentId,
                          ge.isOperational
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] transition ${
                        ge.isOperational
                          ? 'border-emerald-500/30 bg-emerald-950/25 text-emerald-200'
                          : 'border-amber-500/40 bg-amber-950/30 text-amber-300 line-through'
                      }`}
                      title="Toca para marcar operativo o en mantenimiento"
                    >
                      {ge.isOperational ? (
                        <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Wrench className="h-3 w-3 text-amber-400" />
                      )}
                      {ge.equipment.name}
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <DeleteGymModal
        gym={deletingGym}
        onClose={() => setDeletingGym(null)}
        onDeleted={() => {
          setDeletingGym(null);
          void loadGyms();
        }}
      />

      <BottomNav />
    </div>
  );
}
