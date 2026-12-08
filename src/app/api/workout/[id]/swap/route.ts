import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { swapWorkoutExercise } from '@/services/workoutService';

export async function POST(req: Request) {
  try {
    const { workoutExerciseId, newExerciseId } = (await req.json()) as {
      workoutExerciseId: string;
      newExerciseId: string;
    };

    const we = await prisma.workoutExercise.findUnique({
      where: { id: workoutExerciseId },
      include: { workoutLog: { select: { userId: true } } },
    });
    if (!we) {
      return NextResponse.json({ error: 'Ejercicio no encontrado' }, { status: 404 });
    }

    await swapWorkoutExercise({
      workoutExerciseId,
      newExerciseId,
      userId: we.workoutLog.userId,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error swapping exercise:', error);
    return NextResponse.json(
      { error: 'No se pudo cambiar el ejercicio.' },
      { status: 500 }
    );
  }
}
