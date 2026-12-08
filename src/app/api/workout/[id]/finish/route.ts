import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { finishWorkoutSession } from '@/services/workoutService';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const log = await prisma.workoutLog.findUnique({ where: { id } });
    if (!log) {
      return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });
    }

    const result = await finishWorkoutSession(id);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error finishing workout:', error);
    return NextResponse.json(
      { error: 'No se pudo finalizar la sesión.' },
      { status: 500 }
    );
  }
}
