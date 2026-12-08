import { NextResponse } from 'next/server';
import { TRAINING_GOAL_PRESETS, TrainingGoalType } from '@/domain';
import { prisma } from '@/lib/prisma';

const SYSTEM_BASE = `Eres el Coach Biomecánico y Científico de DuoFit (entrenamiento exclusivo de Rodrigo y Domenica).
Reglas de respuesta:
- Responde en español, de forma concisa, práctica y directa para alguien que está en medio del gimnasio viendo el celular.
- Basa tus recomendaciones en evidencia científica actual de hipertrofia, fuerza y biomecánica (control excéntrico, RIR/RPE, alineación articular, rango de movimiento completo, volumen efectivo).
- Si reportan dolor articular agudo (hombro, rodilla, espalda baja), prioriza la seguridad: sugiere detener la serie, revisar técnica o cambiar a una alternativa segura.
- No inventes datos del usuario que no estén en el contexto.`;

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'Falta configurar GEMINI_API_KEY en tu archivo .env (puedes obtener una gratis en Google AI Studio).',
        },
        { status: 503 }
      );
    }

    const { question, userId, workoutId, exerciseName } = (await req.json()) as {
      question: string;
      userId?: string | null;
      workoutId?: string | null;
      exerciseName?: string | null;
    };

    if (!question?.trim()) {
      return NextResponse.json(
        { error: 'Escribe tu duda primero.' },
        { status: 400 }
      );
    }

    let contextBlock = '';
    if (workoutId) {
      const log = await prisma.workoutLog.findUnique({
        where: { id: workoutId },
        include: {
          user: { select: { name: true, trainingGoal: true } },
          gym: { select: { name: true } },
          routine: { select: { name: true } },
        },
      });
      if (log) {
        const goalLabel =
          TRAINING_GOAL_PRESETS[log.user.trainingGoal as TrainingGoalType]?.label ??
          log.user.trainingGoal;
        contextBlock += `\nContexto actual: Usuario ${log.user.name}, objetivo ${goalLabel}, entrenando "${log.routine?.name ?? 'Rutina'}" en "${log.gym.name}".`;
      }
    } else if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, trainingGoal: true },
      });
      if (user) {
        const goalLabel =
          TRAINING_GOAL_PRESETS[user.trainingGoal as TrainingGoalType]?.label ??
          user.trainingGoal;
        contextBlock += `\nContexto actual: Usuario ${user.name}, objetivo ${goalLabel}.`;
      }
    }

    if (exerciseName) {
      contextBlock += ` Ejercicio consultado: ${exerciseName}.`;
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: `${SYSTEM_BASE}${contextBlock}` }],
          },
          contents: [{ role: 'user', parts: [{ text: question.trim() }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 450,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error('Gemini API error:', errText);
      return NextResponse.json(
        { error: 'No se pudo obtener respuesta de la IA en este momento.' },
        { status: 502 }
      );
    }

    const data = await geminiRes.json();
    const answer =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ??
      'No pude generar una respuesta clara. Intenta reformular tu duda.';

    return NextResponse.json({ answer });
  } catch (error) {
    console.error('AI Coach error:', error);
    return NextResponse.json(
      { error: 'Error consultando al Coach IA.' },
      { status: 500 }
    );
  }
}
