export interface ScheduleSlotItem {
  id: string;
  userId: string;
  userName: string;
  accentColor: string;
  dayOfWeek: number; // 1 = Lunes ... 7 = Domingo
  startTime: string; // "18:00"
  endTime: string;   // "19:30"
  gymName: string | null;
  notes: string | null;
}

export interface DayScheduleSummary {
  dayOfWeek: number;
  dayLabel: string;
  slots: ScheduleSlotItem[];
  isTogetherOverlap: boolean;
  overlapWindow: string | null;
}

export const DAY_LABELS: Record<number, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
};

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function toHHMM(mins: number): string {
  const h = Math.floor(mins / 60)
    .toString()
    .padStart(2, '0');
  const m = (mins % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Agrupa la disponibilidad semanal por día y detecta automáticamente
 * en qué días y horarios coinciden ambos perfiles para entrenar juntos.
 */
export function buildWeeklyScheduleOverview(
  slots: ScheduleSlotItem[]
): DayScheduleSummary[] {
  return [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => {
    const daySlots = slots
      .filter((s) => s.dayOfWeek === dayOfWeek)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const uniqueUsers = Array.from(new Set(daySlots.map((s) => s.userId)));
    let isTogetherOverlap = false;
    let overlapWindow: string | null = null;

    if (uniqueUsers.length >= 2) {
      const userASlots = daySlots.filter((s) => s.userId === uniqueUsers[0]);
      const userBSlots = daySlots.filter((s) => s.userId === uniqueUsers[1]);

      for (const a of userASlots) {
        for (const b of userBSlots) {
          const startMax = Math.max(toMinutes(a.startTime), toMinutes(b.startTime));
          const endMin = Math.min(toMinutes(a.endTime), toMinutes(b.endTime));
          if (endMin - startMax >= 30) {
            isTogetherOverlap = true;
            overlapWindow = `${toHHMM(startMax)} - ${toHHMM(endMin)}`;
            break;
          }
        }
        if (isTogetherOverlap) break;
      }
    }

    return {
      dayOfWeek,
      dayLabel: DAY_LABELS[dayOfWeek],
      slots: daySlots,
      isTogetherOverlap,
      overlapWindow,
    };
  });
}
