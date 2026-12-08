export type WeightUnit = 'kg' | 'lb';

const KG_TO_LB = 2.20462;

export function kgToLb(kg: number): number {
  return Math.round(kg * KG_TO_LB * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / KG_TO_LB) * 10) / 10;
}

export function formatWeightForUnit(
  weightKg: number | null | undefined,
  unit: WeightUnit
): string {
  if (weightKg === null || weightKg === undefined) return '';
  if (unit === 'lb') {
    return String(Math.round(kgToLb(weightKg)));
  }
  return String(weightKg);
}

export function parseInputToKg(
  inputValue: string,
  unit: WeightUnit
): number | null {
  if (!inputValue) return null;
  const num = Number(inputValue);
  if (Number.isNaN(num) || num <= 0) return null;
  return unit === 'lb' ? lbToKg(num) : num;
}

/**
 * Calcula qué discos cargar por cada lado de una barra estándar
 * (20 kg en modo kg, o 45 lb en modo lb).
 */
export function calculatePlatesPerSide(
  targetWeightKg: number | null | undefined,
  unit: WeightUnit
): string | null {
  if (!targetWeightKg || targetWeightKg <= 0) return null;

  if (unit === 'lb') {
    const totalLb = Math.round(kgToLb(targetWeightKg));
    const barLb = 45;
    if (totalLb <= barLb) return 'Solo barra (45 lb)';
    let perSide = (totalLb - barLb) / 2;
    const plates = [45, 35, 25, 10, 5, 2.5];
    const used: number[] = [];
    for (const p of plates) {
      while (perSide >= p - 0.1) {
        used.push(p);
        perSide -= p;
      }
    }
    return used.length > 0 ? `45 lb + [${used.join(' + ')}] c/lado` : 'Solo barra';
  }

  const barKg = 20;
  if (targetWeightKg <= barKg) return 'Solo barra (20 kg)';
  let perSide = (targetWeightKg - barKg) / 2;
  const plates = [25, 20, 15, 10, 5, 2.5, 1.25];
  const used: number[] = [];
  for (const p of plates) {
    while (perSide >= p - 0.05) {
      used.push(p);
      perSide -= p;
    }
  }
  return used.length > 0 ? `20 kg + [${used.join(' + ')}] c/lado` : 'Solo barra';
}
