/**
 * useMarketIndices — Manages market index list, live snapshots, and SignalR subscriptions.
 *
 * Responsibilities:
 *  - REST: load index metadata + initial snapshot
 *  - Periodic retry while empty (every 15s)
 *  - SignalR: subscribe to indices, merge incoming updates into the live map
 *  - Expose a manual refresh function the screen can call from a refresh button
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import marketDataService from '@/services/marketData';
import { fetchAllMarketIndices, fetchLiveIndices, type MarketIndexInfo } from '@/services/marketData';
import type { LiveIndexData } from '@/types/marketData';
import { normalizeIndexCode } from '@/utils/priceBoard';

const RETRY_INTERVAL_MS = 15_000;

interface UseMarketIndicesResult {
  indexList: MarketIndexInfo[];
  indexData: Map<string, LiveIndexData>;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

export function useMarketIndices(): UseMarketIndicesResult {
  const [indexList, setIndexList] = useState<MarketIndexInfo[]>([]);
  const [indexData, setIndexData] = useState<Map<string, LiveIndexData>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const mountedRef = useRef(true);

  const refresh = useCallback(async () => {
    try {
      setIsLoading(true);

      const allIndices = await fetchAllMarketIndices().catch((err: unknown) => {
        if (__DEV__) console.warn('[useMarketIndices] fetchAll failed:', err instanceof Error ? err.message : String(err));
        return [] as MarketIndexInfo[];
      });
      if (!mountedRef.current) return;
      setIndexList(allIndices);

      const codes = allIndices.map((i) => i.code);
      if (codes.length === 0) return;

      const snapshots = await fetchLiveIndices(codes).catch((err: unknown) => {
        if (__DEV__) console.warn('[useMarketIndices] fetchLive failed:', err instanceof Error ? err.message : String(err));
        return [] as LiveIndexData[];
      });
      if (!mountedRef.current) return;

      const next = new Map<string, LiveIndexData>();
      snapshots.forEach((item) => {
        const code = normalizeIndexCode(item.code);
        if (code) next.set(code, { ...item, code });
      });
      setIndexData(next);
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, []);

  // Initial REST load
  useEffect(() => {
    mountedRef.current = true;
    void refresh();
    return () => {
      mountedRef.current = false;
    };
  }, [refresh]);

  // Periodic retry while still empty
  useEffect(() => {
    if (indexData.size > 0) return;
    const id = setInterval(() => {
      if (mountedRef.current && indexData.size === 0) {
        void refresh();
      }
    }, RETRY_INTERVAL_MS);
    return () => clearInterval(id);
  }, [indexData.size, refresh]);

  // SignalR subscription — only after we know which indices to follow
  useEffect(() => {
    if (indexList.length === 0) return;

    const codes = indexList.map((i) => i.code);
    marketDataService.subscribeToIndices(codes).catch((err) => {
      if (__DEV__) console.error('[useMarketIndices] subscribe failed:', err);
    });

    const unsub = marketDataService.onIndexDataReceived((update: LiveIndexData) => {
      const code = normalizeIndexCode(update.code);
      if (!code) return;
      setIndexData((prev) => {
        const next = new Map(prev);
        next.set(code, { ...update, code });
        return next;
      });
    });

    return () => {
      marketDataService.unsubscribeFromIndices(codes).catch(() => undefined);
      unsub();
    };
  }, [indexList]);

  return { indexList, indexData, isLoading, refresh };
}
