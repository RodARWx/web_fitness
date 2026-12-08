import { NextResponse } from 'next/server';
import { calculateAvailableMinutes } from '@/domain';
import { startWorkoutSession } from '@/services/workoutService';

function parseTargetEndTime(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const [hh, mm] = timeStr.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
  const now = new Date();
  const target = new Date(now);
  target.setHours(hh, mm, 0, 0);
  if (target <= now) return 15;
  return calculateAvailableMinutes(target, now, 5);
}

export async function POST(req: Request) {
  try {
    const { gymId, targetEndTime, selections } = (await req.json()) as {
      gymId: string;
      targetEndTime?: string | null;
      selections: { userId: string; routineId: string }[];
    };

    if (!gymId || !selections || selections.length === 0) {
      return NextResponse.json(
        { error: 'Selecciona gimnasio y rutinas para ambos.' },
        { status: 400 }
      );
    }

    const availableMinutes = parseTargetEndTime(targetEndTime);

    const started = await Promise.all(
      selections.map((sel) =>
        startWorkoutSession({
          userId: sel.userId,
          routineId: sel.routineId,
          gymId,
          availableMinutes,
        })
      )
    );

    return NextResponse.json({
      workoutIds: started.map((s) => s.workoutLogId),
    });
  } catch (error) {
    console.error('Error starting together workout:', error);
    return NextResponse.json(
      { error: 'No se pudo iniciar la sesión en pareja.' },
      { status: 500 }
    );
  }
}
