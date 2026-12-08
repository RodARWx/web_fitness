import { NextResponse } from 'next/server';
import { TrainingSplit } from '@prisma/client';
import {
  buildSplitRoutinePayloads,
  TrainingGoalType,
  TrainingSplitType,
} from '@/domain';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { userId, split, goal, replaceExisting } = (await req.json()) as {
      userId: string;
      split: TrainingSplitType;
      goal?: TrainingGoalType;
      replaceExisting?: boolean;
    };

    if (!userId || !split) {
      return NextResponse.json(
        { error: 'userId y split son obligatorios.' },
        { status: 400 }
      );
    }

    const [user, exercises] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      prisma.exercise.findMany({ select: { id: true, slug: true, tier: true } }),
    ]);

    const effectiveGoal = (goal ?? user.trainingGoal) as TrainingGoalType;
    const catalogBySlug = new Map(
      exercises.map((e) => [e.slug, { id: e.id, tier: e.tier }])
    );

    const payloads = buildSplitRoutinePayloads(split, effectiveGoal, catalogBySlug);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          trainingSplit: split as TrainingSplit,
          trainingGoal: effectiveGoal,
        },
      });

      if (replaceExisting) {
        await tx.routine.updateMany({
          where: { userId, isActive: true },
          data: { isActive: false },
        });
      }

      for (const r of payloads) {
        await tx.routine.create({
          data: {
            userId,
            name: r.name,
            description: r.description,
            dayOrder: r.dayOrder,
            isActive: true,
            exercises: {
              create: r.exercises,
            },
          },
        });
      }
    });

    return NextResponse.json({ ok: true, count: payloads.length });
  } catch (error) {
    console.error('Error generating split:', error);
    return NextResponse.json(
      { error: 'No se pudo generar el split de rutinas.' },
      { status: 500 }
    );
  }
}
