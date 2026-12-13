'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface CacheEntry<T> {
  data: T;
  updatedAt: number;
}

const cacheStore = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const subscribers = new Map<string, Set<() => void>>();

function notifySubscribers(key: string) {
  const subs = subscribers.get(key);
  if (!subs) return;
  for (const cb of subs) cb();
}

export function getCachedData<T>(key: string): T | undefined {
  return cacheStore.get(key)?.data as T | undefined;
}

export function setCachedData<T>(key: string, data: T): void {
  cacheStore.set(key, { data, updatedAt: Date.now() });
  notifySubscribers(key);
}

export function invalidateCache(keyOrPrefix: string): void {
  for (const key of Array.from(cacheStore.keys())) {
    if (key === keyOrPrefix || key.startsWith(keyOrPrefix)) {
      cacheStore.delete(key);
      notifySubscribers(key);
    }
  }
}

export async function fetchWithDedup<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const canDedup = method === 'GET' && !init?.body;

  if (canDedup) {
    const existing = inFlightRequests.get(url);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const promise = fetch(url, init)
    .then(async (res) => {
      const json = (await res.json()) as T;
      if (res.ok && canDedup) {
        setCachedData(url, json);
      }
      return json;
    })
    .finally(() => {
      if (canDedup) {
        inFlightRequests.delete(url);
      }
    });

  if (canDedup) {
    inFlightRequests.set(url, promise);
  }

  return promise;
}

export interface UseCachedFetchOptions {
  /** Minimum ms before revalidating cached data on mount (default: 0 = always SWR) */
  staleTimeMs?: number;
  /** Skip fetching when false */
  enabled?: boolean;
}

export function useCachedFetch<T>(
  url: string | null,
  options?: UseCachedFetchOptions
) {
  const staleTimeMs = options?.staleTimeMs ?? 0;
  const enabled = options?.enabled ?? true;

  const [data, setData] = useState<T | undefined>(() =>
    url ? getCachedData<T>(url) : undefined
  );
  const [loading, setLoading] = useState<boolean>(() =>
    Boolean(url && enabled && getCachedData<T>(url) === undefined)
  );
  const [refreshing, setRefreshing] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const revalidate = useCallback(
    async (force = false) => {
      if (!url || !enabled) return undefined;
      const cached = cacheStore.get(url);
      if (
        !force &&
        cached &&
        staleTimeMs > 0 &&
        Date.now() - cached.updatedAt < staleTimeMs
      ) {
        if (mountedRef.current) {
          setData(cached.data as T);
          setLoading(false);
        }
        return cached.data as T;
      }

      if (cached === undefined && mountedRef.current) {
        setLoading(true);
      } else if (mountedRef.current) {
        setRefreshing(true);
      }

      try {
        const fresh = await fetchWithDedup<T>(url);
        if (mountedRef.current) {
          setData(fresh);
        }
        return fresh;
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [url, enabled, staleTimeMs]
  );

  useEffect(() => {
    if (!url || !enabled) {
      setLoading(false);
      return;
    }

    const cached = getCachedData<T>(url);
    if (cached !== undefined) {
      setData(cached);
      setLoading(false);
    }

    // Subscribe to external cache updates (e.g. from another component or mutation)
    let subs = subscribers.get(url);
    if (!subs) {
      subs = new Set();
      subscribers.set(url, subs);
    }
    const onUpdate = () => {
      if (!mountedRef.current) return;
      const latest = getCachedData<T>(url);
      if (latest !== undefined) {
        setData(latest);
        setLoading(false);
      }
    };
    subs.add(onUpdate);

    void revalidate(false);

    return () => {
      subs?.delete(onUpdate);
    };
  }, [url, enabled, revalidate]);

  const mutate = useCallback(
    (updater: T | ((prev: T | undefined) => T)) => {
      if (!url) return;
      const prev = getCachedData<T>(url);
      const next =
        typeof updater === 'function'
          ? (updater as (p: T | undefined) => T)(prev)
          : updater;
      setCachedData(url, next);
      setData(next);
    },
    [url]
  );

  return {
    data,
    loading,
    refreshing,
    refresh: () => revalidate(true),
    mutate,
  };
}
