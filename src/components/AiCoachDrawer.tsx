'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Sparkles, X, Send } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  '¿Cómo sé si mi RPE es 8 u 9?',
  'Siento molestia en el hombro/rodilla, ¿qué ajusto?',
  '¿Cuánto descanso entre series es ideal hoy?',
];

export function AiCoachDrawer() {
  const params = useParams<{ id?: string }>();
  const workoutId = typeof params?.id === 'string' ? params.id : null;

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: '¡Hola! Soy su Coach Biomecánico IA. Pregúntenme cualquier duda de técnica, molestias, RPE o sustituciones en tiempo real.',
    },
  ]);

  const askCoach = async (questionText: string) => {
    const clean = questionText.trim();
    if (!clean || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          workoutId,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.ok
            ? data.answer
            : data.error ?? 'Error consultando al Coach IA.',
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Error de conexión con el Coach IA.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Botón flotante discreto encima del BottomNav */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-20 right-3 z-30 flex items-center gap-1.5 rounded-full border border-blue-500/40 bg-zinc-900/95 px-3.5 py-2 text-xs font-bold text-blue-300 shadow-lg backdrop-blur-md active:scale-95 md:bottom-6 md:right-6"
        >
          <Sparkles className="h-4 w-4 text-amber-400" />
          Coach IA
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4">
          <div className="flex h-[80vh] w-full max-w-md flex-col rounded-t-3xl border border-zinc-800 bg-zinc-950 sm:max-w-lg sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span className="text-sm font-bold text-white">
                  Coach Biomecánico IA
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    m.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'border border-zinc-800 bg-zinc-900 text-zinc-200'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="text-[11px] text-zinc-400">
                  Analizando consulta...
                </div>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto border-t border-zinc-900 px-3 py-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => askCoach(q)}
                  className="shrink-0 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[10px] text-zinc-300 hover:border-zinc-700"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askCoach(input);
              }}
              className="flex items-center gap-2 border-t border-zinc-800 p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pregunta sobre técnica, peso o molestias..."
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
