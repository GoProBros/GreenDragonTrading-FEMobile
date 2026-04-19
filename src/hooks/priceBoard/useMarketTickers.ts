/**
 * useMarketTickers — Loads tickers for the chosen market filter (HOSE / VN30 / HNX / HNX30 / UPCOM)
 * and manages SignalR subscriptions only for the visible viewport (with a buffer).
 *
 * Concerns:
 *  - Debounce filter changes so rapid pill taps do not re-fetch
 *  - Cache the ticker list per filter to avoid refetch
 *  - Paginate via `visibleTickerCount` (load-more)
 *  - Track viewport tickers from FlatList and subscribe only to that window
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ViewToken } from 'react-native';
import { symbolService } from '@/services/rest';
import { useMarketDataActions } from '@/context';
import { areStringArraysEqual } from '@/utils/priceBoard';

export type MarketFilter = 'HOSE' | 'VN30' | 'HNX' | 'HNX30' | 'UPCOM';

const TICKERS_BATCH_SIZE = 30;
const SUBSCRIPTION_MIN_COUNT = 15;
const VIEWPORT_SUBSCRIBE_BUFFER = 5;
const FILTER_DEBOUNCE_MS = 140;

const EXCHANGE_MAP: Record<Exclude<MarketFilter, 'VN30' | 'HNX30'>, 'HSX' | 'HNX' | 'UPCOM'> = {
  HOSE: 'HSX',
  HNX: 'HNX',
  UPCOM: 'UPCOM',
};

interface UseMarketTickersOptions {
  /** When false, the hook unsubscribes everything and skips loads (e.g. when the tab is not visible). */
  enabled: boolean;
}

interface UseMarketTickersResult {
  filter: MarketFilter;
  setFilter: (filter: MarketFilter) => void;
  displayedTickers: string[];
  isLoading: boolean;
  loadMore: () => void;
  reload: () => void;
  viewabilityConfig: { itemVisiblePercentThreshold: number };
  onViewableItemsChanged: (info: { viewableItems: ViewToken<string>[] }) => void;
}

export function useMarketTickers({ enabled }: UseMarketTickersOptions): UseMarketTickersResult {
  const { subscribeToSymbols, unsubscribeFromSymbols } = useMarketDataActions();

  const [filter, setFilter] = useState<MarketFilter>('HOSE');
  const [effectiveFilter, setEffectiveFilter] = useState<MarketFilter>('HOSE');
  const [tickers, setTickers] = useState<string[]>([]);
  const [visibleCount, setVisibleCount] = useState(TICKERS_BATCH_SIZE);
  const [visibleTickers, setVisibleTickers] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);

  const subscribedRef = useRef<string[]>([]);
  const cacheRef = useRef<Partial<Record<MarketFilter, string[]>>>({});
  const viewabilityConfigRef = useRef({ itemVisiblePercentThreshold: 60 });

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken<string>[] }) => {
    const next = viewableItems
      .map((v) => v.item)
      .filter((t): t is string => typeof t === 'string');
    setVisibleTickers((prev) => (areStringArraysEqual(prev, next) ? prev : next));
  }).current;

  // Debounce filter taps
  useEffect(() => {
    const id = setTimeout(() => setEffectiveFilter(filter), FILTER_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [filter]);

  const displayedTickers = useMemo(
    () => tickers.slice(0, visibleCount),
    [tickers, visibleCount],
  );

  // Compute which tickers fall inside the viewport window (with a buffer).
  const subscriptionTargets = useMemo(() => {
    if (displayedTickers.length === 0) return [];
    if (visibleTickers.length === 0) {
      return displayedTickers.slice(0, SUBSCRIPTION_MIN_COUNT);
    }
    const visibleIndexList = visibleTickers
      .map((t) => displayedTickers.indexOf(t))
      .filter((i) => i >= 0);
    if (visibleIndexList.length === 0) {
      return displayedTickers.slice(0, SUBSCRIPTION_MIN_COUNT);
    }
    const minIdx = Math.min(...visibleIndexList);
    const maxIdx = Math.max(...visibleIndexList);
    const start = Math.max(0, minIdx - VIEWPORT_SUBSCRIBE_BUFFER);
    const end = Math.min(displayedTickers.length, maxIdx + VIEWPORT_SUBSCRIBE_BUFFER + 1);
    return displayedTickers.slice(start, end);
  }, [displayedTickers, visibleTickers]);

  // Clear viewport state when the effective filter changes
  useEffect(() => {
    if (!enabled) return;
    if (subscribedRef.current.length > 0) {
      unsubscribeFromSymbols(subscribedRef.current);
      subscribedRef.current = [];
    }
    setVisibleTickers([]);
  }, [effectiveFilter, enabled, unsubscribeFromSymbols]);

  // Load tickers for the active filter
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const controller = new AbortController();
    const { signal } = controller;

    const apply = (next: string[]) => {
      if (cancelled) return;
      setTickers(next);
      setVisibleCount(TICKERS_BATCH_SIZE);
      setVisibleTickers([]);
    };

    const load = async () => {
      const cached = cacheRef.current[effectiveFilter];
      if (cached) {
        apply(cached);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        let next: string[] = [];
        if (effectiveFilter === 'VN30' || effectiveFilter === 'HNX30') {
          next = await symbolService.getIndexConstituents(effectiveFilter, signal);
        } else {
          next = await symbolService.getTickersByExchange(EXCHANGE_MAP[effectiveFilter], signal);
        }
        cacheRef.current[effectiveFilter] = next;
        apply(next);
      } catch (err) {
        if (__DEV__) console.warn('[useMarketTickers] load failed:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [effectiveFilter, enabled, reloadVersion]);

  // Diff subscribe / unsubscribe based on viewport window
  useEffect(() => {
    if (!enabled) return;
    const prev = new Set(subscribedRef.current.map((t) => t.toUpperCase()));
    const next = new Set(subscriptionTargets.map((t) => t.toUpperCase()));

    const toSubscribe = Array.from(next).filter((t) => !prev.has(t));
    const toUnsubscribe = Array.from(prev).filter((t) => !next.has(t));

    if (toUnsubscribe.length > 0) unsubscribeFromSymbols(toUnsubscribe);
    if (toSubscribe.length > 0) subscribeToSymbols(toSubscribe);

    subscribedRef.current = Array.from(next);
  }, [subscriptionTargets, enabled, subscribeToSymbols, unsubscribeFromSymbols]);

  // Cleanup when disabled (e.g. user switches away from the Market tab)
  useEffect(() => {
    if (enabled) return;
    if (subscribedRef.current.length > 0) {
      unsubscribeFromSymbols(subscribedRef.current);
      subscribedRef.current = [];
    }
  }, [enabled, unsubscribeFromSymbols]);

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => {
      if (prev >= tickers.length) return prev;
      return Math.min(prev + TICKERS_BATCH_SIZE, tickers.length);
    });
  }, [tickers.length]);

  const reload = useCallback(() => {
    delete cacheRef.current[effectiveFilter];
    setReloadVersion((v) => v + 1);
  }, [effectiveFilter]);

  return {
    filter,
    setFilter,
    displayedTickers,
    isLoading,
    loadMore,
    reload,
    viewabilityConfig: viewabilityConfigRef.current,
    onViewableItemsChanged,
  };
}
