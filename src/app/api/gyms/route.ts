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

export async function GET() {
  try {
    const [gyms, equipmentCatalog] = await Promise.all([
      prisma.gym.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          equipment: {
            include: { equipment: true },
            orderBy: { equipment: { name: 'asc' } },
          },
        },
      }),
      prisma.equipment.findMany({
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      }),
    ]);

    return NextResponse.json({ gyms, equipmentCatalog });
  } catch (error) {
    console.error('Error loading gyms:', error);
    return NextResponse.json(
      { error: 'Error al cargar gimnasios.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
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

    const gym = await prisma.gym.create({
      data: {
        name: name.trim(),
        address: address?.trim() || null,
        notes: notes?.trim() || null,
        equipment: {
          create: Array.from(finalEquipmentIds).map((equipmentId) => ({
            equipmentId,
            isOperational: true,
          })),
        },
      },
      include: {
        equipment: { include: { equipment: true } },
      },
    });

    return NextResponse.json({ gym }, { status: 201 });
  } catch (error) {
    console.error('Error creating gym:', error);
    return NextResponse.json(
      { error: 'No se pudo crear el gimnasio.' },
      { status: 500 }
    );
  }
}
