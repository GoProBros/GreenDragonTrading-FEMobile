/**
 * Market Data Context
 * Manages real-time market data state and SignalR connection
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { HubConnectionState } from '@microsoft/signalr';
import marketDataService from '@/services/marketData';
import { MarketSymbolDto } from '@/types/marketData';

interface MarketDataContextType {
  marketData: Map<string, MarketSymbolDto>;
  connectionState: HubConnectionState;
  isConnected: boolean;
  subscribeToSymbols: (symbols: string[]) => void;
  unsubscribeFromSymbols: (symbols: string[]) => void;
  getSymbolData: (ticker: string) => MarketSymbolDto | undefined;
}

/** Stable context — only changes when connection state changes, NOT on every data update. */
interface MarketDataActionsType {
  isConnected: boolean;
  subscribeToSymbols: (symbols: string[]) => void;
  unsubscribeFromSymbols: (symbols: string[]) => void;
  getSymbolData: (ticker: string) => MarketSymbolDto | undefined;
}

const MarketDataContext = createContext<MarketDataContextType | undefined>(undefined);
const MarketDataActionsContext = createContext<MarketDataActionsType | undefined>(undefined);

export const MarketDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [marketData, setMarketData] = useState<Map<string, MarketSymbolDto>>(new Map());
  const [connectionState, setConnectionState] = useState<HubConnectionState>(
    HubConnectionState.Disconnected
  );
  const marketDataRef = useRef<Map<string, MarketSymbolDto>>(new Map());
  const pendingUpdatesRef = useRef<Map<string, MarketSymbolDto>>(new Map());
  const rafIdRef = useRef<number | null>(null);

  // Update market data when received — declared BEFORE the useEffect that depends on it
  const handleMarketDataUpdate = useCallback((data: MarketSymbolDto) => {
    if (!data?.ticker) return; // Guard against malformed SignalR payloads
    const ticker = data.ticker.toUpperCase();
    const existing = pendingUpdatesRef.current.get(ticker) ?? marketDataRef.current.get(ticker);
    pendingUpdatesRef.current.set(ticker, existing ? { ...existing, ...data } : data);

    if (rafIdRef.current === null) {
      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        if (pendingUpdatesRef.current.size === 0) return;

        const updates = pendingUpdatesRef.current;
        pendingUpdatesRef.current = new Map();

        const nextMap = new Map(marketDataRef.current);
        updates.forEach((value, key) => {
          nextMap.set(key, value);
        });

        marketDataRef.current = nextMap;
        setMarketData(nextMap);
      });
    }
  }, []);

  // Initialize connection on mount and subscribe to ALL market data globally
  useEffect(() => {
    if (__DEV__) console.log('Initializing market data connection...');

    const initConnection = async () => {
      try {
        await marketDataService.connect();
      } catch (error) {
        if (__DEV__) console.log('Failed to initialize market data connection:', error instanceof Error ? error.message : error);
      }
    };

    initConnection();

    // Subscribe to ALL market data updates — mirrors web SignalR context's onMarketDataReceived
    const unsubData = marketDataService.onAllMarketData(handleMarketDataUpdate);

    // Subscribe to connection state changes
    const unsubscribe = marketDataService.onConnectionStateChange((state) => {
      setConnectionState(state);
    });

    // Cleanup on unmount
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      pendingUpdatesRef.current = new Map();
      unsubData();
      unsubscribe();
      marketDataService.disconnect();
    };
  }, [handleMarketDataUpdate]);

  // Subscribe to symbols (server-side only — data flows via onAllMarketData)
  const subscribeToSymbols = useCallback(async (symbols: string[]) => {
    if (symbols.length === 0) return;

    try {
      await marketDataService.subscribeToSymbols(symbols);
      if (__DEV__) console.log('Subscribed to market data:', symbols);
    } catch (error) {
      if (__DEV__) console.error('Failed to subscribe to market data:', error);
    }
  }, []);

  // Unsubscribe from symbols — always reaches server, cleans up local Map
  const unsubscribeFromSymbols = useCallback(async (symbols: string[]) => {
    if (symbols.length === 0) return;

    try {
      await marketDataService.unsubscribeFromSymbols(symbols);
      
      const symbolsToRemove = symbols.map(symbol => symbol.toUpperCase());
      const nextMap = new Map(marketDataRef.current);
      symbolsToRemove.forEach((symbol) => {
        nextMap.delete(symbol);
        pendingUpdatesRef.current.delete(symbol);
      });
      marketDataRef.current = nextMap;
      setMarketData(nextMap);
      
      if (__DEV__) console.log('Unsubscribed from market data:', symbols);
    } catch (error) {
      if (__DEV__) console.error('Failed to unsubscribe from market data:', error);
    }
  }, []);

  // Get symbol data — read directly from service latestData (synchronously updated)
  // to avoid the 1-frame RAF lag of marketDataRef.current
  const getSymbolData = useCallback((ticker: string): MarketSymbolDto | undefined => {
    return marketDataService.getSymbolSnapshot(ticker);
  }, []);

  const value: MarketDataContextType = {
    marketData,
    connectionState,
    isConnected: connectionState === HubConnectionState.Connected,
    subscribeToSymbols,
    unsubscribeFromSymbols,
    getSymbolData,
  };

  const actionsValue = useMemo<MarketDataActionsType>(() => ({
    isConnected: connectionState === HubConnectionState.Connected,
    subscribeToSymbols,
    unsubscribeFromSymbols,
    getSymbolData,
  }), [connectionState, subscribeToSymbols, unsubscribeFromSymbols, getSymbolData]);

  return (
    <MarketDataContext.Provider value={value}>
      <MarketDataActionsContext.Provider value={actionsValue}>
        {children}
      </MarketDataActionsContext.Provider>
    </MarketDataContext.Provider>
  );
};

export const useMarketData = (): MarketDataContextType => {
  const context = useContext(MarketDataContext);
  if (context === undefined) {
    throw new Error('useMarketData must be used within a MarketDataProvider');
  }
  return context;
};

/** Stable hook — does NOT re-render on every price update. Use for screens managing subscriptions. */
export const useMarketDataActions = (): MarketDataActionsType => {
  const context = useContext(MarketDataActionsContext);
  if (context === undefined) {
    throw new Error('useMarketDataActions must be used within a MarketDataProvider');
  }
  return context;
};
