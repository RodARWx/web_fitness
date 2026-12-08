export interface QueuedRequest {
  id: string;
  url: string;
  method: 'PATCH' | 'POST';
  body: string;
  createdAt: number;
}

const QUEUE_KEY = 'duofit_offline_queue_v1';

export function getOfflineQueue(): QueuedRequest[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedRequest[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineRequest(
  url: string,
  method: 'PATCH' | 'POST',
  payload: unknown
): QueuedRequest[] {
  const queue = getOfflineQueue();
  const entry: QueuedRequest = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    url,
    method,
    body: JSON.stringify(payload),
    createdAt: Date.now(),
  };
  const next = [...queue, entry];
  localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('duofit-queue-updated'));
  return next;
}

export async function flushOfflineQueue(): Promise<{
  synced: number;
  remaining: number;
}> {
  if (typeof window === 'undefined' || !navigator.onLine) {
    return { synced: 0, remaining: getOfflineQueue().length };
  }

  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const remaining: QueuedRequest[] = [];
  let synced = 0;

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    try {
      const res = await fetch(item.url, {
        method: item.method,
        headers: { 'Content-Type': 'application/json' },
        body: item.body,
      });
      if (res.ok) {
        synced++;
      } else {
        remaining.push(item);
      }
    } catch {
      // Se cortó de nuevo la señal; conservamos este y los siguientes
      remaining.push(...queue.slice(i));
      break;
    }
  }

  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  window.dispatchEvent(new Event('duofit-queue-updated'));
  return { synced, remaining: remaining.length };
}

export async function sendWithOfflineSupport(
  url: string,
  method: 'PATCH' | 'POST',
  payload: unknown
): Promise<{ ok: boolean; queuedOffline: boolean }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    enqueueOfflineRequest(url, method, payload);
    return { ok: true, queuedOffline: true };
  }

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return { ok: true, queuedOffline: false };
    }
    return { ok: false, queuedOffline: false };
  } catch {
    enqueueOfflineRequest(url, method, payload);
    return { ok: true, queuedOffline: true };
  }
}

export function cacheWorkoutSnapshot(workoutId: string, data: unknown) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`duofit_workout_${workoutId}`, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export function getCachedWorkoutSnapshot<T>(workoutId: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`duofit_workout_${workoutId}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
