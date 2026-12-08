import { NextResponse } from 'next/server';
import { setActiveUserCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { slug } = (await req.json()) as { slug?: string };
    if (!slug) {
      return NextResponse.json(
        { error: 'Selecciona un perfil.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { slug } });
    if (!user) {
      return NextResponse.json({ error: 'Perfil no encontrado.' }, { status: 404 });
    }

    await setActiveUserCookie(user.id);
    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        slug: user.slug,
        accentColor: user.accentColor,
        themePreset: user.themePreset,
        avatarUrl: user.avatarUrl,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Error al iniciar sesión.' }, { status: 500 });
  }
}
