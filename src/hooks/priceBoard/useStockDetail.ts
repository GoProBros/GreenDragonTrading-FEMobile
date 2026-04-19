/**
 * useStockDetail — market data, subscriptions, formatters for StockDetailScreen.
 */

import { useState, useEffect, useRef } from 'react';
import { Stock, Neutral, Primary } from '@/constants';
import { useMarketData } from '@/context';
import marketDataService from '@/services/marketData';
import type { RecentTradeDto } from '@/types/marketData';

export interface UseStockDetailReturn {
  data: ReturnType<ReturnType<typeof useMarketData>['getSymbolData']>;
  lastPrice: number;
  change: number;
  ratioChange: number;
  referencePrice: number;
  priceColor: string;
  isUp: boolean;
  recentTrades: RecentTradeDto[];
  orderBook: {
    bidVol: number;
    bidPrice: number;
    askPrice: number;
    askVol: number;
  }[];
  formatPrice: (val: number) => string;
  formatVolume: (vol: number) => string;
  formatValue: (val: number) => string;
  getSideLabel: (side: string) => { label: string; color: string };
}

export function useStockDetail(ticker: string, activeTab: number): UseStockDetailReturn {
  const { getSymbolData, subscribeToSymbols } = useMarketData();
  const [recentTrades, setRecentTrades] = useState<RecentTradeDto[]>([]);
  const tradeSubscribedRef = useRef(false);

  // Subscribe to symbol market data
  useEffect(() => {
    if (ticker) subscribeToSymbols([ticker]);
  }, [ticker, subscribeToSymbols]);

  // Subscribe to real-time trade updates when on trade history tab (index 1)
  useEffect(() => {
    if (activeTab !== 1) return;
    let cancelled = false;

    marketDataService.subscribeToTradeUpdates(ticker).catch((err) => {
      if (__DEV__) console.error('[useStockDetail] subscribeToTradeUpdates failed:', err);
    });
    tradeSubscribedRef.current = true;

    const unsubBatch = marketDataService.onRecentTradesReceived((trades) => {
      if (!cancelled) setRecentTrades(trades);
    });
    const unsubSingle = marketDataService.onTradeDataReceived((trade) => {
      if (!cancelled && trade.ticker?.toUpperCase() === ticker.toUpperCase()) {
        setRecentTrades((prev) => [trade, ...prev].slice(0, 50));
      }
    });

    return () => {
      cancelled = true;
      unsubBatch();
      unsubSingle();
      marketDataService.unsubscribeFromTradeUpdates(ticker).catch(() => {});
      tradeSubscribedRef.current = false;
      setRecentTrades([]);
    };
  }, [activeTab, ticker]);

  const data = getSymbolData(ticker);
  const lastPrice = data?.lastPrice ?? 0;
  const change = data?.change ?? 0;
  const ratioChange = data?.ratioChange ?? 0;
  const referencePrice = data?.referencePrice ?? 0;

  const getPriceColor = (price: number): string => {
    if (!referencePrice) return Primary[400];
    if (price > referencePrice) return Stock.increase;
    if (price < referencePrice) return Stock.decrease;
    return Stock.reference;
  };

  const priceColor = getPriceColor(lastPrice);
  const isUp = change >= 0;

  const formatPrice = (val: number): string =>
    val > 0 ? (val / 1000).toFixed(2) : '-';

  const formatVolume = (vol: number): string => {
    if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}Tr`;
    if (vol >= 1_000) return `${(vol / 1_000).toFixed(0)}N`;
    return vol > 0 ? vol.toString() : '-';
  };

  const formatValue = (val: number): string => {
    if (val <= 0) return '-';
    if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(2)} Tỷ`;
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(0)} Tr`;
    return val.toString();
  };

  const getSideLabel = (side: string): { label: string; color: string } => {
    if (!side) return { label: 'KN', color: Stock.reference };
    const s = side.toUpperCase();
    if (s.startsWith('B')) return { label: 'Mua', color: Stock.increase };
    if (s.startsWith('S') || s.startsWith('M')) return { label: 'Bán', color: Stock.decrease };
    return { label: 'KN', color: Stock.reference };
  };

  const orderBook = [
    { bidVol: data?.bidVol1 ?? 0, bidPrice: data?.bidPrice1 ?? 0, askPrice: data?.askPrice1 ?? 0, askVol: data?.askVol1 ?? 0 },
    { bidVol: data?.bidVol2 ?? 0, bidPrice: data?.bidPrice2 ?? 0, askPrice: data?.askPrice2 ?? 0, askVol: data?.askVol2 ?? 0 },
    { bidVol: data?.bidVol3 ?? 0, bidPrice: data?.bidPrice3 ?? 0, askPrice: data?.askPrice3 ?? 0, askVol: data?.askVol3 ?? 0 },
  ];

  return {
    data,
    lastPrice,
    change,
    ratioChange,
    referencePrice,
    priceColor,
    isUp,
    recentTrades,
    orderBook,
    formatPrice,
    formatVolume,
    formatValue,
    getSideLabel,
  };
}
