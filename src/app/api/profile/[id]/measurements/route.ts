import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await context.params;
    const [user, measurements] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { heightCm: true },
      }),
      prisma.bodyMeasurement.findMany({
        where: { userId },
        orderBy: { recordedAt: 'desc' },
        take: 12,
      }),
    ]);

    return NextResponse.json({
      heightCm: user?.heightCm ?? null,
      measurements,
    });
  } catch (error) {
    console.error('Error loading measurements:', error);
    return NextResponse.json(
      { error: 'No se pudieron cargar las medidas.' },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await context.params;
    const body = (await req.json()) as {
      heightCm?: number | null;
      weightKg: number;
      bodyFatPct?: number | null;
      waistCm?: number | null;
      hipCm?: number | null;
      chestCm?: number | null;
      armCm?: number | null;
      thighCm?: number | null;
      notes?: string | null;
    };

    if (!body.weightKg || body.weightKg <= 0) {
      return NextResponse.json(
        { error: 'El peso corporal (kg) es obligatorio.' },
        { status: 400 }
      );
    }

    const [measurement] = await prisma.$transaction([
      prisma.bodyMeasurement.create({
        data: {
          userId,
          weightKg: Number(body.weightKg),
          bodyFatPct: body.bodyFatPct ? Number(body.bodyFatPct) : null,
          waistCm: body.waistCm ? Number(body.waistCm) : null,
          hipCm: body.hipCm ? Number(body.hipCm) : null,
          chestCm: body.chestCm ? Number(body.chestCm) : null,
          armCm: body.armCm ? Number(body.armCm) : null,
          thighCm: body.thighCm ? Number(body.thighCm) : null,
          notes: body.notes?.trim() || null,
        },
      }),
      ...(body.heightCm !== undefined
        ? [
            prisma.user.update({
              where: { id: userId },
              data: { heightCm: body.heightCm ? Number(body.heightCm) : null },
            }),
          ]
        : []),
    ]);

    return NextResponse.json({ measurement }, { status: 201 });
  } catch (error) {
    console.error('Error saving measurement:', error);
    return NextResponse.json(
      { error: 'No se pudo guardar la medición.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const measurementId = searchParams.get('measurementId');
    if (!measurementId) {
      return NextResponse.json(
        { error: 'measurementId requerido' },
        { status: 400 }
      );
    }

    await prisma.bodyMeasurement.delete({ where: { id: measurementId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error deleting measurement:', error);
    return NextResponse.json(
      { error: 'No se pudo eliminar.' },
      { status: 500 }
    );
  }
}
