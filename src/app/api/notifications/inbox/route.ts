import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const notifications = await prisma.partnerNotification.findMany({
    where: { read: false },
    orderBy: { createdAt: 'desc' },
    take: 6,
    include: {
      sender: { select: { name: true, accentColor: true } },
      recipient: { select: { name: true } },
    },
  });

  return NextResponse.json({ notifications });
}

export async function PATCH(req: Request) {
  const { id } = (await req.json()) as { id?: string };
  if (id) {
    await prisma.partnerNotification.update({
      where: { id },
      data: { read: true },
    });
  } else {
    await prisma.partnerNotification.updateMany({
      where: { read: false },
      data: { read: true },
    });
  }
  return NextResponse.json({ ok: true });
}
