import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      name: string;
      description?: string;
      exercises: {
        exerciseId: string;
        targetSets: number;
        targetRepsMin: number;
        targetRepsMax: number;
        restSeconds: number;
      }[];
    };

    if (!body.name?.trim() || !body.exercises?.length) {
      return NextResponse.json(
        { error: 'Nombre y al menos 1 ejercicio son obligatorios.' },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.routine.update({
        where: { id },
        data: {
          name: body.name.trim(),
          description: body.description?.trim() || null,
        },
      }),
      prisma.routineExercise.deleteMany({ where: { routineId: id } }),
      prisma.routineExercise.createMany({
        data: body.exercises.map((ex, idx) => ({
          routineId: id,
          exerciseId: ex.exerciseId,
          orderIndex: idx + 1,
          targetSets: ex.targetSets,
          targetRepsMin: ex.targetRepsMin,
          targetRepsMax: ex.targetRepsMax,
          restSeconds: ex.restSeconds,
        })),
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error updating routine:', error);
    return NextResponse.json(
      { error: 'No se pudo actualizar la rutina.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.routine.update({
      where: { id },
      data: { isActive: false },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error archiving routine:', error);
    return NextResponse.json(
      { error: 'No se pudo eliminar la rutina.' },
      { status: 500 }
    );
  }
}
