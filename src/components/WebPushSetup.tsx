'use client';

import { useState } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

interface WebPushSetupProps {
  userId: string;
  userName: string;
}

export function WebPushSetup({ userId, userName }: WebPushSetupProps) {
  const [status, setStatus] = useState<'idle' | 'active' | 'denied' | 'error'>(
    typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
      ? 'active'
      : 'idle'
  );
  const [loading, setLoading] = useState(false);

  const enableWebPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setStatus('error');
      return;
    }

    setLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setStatus('denied');
        return;
      }

      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.register('/sw.js');
        const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (vapidKey && 'pushManager' in reg) {
          const subscription = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidKey),
          });
          await fetch('/api/push/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, subscription }),
          });
        }
      }

      setStatus('active');
    } catch {
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-blue-500/30 bg-blue-950/20 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-bold text-blue-300">
          <Bell className="h-4 w-4" />
          Notificaciones Web (Principal)
        </span>
        {status === 'active' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Activas
          </span>
        )}
      </div>

      <p className="text-[11px] text-zinc-300">
        Recibe avisos en este dispositivo cuando tu pareja empiece o termine su entrenamiento.
      </p>

      <button
        type="button"
        disabled={loading}
        onClick={enableWebPush}
        className="w-full rounded-lg bg-blue-600 py-2 text-xs font-bold text-white active:bg-blue-500 disabled:opacity-50"
      >
        {loading
          ? 'Activando...'
          : status === 'active'
            ? `Vincular este dispositivo a ${userName}`
            : `Activar Notificaciones Web para ${userName}`}
      </button>

      {status === 'denied' && (
        <p className="text-[11px] text-amber-300">
          Permiso denegado en el navegador. Habilítalo en los ajustes del sitio.
        </p>
      )}
    </div>
  );
}
