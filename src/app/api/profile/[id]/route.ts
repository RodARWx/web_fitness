import { NextResponse } from 'next/server';
import { TrainingGoal } from '@prisma/client';
import { hashPin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      name?: string;
      email?: string | null;
      whatsappPhone?: string | null;
      notifyEmail?: boolean;
      notifyWhatsapp?: boolean;
      trainingGoal?: TrainingGoal;
      themePreset?: string;
      newPin?: string;
    };

    const data: Record<string, unknown> = {
      onboarded: true,
    };

    if (body.name?.trim()) data.name = body.name.trim();
    if (body.email !== undefined) data.email = body.email?.trim() || null;
    if (body.whatsappPhone !== undefined) {
      data.whatsappPhone = body.whatsappPhone?.trim() || null;
    }
    if (body.notifyEmail !== undefined) data.notifyEmail = body.notifyEmail;
    if (body.notifyWhatsapp !== undefined) {
      data.notifyWhatsapp = body.notifyWhatsapp;
    }
    if (body.trainingGoal) data.trainingGoal = body.trainingGoal;
    if (body.themePreset) {
      data.themePreset = body.themePreset;
      data.accentColor =
        body.themePreset === 'pastel_pink' ? '#f9a8d4' : '#dc2626';
    }
    if (body.newPin && /^\d{4}$/.test(body.newPin)) {
      data.pinHash = hashPin(body.newPin);
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        slug: true,
        email: true,
        whatsappPhone: true,
        notifyEmail: true,
        notifyWhatsapp: true,
        trainingGoal: true,
        themePreset: true,
        accentColor: true,
        onboarded: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error('Error updating profile:', error);
    return NextResponse.json(
      { error: 'No se pudo actualizar el perfil.' },
      { status: 500 }
    );
  }
}
