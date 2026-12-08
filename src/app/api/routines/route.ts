import { NextResponse } from 'next/server';
import { getActiveUserId } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId') ?? (await getActiveUserId());
  if (!userId) {
    return NextResponse.json({ error: 'userId requerido' }, { status: 400 });
  }

  const routines = await prisma.routine.findMany({
    where: { userId, isActive: true },
    orderBy: { dayOrder: 'asc' },
    include: {
      exercises: {
        orderBy: { orderIndex: 'asc' },
        include: {
          exercise: {
            select: { id: true, name: true, muscleGroup: true, tier: true },
          },
        },
      },
    },
  });

  return NextResponse.json({ routines });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      userId?: string;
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

    const userId = body.userId ?? (await getActiveUserId());
    if (!userId || !body.name?.trim() || !body.exercises?.length) {
      return NextResponse.json(
        { error: 'Nombre de rutina y al menos 1 ejercicio requeridos.' },
        { status: 400 }
      );
    }

    const existingCount = await prisma.routine.count({ where: { userId } });

    const routine = await prisma.routine.create({
      data: {
        userId,
        name: body.name.trim(),
        description: body.description?.trim() || null,
        dayOrder: existingCount + 1,
        isActive: true,
        exercises: {
          create: body.exercises.map((ex, idx) => ({
            exerciseId: ex.exerciseId,
            orderIndex: idx + 1,
            targetSets: ex.targetSets,
            targetRepsMin: ex.targetRepsMin,
            targetRepsMax: ex.targetRepsMax,
            restSeconds: ex.restSeconds,
          })),
        },
      },
      include: {
        exercises: { include: { exercise: true } },
      },
    });

    return NextResponse.json({ routine }, { status: 201 });
  } catch (error) {
    console.error('Error creating routine:', error);
    return NextResponse.json(
      { error: 'No se pudo crear la rutina.' },
      { status: 500 }
    );
  }
}
