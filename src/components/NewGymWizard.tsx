'use client';

import { useState } from 'react';
import { MapPin, Plus, Check, ArrowRight, ArrowLeft } from 'lucide-react';

export interface EquipmentCatalogOption {
  id: string;
  name: string;
  slug: string;
  category: string | null;
}

export interface EditableGymData {
  id: string;
  name: string;
  address: string | null;
  notes: string | null;
  equipmentIds: string[];
}

interface NewGymWizardProps {
  equipmentCatalog: EquipmentCatalogOption[];
  initialGym?: EditableGymData | null;
  onCreated: () => void;
  onCancel: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  FREE_WEIGHT: 'Pesos Libres (Barras / Mancuernas)',
  BENCH_RACK: 'Bancos y Racks',
  MACHINE: 'Máquinas Guiadas',
  CABLE: 'Poleas y Cables',
};

export function NewGymWizard({
  equipmentCatalog,
  initialGym,
  onCreated,
  onCancel,
}: NewGymWizardProps) {
  const isEdit = Boolean(initialGym);
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(initialGym?.name ?? '');
  const [address, setAddress] = useState(initialGym?.address ?? '');
  const [notes, setNotes] = useState(initialGym?.notes ?? '');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(initialGym?.equipmentIds ?? [])
  );
  const [customList, setCustomList] = useState<
    { name: string; category: string }[]
  >([]);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('MACHINE');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleEquipment = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addCustomEquipment = () => {
    const clean = customName.trim();
    if (!clean) return;
    setCustomList((prev) => [...prev, { name: clean, category: customCategory }]);
    setCustomName('');
  };

  const handleSubmit = async () => {
    setSaving(true);
    setError(null);
    try {
      const url = isEdit ? `/api/gyms/${initialGym!.id}` : '/api/gyms';
      const method = isEdit ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          address,
          notes,
          equipmentIds: Array.from(selectedIds),
          customEquipment: customList,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se pudo guardar el gimnasio.');
        return;
      }
      onCreated();
    } catch {
      setError('Error de conexión.');
    } finally {
      setSaving(false);
    }
  };

  const grouped = equipmentCatalog.reduce<
    Record<string, EquipmentCatalogOption[]>
  >((acc, item) => {
    const cat = item.category ?? 'OTHER';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  return (
    <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-400">
            Paso {step} de 2
          </span>
          <h2 className="text-lg font-bold text-white">
            {step === 1
              ? isEdit
                ? 'Editar Gimnasio'
                : 'Datos del Gimnasio'
              : 'Máquinas y Equipo Disponible'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-zinc-400 hover:text-white"
        >
          Cancelar
        </button>
      </div>

      {step === 1 ? (
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Nombre del gimnasio *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. SmartFit Plaza Norte"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-medium text-zinc-400">
              <MapPin className="h-3.5 w-3.5" />
              Dirección / Ubicación
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ej. Av. Principal 123"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Notas (opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Mancuernas hasta 40kg, 2 racks disponibles..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => setStep(2)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 py-3 text-sm font-bold text-white disabled:opacity-40"
          >
            Siguiente: Elegir Máquinas
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-zinc-400">
            Marca todo lo que tiene <strong>{name}</strong> (pesos libres,
            mancuernas, máquinas, poleas):
          </p>

          <div className="max-h-72 space-y-4 overflow-y-auto pr-1">
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category} className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {CATEGORY_LABELS[category] ?? category}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {items.map((eq) => {
                    const active = selectedIds.has(eq.id);
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        onClick={() => toggleEquipment(eq.id)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                          active
                            ? 'border-emerald-500/60 bg-emerald-950/30 text-white'
                            : 'border-zinc-800 bg-zinc-950/60 text-zinc-300'
                        }`}
                      >
                        <span>{eq.name}</span>
                        {active && (
                          <Check className="h-4 w-4 text-emerald-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Agregar equipo personalizado */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              ¿Falta alguna máquina? Agrégala aquí
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Ej. Máquina Hack Squat"
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-200"
              >
                <option value="MACHINE">Máquina</option>
                <option value="FREE_WEIGHT">Peso Libre</option>
                <option value="CABLE">Polea</option>
                <option value="BENCH_RACK">Banco/Rack</option>
              </select>
              <button
                type="button"
                onClick={addCustomEquipment}
                className="rounded-xl bg-zinc-800 px-3 text-white hover:bg-zinc-700"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {customList.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {customList.map((c, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-blue-500/20 px-2.5 py-0.5 text-[11px] text-blue-300"
                  >
                    + {c.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex items-center justify-center gap-1 rounded-2xl border border-zinc-700 px-4 py-3 text-sm font-medium text-zinc-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Atrás
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSubmit}
              className="flex-1 rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {saving
                ? 'Guardando...'
                : isEdit
                  ? 'Guardar Cambios'
                  : 'Guardar Gimnasio'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
