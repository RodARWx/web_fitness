import { NextResponse } from 'next/server';
import { calculateAvailableMinutes } from '@/domain';
import { getActiveUserId } from '@/lib/auth';
import { buildPlanForUser } from '@/services/workoutService';

function parseTargetEndTime(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const [hh, mm] = timeStr.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;

  const now = new Date();
  const target = new Date(now);
  target.setHours(hh, mm, 0, 0);
  if (target <= now) {
    return 15; // Mínimo de seguridad si la hora está muy encima
  }
  return calculateAvailableMinutes(target, now, 5);
}

export async function POST(req: Request) {
  try {
    const userId = await getActiveUserId();
    if (!userId) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const { routineId, gymId, targetEndTime, availableMinutes } =
      (await req.json()) as {
        routineId: string;
        gymId: string;
        targetEndTime?: string | null;
        availableMinutes?: number | null;
      };

    const effectiveMinutes =
      availableMinutes ?? parseTargetEndTime(targetEndTime);

    const plan = await buildPlanForUser({
      userId,
      routineId,
      gymId,
      availableMinutes: effectiveMinutes,
    });

    return NextResponse.json({ plan });
  } catch (error) {
    console.error('Error building plan:', error);
    return NextResponse.json(
      { error: 'No se pudo generar el plan de sesión.' },
      { status: 500 }
    );
  }
}
