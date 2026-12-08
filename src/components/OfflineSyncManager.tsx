'use client';

import { useCallback, useEffect, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { flushOfflineQueue, getOfflineQueue } from '@/lib/offlineQueue';

export function OfflineSyncManager() {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  const syncNow = useCallback(async () => {
    const queue = getOfflineQueue();
    setPendingCount(queue.length);
    if (!navigator.onLine || queue.length === 0) return;

    setSyncing(true);
    try {
      const res = await flushOfflineQueue();
      setPendingCount(res.remaining);
      if (res.synced > 0) {
        setJustSynced(true);
        setTimeout(() => setJustSynced(false), 3000);
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    setPendingCount(getOfflineQueue().length);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    const handleOnline = () => {
      setIsOnline(true);
      void syncNow();
    };
    const handleOffline = () => setIsOnline(false);
    const handleQueueUpdate = () => setPendingCount(getOfflineQueue().length);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('duofit-queue-updated', handleQueueUpdate);

    void syncNow();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('duofit-queue-updated', handleQueueUpdate);
    };
  }, [syncNow]);

  if (isOnline && pendingCount === 0 && !justSynced) {
    return null;
  }

  return (
    <div className="sticky top-0 z-50 mx-auto w-full max-w-md px-3 pt-2 md:max-w-3xl lg:max-w-5xl">
      {!isOnline ? (
        <div className="flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-950/90 px-3 py-2 text-[11px] text-amber-200 shadow-lg backdrop-blur-md">
          <span className="flex items-center gap-1.5 font-medium">
            <WifiOff className="h-3.5 w-3.5 text-amber-400" />
            Sin señal • Guardando localmente
          </span>
          {pendingCount > 0 && (
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-bold">
              {pendingCount} pend.
            </span>
          )}
        </div>
      ) : syncing ? (
        <div className="flex items-center gap-2 rounded-xl border border-blue-500/40 bg-blue-950/90 px-3 py-2 text-[11px] text-blue-200 shadow-lg">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-blue-400" />
          <span>Sincronizando {pendingCount} cambio(s)...</span>
        </div>
      ) : justSynced ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/90 px-3 py-2 text-[11px] text-emerald-200 shadow-lg">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>¡Datos sincronizados con la nube!</span>
        </div>
      ) : null}
    </div>
  );
}
