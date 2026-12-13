import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const ICS_DAY_MAP: Record<number, string> = {
  1: 'MO',
  2: 'TU',
  3: 'WE',
  4: 'TH',
  5: 'FR',
  6: 'SA',
  7: 'SU',
};

function getNextDateForDayOfWeek(dayOfWeek: number): Date {
  const now = new Date();
  const jsDay = now.getDay();
  const currentIso = jsDay === 0 ? 7 : jsDay;
  const diff = (dayOfWeek - currentIso + 7) % 7;
  const target = new Date(now);
  target.setDate(now.getDate() + diff);
  return target;
}

function formatIcsLocalDateTime(date: Date, timeHm: string): string {
  const [hh, mm] = timeHm.split(':');
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}T${(hh || '18').padStart(2, '0')}${(mm || '00').padStart(2, '0')}00`;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    const slots = await prisma.weeklyScheduleSlot.findMany({
      where: userId ? { userId } : undefined,
      include: {
        user: { select: { name: true } },
        preferredGym: { select: { name: true, address: true } },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });

    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//DuoFit//Agenda Semanal//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:DuoFit Entrenamiento',
    ];

    const stamp = new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');

    for (const slot of slots) {
      const nextDate = getNextDateForDayOfWeek(slot.dayOfWeek);
      const dtStart = formatIcsLocalDateTime(nextDate, slot.startTime);
      const dtEnd = formatIcsLocalDateTime(nextDate, slot.endTime);
      const byDay = ICS_DAY_MAP[slot.dayOfWeek] ?? 'MO';
      const gymLabel = slot.preferredGym?.name ?? 'Gimnasio';

      lines.push('BEGIN:VEVENT');
      lines.push(`UID:duofit-slot-${slot.id}@duofit.local`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART:${dtStart}`);
      lines.push(`DTEND:${dtEnd}`);
      lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${byDay}`);
      lines.push(`SUMMARY:Entreno DuoFit (${slot.user.name})`);
      lines.push(`LOCATION:${gymLabel}`);
      if (slot.notes) {
        lines.push(`DESCRIPTION:${slot.notes.replace(/\n/g, '\\n')}`);
      }
      lines.push('END:VEVENT');
    }

    lines.push('END:VCALENDAR');

    return new NextResponse(lines.join('\r\n'), {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'attachment; filename="duofit-agenda.ics"',
      },
    });
  } catch (error) {
    console.error('Error generating ICS:', error);
    return NextResponse.json(
      { error: 'No se pudo generar el archivo de calendario.' },
      { status: 500 }
    );
  }
}
