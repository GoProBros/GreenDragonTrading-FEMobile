/**
 * Market Data Context
 * Manages real-time market data state and SignalR connection
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { HubConnectionState } from '@microsoft/signalr';
import marketDataService from '../services/marketDataService';
import { MarketSymbolDto } from '../types/marketData';

interface MarketDataContextType {
  marketData: Map<string, MarketSymbolDto>;
  connectionState: HubConnectionState;
  isConnected: boolean;
  subscribeToSymbols: (symbols: string[]) => void;
  unsubscribeFromSymbols: (symbols: string[]) => void;
  getSymbolData: (ticker: string) => MarketSymbolDto | undefined;
}

const MarketDataContext = createContext<MarketDataContextType | undefined>(undefined);

export const MarketDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [marketData, setMarketData] = useState<Map<string, MarketSymbolDto>>(new Map());
  const [connectionState, setConnectionState] = useState<HubConnectionState>(
    HubConnectionState.Disconnected
  );

  // Initialize connection on mount
  useEffect(() => {
    console.log('Initializing market data connection...');
    
    const initConnection = async () => {
      try {
        await marketDataService.connect();
      } catch (error) {
        console.error('Failed to initialize market data connection:', error);
      }
    };

    initConnection();

    // Subscribe to connection state changes
    const unsubscribe = marketDataService.onConnectionStateChange((state) => {
      console.log('Connection state changed:', state);
      setConnectionState(state);
    });

    // Cleanup on unmount
    return () => {
      unsubscribe();
      marketDataService.disconnect();
    };
  }, []);

  // Update market data when received
  const handleMarketDataUpdate = useCallback((data: MarketSymbolDto) => {
    if (!data?.ticker) return; // Guard against malformed SignalR payloads
    setMarketData((prev) => {
      const newMap = new Map(prev);
      newMap.set(data.ticker.toUpperCase(), data);
      return newMap;
    });
  }, []);

  // Subscribe to symbols
  const subscribeToSymbols = useCallback(async (symbols: string[]) => {
    if (symbols.length === 0) return;

    try {
      await marketDataService.subscribeToSymbols(symbols, handleMarketDataUpdate);
      console.log('Subscribed to market data:', symbols);
    } catch (error) {
      console.error('Failed to subscribe to market data:', error);
    }
  }, [handleMarketDataUpdate]);

  // Unsubscribe from symbols
  const unsubscribeFromSymbols = useCallback(async (symbols: string[]) => {
    if (symbols.length === 0) return;

    try {
      await marketDataService.unsubscribeFromSymbols(symbols, handleMarketDataUpdate);
      
      // Remove from local state
      setMarketData((prev) => {
        const newMap = new Map(prev);
        symbols.forEach((symbol) => {
          newMap.delete(symbol.toUpperCase());
        });
        return newMap;
      });
      
      console.log('Unsubscribed from market data:', symbols);
    } catch (error) {
      console.error('Failed to unsubscribe from market data:', error);
    }
  }, [handleMarketDataUpdate]);

  // Get symbol data
  const getSymbolData = useCallback((ticker: string): MarketSymbolDto | undefined => {
    return marketData.get(ticker.toUpperCase());
  }, [marketData]);

  const value: MarketDataContextType = {
    marketData,
    connectionState,
    isConnected: connectionState === HubConnectionState.Connected,
    subscribeToSymbols,
    unsubscribeFromSymbols,
    getSymbolData,
  };

  return (
    <MarketDataContext.Provider value={value}>
      {children}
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
