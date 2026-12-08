import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: gymId } = await context.params;
    const { name, address, notes, equipmentIds, customEquipment } =
      (await req.json()) as {
        name?: string;
        address?: string;
        notes?: string;
        equipmentIds?: string[];
        customEquipment?: { name: string; category: string }[];
      };

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'El nombre del gimnasio es obligatorio.' },
        { status: 400 }
      );
    }

    const finalEquipmentIds = new Set(equipmentIds ?? []);

    if (customEquipment && customEquipment.length > 0) {
      for (const item of customEquipment) {
        const cleanName = item.name.trim();
        if (!cleanName) continue;
        const slug = slugify(cleanName);
        const createdEq = await prisma.equipment.upsert({
          where: { slug },
          update: {},
          create: {
            name: cleanName,
            slug,
            category: item.category || 'MACHINE',
          },
        });
        finalEquipmentIds.add(createdEq.id);
      }
    }

    const existingEquipment = await prisma.gymEquipment.findMany({
      where: { gymId },
      select: { id: true, equipmentId: true },
    });
    const existingSet = new Set(existingEquipment.map((e) => e.equipmentId));

    const toDelete = existingEquipment
      .filter((e) => !finalEquipmentIds.has(e.equipmentId))
      .map((e) => e.id);

    const toCreate = Array.from(finalEquipmentIds).filter(
      (eqId) => !existingSet.has(eqId)
    );

    await prisma.$transaction([
      prisma.gym.update({
        where: { id: gymId },
        data: {
          name: name.trim(),
          address: address?.trim() || null,
          notes: notes?.trim() || null,
        },
      }),
      ...(toDelete.length > 0
        ? [
            prisma.gymEquipment.deleteMany({
              where: { id: { in: toDelete } },
            }),
          ]
        : []),
      ...(toCreate.length > 0
        ? [
            prisma.gymEquipment.createMany({
              data: toCreate.map((equipmentId) => ({
                gymId,
                equipmentId,
                isOperational: true,
              })),
            }),
          ]
        : []),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error updating gym:', error);
    return NextResponse.json(
      { error: 'No se pudo actualizar el gimnasio.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: gymId } = await context.params;

    const workoutCount = await prisma.workoutLog.count({
      where: { gymId },
    });

    if (workoutCount > 0) {
      return NextResponse.json(
        {
          error: `No se puede eliminar este gimnasio porque tiene ${workoutCount} entrenamiento(s) en el historial. Puedes editarlo si cambió de nombre o máquinas.`,
        },
        { status: 409 }
      );
    }

    await prisma.gym.delete({ where: { id: gymId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error deleting gym:', error);
    return NextResponse.json(
      { error: 'No se pudo eliminar el gimnasio.' },
      { status: 500 }
    );
  }
}
