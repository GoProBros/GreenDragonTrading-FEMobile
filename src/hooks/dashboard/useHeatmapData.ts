/**
 * useHeatmapData — Loads heatmap items, subscribes to SignalR realtime ticks,
 * and exposes filtered + memoized treemap layout.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import marketDataService from '@/services/marketData';
import { symbolService } from '@/services/rest';
import heatmapService, { type HeatmapItem } from '@/services/rest/heatmapService';
import {
  computeHeatmapLayout,
  type SectorGroup,
} from '@/components/dashboard/modules/heatmap/squarify';
import type { MarketSymbolDto } from '@/types/marketData';

export type ExchangeType = 'HSX' | 'HNX' | 'UPCOM';
/** Arbitrary index code (e.g. 'VN30', 'HNX30', 'VN100', …) or null for full market */
export type IndexFilter = string | null;

const REALTIME_THROTTLE_MS = 500;

interface UseHeatmapDataParams {
  exchange: ExchangeType | null;
  indexFilter: IndexFilter;
  activeSector: string | null;
  watchlistTickers: string[] | null;
  mapWidth: number;
  heatmapHeight: number;
}

export interface UseHeatmapDataResult {
  isLoading: boolean;
  sectorNames: string[];
  sectorRects: ReturnType<typeof computeHeatmapLayout>['sectorRects'];
  stockRects: ReturnType<typeof computeHeatmapLayout>['stockRects'];
  itemsMapRef: React.MutableRefObject<Map<string, HeatmapItem>>;
}

export const useHeatmapData = ({
  exchange,
  indexFilter,
  activeSector,
  watchlistTickers,
  mapWidth,
  heatmapHeight,
}: UseHeatmapDataParams): UseHeatmapDataResult => {
  const [isLoading, setIsLoading] = useState(false);
  const [sectorNames, setSectorNames] = useState<string[]>([]);
  const [version, setVersion] = useState(0);

  const itemsMapRef = useRef<Map<string, HeatmapItem>>(new Map());
  const subscribedRef = useRef<string[]>([]);
  const lastExchangeRef = useRef<ExchangeType | null | undefined>(undefined);
  const lastIndexRef = useRef<IndexFilter | undefined>(undefined);
  const throttleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load + subscribe pipeline.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const isFilterChanged =
        lastExchangeRef.current !== exchange || lastIndexRef.current !== indexFilter;
      lastExchangeRef.current = exchange;
      lastIndexRef.current = indexFilter;

      if (itemsMapRef.current.size === 0 || isFilterChanged) {
        setIsLoading(true);
      }

      if (isFilterChanged && subscribedRef.current.length > 0) {
        marketDataService.unsubscribeFromSymbols(subscribedRef.current);
        subscribedRef.current = [];
        itemsMapRef.current.clear();
      }

      try {
        let indexTickers: string[] | undefined;
        if (indexFilter) {
          indexTickers = await symbolService.getIndexConstituents(indexFilter);
          if (cancelled) return;
          if (indexTickers.length === 0) {
            if (__DEV__) console.warn(`[useHeatmapData] No constituents for ${indexFilter}`);
            setIsLoading(false);
            return;
          }
        }

        const data = await heatmapService.getHeatmapData(
          exchange ?? undefined,
          undefined,
          indexTickers,
        );
        if (cancelled) return;

        let items = data.items;
        if (indexTickers && indexTickers.length > 0 && items.length > indexTickers.length * 2) {
          const tickerSet = new Set(indexTickers.map((t) => t.toUpperCase()));
          items = items.filter((i) => tickerSet.has(i.ticker.toUpperCase()));
        }

        items.forEach((item) => itemsMapRef.current.set(item.ticker, item));

        const secs = Array.from(new Set(items.map((i) => i.sectorName || 'Khác'))).sort();
        setSectorNames(secs);
        setVersion((v) => v + 1);

        const tickers = items.map((i) => i.ticker);
        const alreadySubscribed =
          subscribedRef.current.length === tickers.length &&
          subscribedRef.current.every((t) => tickers.includes(t));

        if (tickers.length > 0 && !alreadySubscribed) {
          if (subscribedRef.current.length > 0) {
            marketDataService.unsubscribeFromSymbols(subscribedRef.current);
          }
          await marketDataService.subscribeToSymbols(tickers);
          subscribedRef.current = tickers;
        }
      } catch (e) {
        if (__DEV__) console.error('[useHeatmapData] Load error:', e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [exchange, indexFilter]);

  // Cleanup all subscriptions on unmount.
  useEffect(() => {
    return () => {
      if (subscribedRef.current.length > 0) {
        marketDataService.unsubscribeFromSymbols(subscribedRef.current);
      }
    };
  }, []);

  // Realtime updates (throttled).
  const realtimeCallback = useCallback((data: MarketSymbolDto) => {
    const ticker = data.ticker?.toUpperCase();
    const existing = itemsMapRef.current.get(ticker);
    if (!existing || !data.lastPrice || data.lastPrice === 0) return;

    const changePercent = data.ratioChange ?? existing.changePercent;
    if (
      Math.abs(data.lastPrice - existing.currentPrice) < 0.01 &&
      Math.abs(changePercent - existing.changePercent) < 0.01
    ) {
      return;
    }

    itemsMapRef.current.set(ticker, {
      ...existing,
      currentPrice: data.lastPrice,
      changePercent,
      changeValue: data.change ?? existing.changeValue,
      volume: data.totalVol || existing.volume,
      totalValue: data.totalVal || existing.totalValue,
    });

    if (!throttleRef.current) {
      throttleRef.current = setTimeout(() => {
        throttleRef.current = null;
        setVersion((v) => v + 1);
      }, REALTIME_THROTTLE_MS);
    }
  }, []);

  useEffect(() => {
    const unsub = marketDataService.onAllMarketData(realtimeCallback);
    return unsub;
  }, [realtimeCallback]);

  // Compute treemap layout.
  const { sectorRects, stockRects } = useMemo(() => {
    let items = Array.from(itemsMapRef.current.values());
    if (items.length === 0) return { sectorRects: [], stockRects: [] };

    if (watchlistTickers && watchlistTickers.length > 0) {
      const set = new Set(watchlistTickers);
      items = items.filter((i) => set.has(i.ticker));
    }

    if (activeSector) {
      items = items.filter((i) => (i.sectorName || 'Khác') === activeSector);
    }

    const sectorMap = new Map<string, SectorGroup>();
    items.forEach((item) => {
      const key = item.sectorName || 'Khác';
      const val = item.totalValue > 0 ? item.totalValue : item.volume * item.currentPrice;
      const existing = sectorMap.get(key);
      if (existing) {
        existing.value += val;
        existing.stocks.push(item);
      } else {
        sectorMap.set(key, { name: key, value: val, stocks: [item] });
      }
    });

    const sectors = Array.from(sectorMap.values()).filter((s) => s.value > 0);
    return computeHeatmapLayout(sectors, mapWidth || 300, heatmapHeight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, activeSector, watchlistTickers, mapWidth, heatmapHeight]);

  return {
    isLoading,
    sectorNames,
    sectorRects,
    stockRects,
    itemsMapRef,
  };
};
