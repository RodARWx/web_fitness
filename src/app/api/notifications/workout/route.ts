import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { dispatchPartnerNotifications } from '@/services/notificationService';

export async function POST(req: Request) {
  try {
    const { workoutLogId, eventType, currentExerciseName } =
      (await req.json()) as {
        workoutLogId: string;
        eventType: 'STARTED' | 'EXERCISE_UPDATE' | 'FINISHED';
        currentExerciseName?: string | null;
      };

    const log = await prisma.workoutLog.findUnique({
      where: { id: workoutLogId },
      include: {
        user: true,
        gym: true,
        routine: true,
      },
    });

    if (!log) {
      return NextResponse.json(
        { error: 'Sesión no encontrada.' },
        { status: 404 }
      );
    }

    const partner = await prisma.user.findFirst({
      where: { id: { not: log.userId } },
    });

    if (!partner) {
      return NextResponse.json(
        { error: 'No se encontró perfil de pareja.' },
        { status: 404 }
      );
    }

    const result = await dispatchPartnerNotifications({
      senderId: log.user.id,
      senderName: log.user.name,
      partnerId: partner.id,
      partnerName: partner.name,
      partnerEmail: partner.email,
      partnerWhatsapp: partner.whatsappPhone,
      notifyEmail: partner.notifyEmail,
      notifyWhatsapp: partner.notifyWhatsapp,
      gymName: log.gym.name,
      routineName: log.routine?.name ?? 'Entrenamiento',
      currentExerciseName,
      eventType,
      sessionScore: log.sessionScore,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Notification error:', error);
    return NextResponse.json(
      { error: 'No se pudo enviar la notificación.' },
      { status: 500 }
    );
  }
}
