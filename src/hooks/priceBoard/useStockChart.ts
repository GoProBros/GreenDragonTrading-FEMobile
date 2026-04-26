/**
 * useStockChart — ticker search, OHLCV fetching, and real-time candle subscription.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Keyboard } from 'react-native';
import { Primary, Stock } from '@/constants';
import { useMarketData } from '@/context';
import { symbolService } from '@/services/rest';
import { ohlcvService, getInitialPageRange, getMorePageRange } from '@/services/marketData';
import type { OhlcvDataPoint, OhlcvCandle, OhlcvTimeframe } from '@/services/marketData';
import marketDataService from '@/services/marketData';
import type { SimpleSymbolDto } from '@/types/symbol';

export type TabKey = '1m' | '5p' | '1h' | '1d' | '1w' | '1M';

export const TIMEFRAME_BY_TAB: Record<TabKey, OhlcvTimeframe> = {
  '1m': 'M1',
  '5p': 'M5',
  '1h': 'H1',
  '1d': 'D1',
  '1w': 'W1',
  '1M': 'MN1',
};

export interface UseStockChartReturn {
  ticker: string;
  inputText: string;
  searchResults: SimpleSymbolDto[];
  isSearching: boolean;
  showDropdown: boolean;
  activeTab: TabKey;
  currentTf: OhlcvTimeframe;
  candles: OhlcvDataPoint[];
  isLoadingChart: boolean;
  isLoadingMore: boolean;
  pendingPrependCountRef: React.MutableRefObject<number>;
  data: ReturnType<ReturnType<typeof useMarketData>['getSymbolData']>;
  lastPrice: number;
  referencePrice: number;
  change: number;
  ratioChange: number;
  isUp: boolean;
  priceColor: string;
  isConnected: boolean;
  handleSearchInput: (text: string) => void;
  selectTicker: (t: string) => void;
  applySearch: () => void;
  setActiveTab: (tab: TabKey) => void;
  handleLoadMore: () => Promise<void>;
}

export function useStockChart(initialTicker?: string): UseStockChartReturn {
  const { getSymbolData, subscribeToSymbols, unsubscribeFromSymbols, isConnected } = useMarketData();

  const defaultTicker = (initialTicker?.toUpperCase() ?? 'FPT');
  const [ticker, setTicker] = useState(defaultTicker);
  const [inputText, setInputText] = useState(defaultTicker);
  const [searchResults, setSearchResults] = useState<SimpleSymbolDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('1d');
  const currentTf = TIMEFRAME_BY_TAB[activeTab];

  const [candles, setCandles] = useState<OhlcvDataPoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const oldestDateRef = useRef<string | null>(null);
  const hasMoreRef = useRef(true);
  const isLoadingMoreRef = useRef(false);
  const pendingPrependCountRef = useRef(0);
  const prevTickerRef = useRef('');
  const prevTfRef = useRef('');
  const ohlcvCallbackRef = useRef<((c: OhlcvCandle) => void) | null>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Subscribe to ticker price
  useEffect(() => {
    const prev = prevTickerRef.current;
    if (prev && prev !== ticker) unsubscribeFromSymbols([prev]);
    prevTickerRef.current = ticker;
    subscribeToSymbols([ticker]);
  }, [ticker, subscribeToSymbols, unsubscribeFromSymbols]);

  // Fetch historical OHLCV + subscribe to real-time candles
  useEffect(() => {
    let cancelled = false;

    if (ohlcvCallbackRef.current && prevTfRef.current) {
      marketDataService.unsubscribeFromOhlcv(
        prevTickerRef.current || ticker,
        prevTfRef.current,
        ohlcvCallbackRef.current,
      );
    }
    prevTfRef.current = currentTf;

    setIsLoadingChart(true);
    setCandles([]);
    oldestDateRef.current = null;
    hasMoreRef.current = true;

    const { fromDate, toDate } = getInitialPageRange(currentTf);
    ohlcvService.fetchOhlcv(ticker, currentTf, fromDate, toDate).then(data => {
      if (!cancelled) {
        setCandles(data);
        setIsLoadingChart(false);
        if (data.length > 0) {
          oldestDateRef.current = new Date(data[0].time).toISOString().split('T')[0];
        }
        hasMoreRef.current = data.length >= 5;
      }
    });

    const onCandle = (candle: OhlcvCandle) => {
      if (cancelled) return;
      const point: OhlcvDataPoint = {
        time: new Date(candle.startTime).getTime(),
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volume,
      };
      setCandles(prev => {
        if (prev.length === 0) return [point];
        const last = prev[prev.length - 1];
        if (last.time === point.time) return [...prev.slice(0, -1), point];
        return [...prev, point];
      });
    };
    ohlcvCallbackRef.current = onCandle;
    marketDataService.subscribeToOhlcv(ticker, currentTf, onCandle);

    return () => {
      cancelled = true;
      marketDataService.unsubscribeFromOhlcv(ticker, currentTf, onCandle);
    };
  }, [ticker, currentTf]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMoreRef.current || !hasMoreRef.current || !oldestDateRef.current) return;
    isLoadingMoreRef.current = true;
    setIsLoadingMore(true);
    try {
      const { fromDate, toDate } = getMorePageRange(currentTf, oldestDateRef.current);
      const moreData = await ohlcvService.fetchOhlcv(ticker, currentTf, fromDate, toDate);
      if (moreData.length === 0) {
        hasMoreRef.current = false;
      } else {
        oldestDateRef.current = new Date(moreData[0].time).toISOString().split('T')[0];
        setCandles(prev => {
          const existingTimes = new Set(prev.map(c => c.time));
          const unique = moreData.filter(c => !existingTimes.has(c.time));
          pendingPrependCountRef.current = unique.length;
          return unique.length > 0 ? [...unique, ...prev] : prev;
        });
        if (moreData.length < 5) hasMoreRef.current = false;
      }
    } finally {
      isLoadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [ticker, currentTf]);

  const handleSearchInput = useCallback((text: string) => {
    const upper = text.toUpperCase();
    setInputText(upper);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!upper.trim()) { setShowDropdown(false); return; }
    searchTimerRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await symbolService.searchSymbols({ searchTerm: upper, pageSize: 10 });
        if (res.isSuccess && res.data?.items) {
          setSearchResults(res.data.items);
          setShowDropdown(true);
        }
      } catch { /* ignore */ } finally {
        setIsSearching(false);
      }
    }, 350);
  }, []);

  const selectTicker = useCallback((t: string) => {
    const upper = t.toUpperCase();
    setTicker(upper);
    setInputText(upper);
    setShowDropdown(false);
    Keyboard.dismiss();
  }, []);

  const applySearch = useCallback(() => {
    const t = inputText.trim();
    if (t) selectTicker(t);
  }, [inputText, selectTicker]);

  const data = getSymbolData(ticker);
  const lastPrice = data?.lastPrice ?? 0;
  const referencePrice = data?.referencePrice ?? 0;
  const change = data?.change ?? 0;
  const ratioChange = data?.ratioChange ?? 0;
  const isUp = change >= 0;
  const priceColor = !referencePrice ? Primary[400]
    : lastPrice > referencePrice ? Stock.increase
    : lastPrice < referencePrice ? Stock.decrease
    : Stock.reference;

  return {
    ticker,
    inputText,
    searchResults,
    isSearching,
    showDropdown,
    activeTab,
    currentTf,
    candles,
    isLoadingChart,
    isLoadingMore,
    pendingPrependCountRef,
    data,
    lastPrice,
    referencePrice,
    change,
    ratioChange,
    isUp,
    priceColor,
    isConnected,
    handleSearchInput,
    selectTicker,
    applySearch,
    setActiveTab,
    handleLoadMore,
  };
}
