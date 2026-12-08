import { NextResponse } from 'next/server';
import { MuscleGroup } from '@prisma/client';
import { prisma } from '@/lib/prisma';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function GET() {
  const [exercises, equipment] = await Promise.all([
    prisma.exercise.findMany({
      orderBy: [{ tier: 'asc' }, { muscleGroup: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        muscleGroup: true,
        antagonistGroup: true,
        tier: true,
        requiresWarmup: true,
      },
    }),
    prisma.equipment.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({ exercises, equipment });
}

export async function POST(req: Request) {
  try {
    const {
      name,
      muscleGroup,
      tier,
      requiresWarmup,
      equipmentIds,
      substituteExerciseId,
    } = (await req.json()) as {
      name: string;
      muscleGroup: MuscleGroup;
      tier: number;
      requiresWarmup?: boolean;
      equipmentIds?: string[];
      substituteExerciseId?: string | null;
    };

    if (!name?.trim() || !muscleGroup) {
      return NextResponse.json(
        { error: 'Nombre y grupo muscular son obligatorios.' },
        { status: 400 }
      );
    }

    const slug = slugify(name);
    const created = await prisma.exercise.upsert({
      where: { slug },
      update: {},
      create: {
        name: name.trim(),
        slug,
        muscleGroup,
        tier: tier || 2,
        requiresWarmup: requiresWarmup ?? tier === 1,
        biomechanicsNotes: [
          'Controla la fase excéntrica (bajada) en 2-3 segundos.',
          'Mantén la postura estable y el core firme durante todo el rango.',
        ],
        ...(equipmentIds?.length
          ? {
              requiredEquipment: {
                create: equipmentIds.map((equipmentId) => ({ equipmentId })),
              },
            }
          : {}),
        ...(substituteExerciseId
          ? {
              substitutionsFrom: {
                create: [{ substituteExerciseId, priority: 1 }],
              },
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        muscleGroup: true,
        antagonistGroup: true,
        tier: true,
        requiresWarmup: true,
      },
    });

    return NextResponse.json({ exercise: created }, { status: 201 });
  } catch (error) {
    console.error('Error creating exercise:', error);
    return NextResponse.json(
      { error: 'No se pudo crear el ejercicio.' },
      { status: 500 }
    );
  }
}
