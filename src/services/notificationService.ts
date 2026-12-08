import * as webpush from 'web-push';
import { prisma } from '@/lib/prisma';

export interface PartnerNotifyPayload {
  senderId: string;
  senderName: string;
  partnerId: string;
  partnerName: string;
  partnerEmail: string | null;
  partnerWhatsapp: string | null;
  notifyEmail: boolean;
  notifyWhatsapp: boolean;
  gymName: string;
  routineName: string;
  currentExerciseName?: string | null;
  eventType: 'STARTED' | 'EXERCISE_UPDATE' | 'FINISHED';
  sessionScore?: number;
}

export function buildNotificationMessage(payload: PartnerNotifyPayload): {
  subject: string;
  text: string;
  whatsappUrl: string | null;
} {
  let text = '';
  let subject = '';

  if (payload.eventType === 'STARTED') {
    subject = `🏋️ ${payload.senderName} empezó a entrenar en ${payload.gymName}`;
    text = `Ya empecé a entrenar en ${payload.gymName} con "${payload.routineName}". 💪`;
  } else if (payload.eventType === 'EXERCISE_UPDATE') {
    subject = `🔥 ${payload.senderName} avanza en ${payload.gymName}`;
    text = `Sigo en ${payload.gymName} (${payload.routineName}). Ahora voy por: ${payload.currentExerciseName ?? 'siguiente ejercicio'}. 🔥`;
  } else {
    subject = `🏆 ${payload.senderName} terminó su entrenamiento`;
    text = `Terminé "${payload.routineName}" en ${payload.gymName} y sumé ${payload.sessionScore ?? 0} pts para el duelo. 🏆`;
  }

  const cleanPhone = payload.partnerWhatsapp?.replace(/[^0-9]/g, '') ?? '';
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(`¡Hola ${payload.partnerName}! ${text}`)}`
    : null;

  return { subject, text, whatsappUrl };
}

export async function dispatchPartnerNotifications(
  payload: PartnerNotifyPayload
): Promise<{
  webPushSentCount: number;
  inAppSaved: boolean;
  emailSent: boolean;
  whatsappWebhookSent: boolean;
  whatsappUrl: string | null;
  messageText: string;
}> {
  const { subject, text, whatsappUrl } = buildNotificationMessage(payload);

  // 1. Guardar notificación en la app (siempre disponible)
  await prisma.partnerNotification.create({
    data: {
      senderId: payload.senderId,
      recipientId: payload.partnerId,
      title: subject,
      body: text,
    },
  });

  // 2. Web Push real a los dispositivos suscritos de la pareja (si VAPID está configurado)
  let webPushSentCount = 0;
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT ?? 'mailto:duofit@example.com';

  if (vapidPublic && vapidPrivate) {
    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
    const subscriptions = await prisma.pushSubscription.findMany({
      where: { userId: payload.partnerId },
    });

    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify({ title: subject, body: text, url: '/' })
        );
        webPushSentCount++;
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } });
        }
      }
    }
  }

  // 3. Opcional: Email vía Resend
  let emailSent = false;
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ?? 'DuoFit <onboarding@resend.dev>';
  if (resendKey && payload.notifyEmail && payload.partnerEmail) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [payload.partnerEmail],
          subject,
          text,
        }),
      });
      emailSent = res.ok;
    } catch (e) {
      console.error('Resend email error:', e);
    }
  }

  // 4. Opcional: Webhook externo de WhatsApp
  let whatsappWebhookSent = false;
  const waWebhook = process.env.WHATSAPP_WEBHOOK_URL;
  if (waWebhook && payload.notifyWhatsapp && payload.partnerWhatsapp) {
    try {
      const res = await fetch(waWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: payload.partnerWhatsapp,
          message: text,
        }),
      });
      whatsappWebhookSent = res.ok;
    } catch (e) {
      console.error('WhatsApp webhook error:', e);
    }
  }

  return {
    webPushSentCount,
    inAppSaved: true,
    emailSent,
    whatsappWebhookSent,
    whatsappUrl,
    messageText: text,
  };
}
