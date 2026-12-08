import { NextResponse } from 'next/server';
import { hasRequiredEquipment } from '@/domain';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    const workout = await prisma.workoutLog.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, accentColor: true, themePreset: true } },
        gym: true,
        routine: true,
        exercises: {
          orderBy: { orderIndex: 'asc' },
          include: {
            exercise: {
              include: {
                substitutionsFrom: {
                  orderBy: { priority: 'asc' },
                  include: {
                    substituteExercise: {
                      include: { requiredEquipment: true },
                    },
                  },
                },
              },
            },
            originalExercise: { select: { id: true, name: true } },
            sets: { orderBy: { setNumber: 'asc' } },
          },
        },
      },
    });

    if (!workout) {
      return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });
    }

    const gymEq = await prisma.gymEquipment.findMany({
      where: { gymId: workout.gymId, isOperational: true },
      select: { equipmentId: true },
    });
    const operationalIds = new Set(gymEq.map((g) => g.equipmentId));

    const exercisesWithAlternatives = workout.exercises.map((we) => {
      const quickAlternatives = we.exercise.substitutionsFrom
        .map((sub) => sub.substituteExercise)
        .filter((alt) =>
          hasRequiredEquipment(
            alt.requiredEquipment.map((re) => re.equipmentId),
            operationalIds
          )
        )
        .map((alt) => ({
          id: alt.id,
          name: alt.name,
          muscleGroup: alt.muscleGroup,
        }));

      return {
        ...we,
        quickAlternatives,
      };
    });

    return NextResponse.json({
      workout: {
        ...workout,
        exercises: exercisesWithAlternatives,
      },
    });
  } catch (error) {
    console.error('Error loading workout:', error);
    return NextResponse.json(
      { error: 'Error cargando sesión' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { notes } = (await req.json()) as { notes?: string | null };
    const updated = await prisma.workoutLog.update({
      where: { id },
      data: { notes: notes?.trim() || null },
    });
    return NextResponse.json({ workout: updated });
  } catch (error) {
    console.error('Error updating workout notes:', error);
    return NextResponse.json(
      { error: 'No se pudo guardar la nota.' },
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
    await prisma.workoutLog.update({
      where: { id },
      data: { status: 'ABANDONED' },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error abandoning workout:', error);
    return NextResponse.json(
      { error: 'No se pudo cancelar la sesión.' },
      { status: 500 }
    );
  }
}
