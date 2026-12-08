import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: gymId } = await context.params;
    const { equipmentId, isOperational } = (await req.json()) as {
      equipmentId: string;
      isOperational: boolean;
    };

    const updated = await prisma.gymEquipment.upsert({
      where: {
        gymId_equipmentId: { gymId, equipmentId },
      },
      update: { isOperational },
      create: { gymId, equipmentId, isOperational },
    });

    return NextResponse.json({ gymEquipment: updated });
  } catch (error) {
    console.error('Error updating gym equipment:', error);
    return NextResponse.json(
      { error: 'No se pudo actualizar el equipo.' },
      { status: 500 }
    );
  }
}
