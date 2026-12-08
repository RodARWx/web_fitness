import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(req: Request) {
  try {
    const { setId, actualWeight, actualReps, rpe, completed } =
      (await req.json()) as {
        setId: string;
        actualWeight?: number | null;
        actualReps?: number | null;
        rpe?: number | null;
        completed?: boolean;
      };

    const existing = await prisma.workoutSet.findUnique({
      where: { id: setId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Serie no encontrada' }, { status: 404 });
    }

    const updated = await prisma.workoutSet.update({
      where: { id: setId },
      data: {
        actualWeight:
          actualWeight !== undefined ? actualWeight : existing.actualWeight,
        actualReps:
          actualReps !== undefined ? actualReps : existing.actualReps,
        rpe: rpe !== undefined ? rpe : existing.rpe,
        completed: completed !== undefined ? completed : existing.completed,
        completedAt:
          completed === true
            ? new Date()
            : completed === false
              ? null
              : existing.completedAt,
      },
    });

    return NextResponse.json({ set: updated });
  } catch (error) {
    console.error('Error updating set:', error);
    return NextResponse.json(
      { error: 'Error actualizando serie' },
      { status: 500 }
    );
  }
}
