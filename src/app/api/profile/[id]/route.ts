import { NextResponse } from 'next/server';
import { TrainingGoal } from '@prisma/client';
import { hashPin } from '@/lib/auth';
import { isValidHexColor, parseThemePreset, THEME_PRESETS } from '@/lib/theme';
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
      accentColor?: string;
      avatarUrl?: string | null;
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
      if (!body.accentColor) {
        const { presetId } = parseThemePreset(body.themePreset);
        const preset = THEME_PRESETS.find((t) => t.id === presetId);
        if (preset) data.accentColor = preset.defaultAccent;
      }
    }
    if (isValidHexColor(body.accentColor)) {
      data.accentColor = body.accentColor.trim().toLowerCase();
    }
    if (body.avatarUrl !== undefined) {
      if (body.avatarUrl === null || body.avatarUrl === '') {
        data.avatarUrl = null;
      } else if (
        typeof body.avatarUrl === 'string' &&
        body.avatarUrl.length <= 450000 &&
        (body.avatarUrl.startsWith('data:image/') ||
          body.avatarUrl.startsWith('https://'))
      ) {
        data.avatarUrl = body.avatarUrl;
      }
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
        avatarUrl: true,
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
