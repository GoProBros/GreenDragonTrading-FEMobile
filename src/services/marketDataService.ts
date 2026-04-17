/**
 * SignalR Market Data Service
 * Manages real-time market data connection and subscriptions
 */

import * as SignalR from '@microsoft/signalr';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MarketSymbolDto, RecentTradeDto, LiveIndexData } from '@/types/marketData';
import { OhlcvCandle, parseOhlcvCandle } from './ohlcvService';
import { EXPO_PUBLIC_API_URL } from '@env';

const SIGNALR_HUB_URL = `${EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro'}/hubs/marketdata`;

type MarketDataCallback = (data: MarketSymbolDto) => void;
export type OhlcvCandleCallback = (candle: OhlcvCandle) => void;
type ConnectionStateCallback = (state: SignalR.HubConnectionState) => void;
export type TradeDataCallback = (trade: RecentTradeDto) => void;
export type RecentTradesCallback = (trades: RecentTradeDto[]) => void;
export type IndexDataCallback = (data: LiveIndexData) => void;


/** Subscription key: "TICKER:TIMEFRAME" */
type OhlcvKey = string;

class MarketDataService {
  private connection: SignalR.HubConnection | null = null;
  private connectPromise: Promise<void> | null = null;
  private subscribers: Map<string, Set<MarketDataCallback>> = new Map();
  private globalDataCallbacks: Set<MarketDataCallback> = new Set();
  private serverSubscribedSymbols: Set<string> = new Set();
  private ohlcvSubscribers: Map<OhlcvKey, Set<OhlcvCandleCallback>> = new Map();
  private tradeDataCallbacks: Set<TradeDataCallback> = new Set();
  private recentTradesCallbacks: Set<RecentTradesCallback> = new Set();
  private indexDataCallbacks: Set<IndexDataCallback> = new Set();
  private subscribedIndexCodes: Set<string> = new Set();
  private stateCallbacks: Set<ConnectionStateCallback> = new Set();
  private latestData: Map<string, MarketSymbolDto> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private isManuallyDisconnected = false;

  private isConnectionClosedInvocationError(error: unknown): boolean {
    const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    return (
      message.includes('invocation canceled due to the underlying connection being closed') ||
      message.includes('cannot send data if the connection is not in the') ||
      message.includes('connection disconnected with error')
    );
  }

  private async waitForConnectedState(timeoutMs: number = 12000): Promise<boolean> {
    const start = Date.now();

    while (this.connection) {
      if (this.connection.state === SignalR.HubConnectionState.Connected) {
        return true;
      }

      if (this.connection.state === SignalR.HubConnectionState.Disconnected) {
        return false;
      }

      if (Date.now() - start >= timeoutMs) {
        return false;
      }

      await new Promise((resolve) => setTimeout(resolve, 120));
    }

    return false;
  }

  private async ensureConnected(): Promise<boolean> {
    try {
      await this.connect();
      return this.connection?.state === SignalR.HubConnectionState.Connected;
    } catch (error) {
      console.error('SignalR ensureConnected failed:', error);
      return false;
    }
  }

  /**
   * Initialize SignalR connection
   */
  async connect(): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) {
      console.log('SignalR already connected');
      return;
    }

    if (this.connectPromise) {
      await this.connectPromise;
      return;
    }

    this.connectPromise = this.connectInternal();

    try {
      await this.connectPromise;
    } finally {
      this.connectPromise = null;
    }
  }

  private async connectInternal(): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) {
      return;
    }

    if (
      this.connection &&
      (this.connection.state === SignalR.HubConnectionState.Connecting ||
        this.connection.state === SignalR.HubConnectionState.Reconnecting)
    ) {
      const connected = await this.waitForConnectedState();
      if (connected) {
        return;
      }
    }

    this.isManuallyDisconnected = false;

    try {
      if (!this.connection) {
        this.connection = new SignalR.HubConnectionBuilder()
          .withUrl(SIGNALR_HUB_URL, {
            skipNegotiation: true,
            transport: SignalR.HttpTransportType.WebSockets,
            accessTokenFactory: async () => {
              try {
                return (await AsyncStorage.getItem('accessToken')) ?? '';
              } catch {
                return '';
              }
            },
          })
          .withAutomaticReconnect({
            nextRetryDelayInMilliseconds: (retryContext) => {
              // Exponential backoff: 0s, 2s, 10s, 30s, then 60s
              if (retryContext.previousRetryCount === 0) return 0;
              if (retryContext.previousRetryCount === 1) return 2000;
              if (retryContext.previousRetryCount === 2) return 10000;
              if (retryContext.previousRetryCount === 3) return 30000;
              return 60000;
            },
          })
          .configureLogging(SignalR.LogLevel.Information)
          .build();

        // Handle incoming market data
        this.connection.on('ReceiveMarketData', (data: any) => {
          this.handleMarketDataUpdate(data);
        });

        // Handle batch market data
        this.connection.on('ReceiveBatchMarketData', (dataArray: any) => {
          if (!Array.isArray(dataArray)) return;
          dataArray.forEach((data: any) => this.handleMarketDataUpdate(data));
        });

        // Handle single matched trade (realtime, from TRADE:{ticker} group)
        this.connection.on('ReceiveTradeData', (rawData: Record<string, unknown>) => {
          if (!rawData || typeof rawData !== 'object') return;
          const toCamel = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
          const trade: RecentTradeDto = {} as RecentTradeDto;
          const tradeRecord = trade as unknown as Record<string, unknown>;
          Object.keys(rawData).forEach(k => { tradeRecord[toCamel(k)] = rawData[k]; });
          this.tradeDataCallbacks.forEach(cb => { try { cb(trade); } catch {} });
        });

        // Handle initial batch of recent trades (sent right after SubscribeToTradeUpdates)
        this.connection.on('ReceiveRecentTrades', (rawData: Record<string, unknown>[]) => {
          if (!Array.isArray(rawData)) return;
          const toCamel = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
          const trades: RecentTradeDto[] = rawData.map(item => {
            const t: Record<string, unknown> = {};
            Object.keys(item).forEach(k => { t[toCamel(k)] = item[k]; });
            return t as unknown as RecentTradeDto;
          });
          this.recentTradesCallbacks.forEach(cb => { try { cb(trades); } catch {} });
        });

        // Handle live index updates
        this.connection.on('ReceiveIndexData', (rawData: Record<string, unknown>) => {
          if (!rawData || typeof rawData !== 'object') return;
          const toCamel = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
          const index: LiveIndexData = {} as LiveIndexData;
          const indexRecord = index as unknown as Record<string, unknown>;
          Object.keys(rawData).forEach(k => { indexRecord[toCamel(k)] = rawData[k]; });
          this.indexDataCallbacks.forEach(cb => { try { cb(index); } catch {} });
        });

        // Handle real-time OHLCV candle updates
        this.connection.on('ReceiveOhlcvUpdate', (rawData: Record<string, unknown>) => {
          try {
            const candle = parseOhlcvCandle(rawData);
            if (!candle?.ticker || !candle?.timeframe) return;
            const key = `${candle.ticker.toUpperCase()}:${candle.timeframe.toUpperCase()}`;
            this.ohlcvSubscribers.get(key)?.forEach(cb => {
              try { cb(candle); } catch (e) { console.error('[OHLCV] callback error', e); }
            });
          } catch (error) {
            console.error('[OHLCV] ReceiveOhlcvUpdate parse error:', error, rawData);
          }
        });

        // Handle current candle push from server (alias for ReceiveOhlcvUpdate)
        this.connection.on('ReceiveCurrentCandle', (rawData: Record<string, unknown>) => {
          try {
            const candle = parseOhlcvCandle(rawData);
            if (!candle?.ticker || !candle?.timeframe) return;
            const key = `${candle.ticker.toUpperCase()}:${candle.timeframe.toUpperCase()}`;
            this.ohlcvSubscribers.get(key)?.forEach(cb => {
              try { cb(candle); } catch (e) { console.error('[OHLCV] callback error', e); }
            });
          } catch (error) {
            console.error('[OHLCV] ReceiveCurrentCandle parse error:', error, rawData);
          }
        });

        // Connection state handlers
        this.connection.onreconnecting(() => {
          console.log('SignalR reconnecting...');
          this.notifyStateChange(SignalR.HubConnectionState.Reconnecting);
          this.reconnectAttempts++;
        });

        this.connection.onreconnected(() => {
          console.log('SignalR reconnected');
          this.notifyStateChange(SignalR.HubConnectionState.Connected);
          this.reconnectAttempts = 0;
          this.resubscribeAll();
        });

        this.connection.onclose((error) => {
          console.log('SignalR connection closed:', error?.message);
          this.notifyStateChange(SignalR.HubConnectionState.Disconnected);
          
          // Try to reconnect if not manually disconnected
          if (!this.isManuallyDisconnected && this.reconnectAttempts < this.maxReconnectAttempts) {
            setTimeout(() => this.connect(), 5000);
          }
        });
      }

      // Start connection
      if (this.connection.state === SignalR.HubConnectionState.Disconnected) {
        await this.connection.start();
      } else if (this.connection.state !== SignalR.HubConnectionState.Connected) {
        const connected = await this.waitForConnectedState();
        if (!connected) {
          throw new Error('SignalR connection is not ready');
        }
      }

      console.log('SignalR connected successfully');
      this.notifyStateChange(SignalR.HubConnectionState.Connected);
      this.reconnectAttempts = 0;
      
    } catch (error) {
      console.log('SignalR connection failed:', error instanceof Error ? error.message : error);
      this.notifyStateChange(SignalR.HubConnectionState.Disconnected);
      
      // Retry connection
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        setTimeout(() => this.connect(), 5000);
      }
      throw error;
    }
  }

  /**
   * Disconnect from SignalR hub
   */
  async disconnect(): Promise<void> {
    this.isManuallyDisconnected = true;
    if (this.connection) {
      await this.connection.stop();
      this.connection = null;
      console.log('SignalR disconnected');
    }
    this.subscribers.clear();
  }

  /**
   * Subscribe to market data for specific symbols (server-side subscription only).
   * Data is delivered via onTickerData or onAllMarketData callbacks separately.
   */
  async subscribeToSymbols(symbols: string[]): Promise<void> {
    const connected = await this.ensureConnected();
    if (!connected) {
      console.warn('SignalR is not connected. Skip subscribeToSymbols for now.');
      return;
    }

    const upperSymbols = symbols.map(s => s.toUpperCase());
    upperSymbols.forEach(s => this.serverSubscribedSymbols.add(s));

    try {
      await this.connection!.invoke('SubscribeToSymbols', upperSymbols);
      console.log('Subscribed to symbols:', symbols);
    } catch (error) {
      console.error('Failed to subscribe to symbols:', error);
    }
  }

  /**
   * Unsubscribe from market data for specific symbols.
   * Always sends UnsubscribeFromSymbols to the server regardless of onTickerData registrations.
   */
  async unsubscribeFromSymbols(symbols: string[]): Promise<void> {
    const upperSymbols = symbols.map(s => s.toUpperCase());
    upperSymbols.forEach(s => this.serverSubscribedSymbols.delete(s));

    if (!this.connection || this.connection.state !== SignalR.HubConnectionState.Connected) {
      return;
    }

    try {
      await this.connection.invoke('UnsubscribeFromSymbols', upperSymbols);
      console.log('Unsubscribed from symbols:', symbols);
    } catch (error) {
      if (this.isConnectionClosedInvocationError(error)) {
        console.warn('Skip unsubscribe from symbols because connection was closed.');
        return;
      }
      console.error('Failed to unsubscribe from symbols:', error);
    }
  }

  /**
   * Subscribe to connection state changes
   */
  onConnectionStateChange(callback: ConnectionStateCallback): () => void {
    this.stateCallbacks.add(callback);
    
    // Return unsubscribe function
    return () => {
      this.stateCallbacks.delete(callback);
    };
  }

  /**
   * Get current connection state
   */
  getConnectionState(): SignalR.HubConnectionState {
    return this.connection?.state ?? SignalR.HubConnectionState.Disconnected;
  }

  /**
   * Normalize incoming SignalR payload to camelCase MarketSymbolDto.
   *
   * The server sends two different shapes:
   *  - Initial data (from Redis DTO via SignalR serialiser): camelCase { ticker, lastPrice, … }
   *  - Live broadcast (from Dictionary<string,object> partial patch): PascalCase { Ticker, LastPrice, … }
   *
   * Additionally, live updates are PARTIAL (only changed fields).  We merge with whatever is already
   * cached in latestData so callers always receive a complete, up-to-date snapshot.
   */
  private handleMarketDataUpdate(rawData: any): void {
    if (!rawData || typeof rawData !== 'object') return;

    // --- 1. Normalize key casing (first char to lowercase) ---
    const normalised: Record<string, any> = {};
    for (const key of Object.keys(rawData)) {
      normalised[key.charAt(0).toLowerCase() + key.slice(1)] = rawData[key];
    }

    const ticker = (normalised.ticker as string | undefined);
    if (!ticker) return;
    const upper = ticker.toUpperCase();
    normalised.ticker = upper;

    // --- 2. Merge with existing cached data (live updates are partial) ---
    const existing = this.latestData.get(upper);
    const merged: MarketSymbolDto = existing ? { ...existing, ...normalised } : normalised as MarketSymbolDto;
    this.latestData.set(upper, merged);

    // --- 3. Dispatch to per-ticker subscribers (WatchlistTickerRow / MarketTickerRow) ---
    const callbacks = this.subscribers.get(upper);
    if (callbacks) {
      callbacks.forEach((callback) => {
        try {
          callback(merged);
        } catch (error) {
          console.error('Error in market data callback:', error);
        }
      });
    }

    // --- 4. Dispatch to global subscribers (MarketDataContext RAF batch) ---
    this.globalDataCallbacks.forEach((callback) => {
      if (typeof callback !== 'function') return; // guard against undefined (TDZ/hoisting edge case)
      try {
        callback(merged);
      } catch (error) {
        console.error('Error in global market data callback:', error);
      }
    });
  }

  /** Get the most recent snapshot for a ticker (no subscription). */
  getSymbolSnapshot(ticker: string): MarketSymbolDto | undefined {
    return this.latestData.get(ticker.toUpperCase());
  }

  /**
   * Register a global callback that fires for EVERY ticker's data update.
   * Used by MarketDataContext to maintain the marketData Map with RAF batching.
   * Returns an unsubscribe function.
   */
  onAllMarketData(callback: MarketDataCallback): () => void {
    this.globalDataCallbacks.add(callback);
    return () => {
      this.globalDataCallbacks.delete(callback);
    };
  }

  /**
   * Register a per-ticker callback that fires when that ticker's data updates.
   * Does NOT send a SignalR SubscribeToSymbols — piggybacks on existing subscription.
   * Returns an unsub function.
   */
  onTickerData(ticker: string, callback: MarketDataCallback): () => void {
    const upper = ticker.toUpperCase();
    if (!this.subscribers.has(upper)) {
      this.subscribers.set(upper, new Set());
    }
    this.subscribers.get(upper)!.add(callback);
    return () => {
      this.subscribers.get(upper)?.delete(callback);
      // Don't delete the key — avoid accidentally triggering server unsubscribe
    };
  }

  /**
   * Notify all state change callbacks
   */
  private notifyStateChange(state: SignalR.HubConnectionState): void {
    this.stateCallbacks.forEach((callback) => {
      try {
        callback(state);
      } catch (error) {
        console.error('Error in state change callback:', error);
      }
    });
  }

  /**
   * Resubscribe to all symbols after reconnection
   */
  private async resubscribeAll(): Promise<void> {
    if (this.serverSubscribedSymbols.size === 0 && this.subscribedIndexCodes.size === 0 && this.ohlcvSubscribers.size === 0) return;

    const allSymbols = Array.from(this.serverSubscribedSymbols);
    if (allSymbols.length > 0) {
      try {
        await this.connection!.invoke('SubscribeToSymbols', allSymbols);
        console.log('Resubscribed to', allSymbols.length, 'symbols');
      } catch (error) {
        console.error('Failed to resubscribe:', error);
      }
    }

    // Re-subscribe to indices
    if (this.subscribedIndexCodes.size > 0) {
      try {
        await this.connection!.invoke('SubscribeToIndices', Array.from(this.subscribedIndexCodes));
      } catch (e) {
        console.error('[Index] Failed to re-subscribe:', e);
      }
    }

    // Re-subscribe to OHLCV
    for (const key of this.ohlcvSubscribers.keys()) {
      const [ticker, timeframe] = key.split(':');
      try {
        await this.connection!.invoke('SubscribeToOhlcv', ticker, timeframe);
      } catch (e) {
        console.error(`[OHLCV] Failed to re-subscribe ${key}:`, e);
      }
    }
  }

  /**
   * Subscribe to real-time OHLCV candle updates for a specific ticker + timeframe.
   */
  async subscribeToOhlcv(
    ticker: string,
    timeframe: string,
    callback: OhlcvCandleCallback,
  ): Promise<void> {
    const connected = await this.ensureConnected();
    if (!connected) {
      console.warn(`[OHLCV] SignalR is not connected. Skip subscribe for ${ticker}:${timeframe}.`);
      return;
    }
    const key: OhlcvKey = `${ticker.toUpperCase()}:${timeframe.toUpperCase()}`;
    if (!this.ohlcvSubscribers.has(key)) {
      this.ohlcvSubscribers.set(key, new Set());
    }
    this.ohlcvSubscribers.get(key)!.add(callback);
    try {
      await this.connection!.invoke('SubscribeToOhlcv', ticker.toUpperCase(), timeframe.toUpperCase());
      console.log('[OHLCV] Subscribed:', key);
    } catch (e) {
      console.error('[OHLCV] Subscribe error:', e);
    }
  }

  /**
   * Unsubscribe from real-time OHLCV candle updates.
   */
  async unsubscribeFromOhlcv(
    ticker: string,
    timeframe: string,
    callback: OhlcvCandleCallback,
  ): Promise<void> {
    const key: OhlcvKey = `${ticker.toUpperCase()}:${timeframe.toUpperCase()}`;
    const set = this.ohlcvSubscribers.get(key);
    if (set) {
      set.delete(callback);
      if (set.size === 0) {
        this.ohlcvSubscribers.delete(key);
        if (this.connection?.state === SignalR.HubConnectionState.Connected) {
          try {
            await this.connection.invoke('UnsubscribeFromOhlcv', ticker.toUpperCase(), timeframe.toUpperCase());
          } catch (e) {
            console.error('[OHLCV] Unsubscribe error:', e);
          }
        }
      }
    }
  }

  /**
   * Subscribe to real-time matched orders for a specific ticker.
   * Server pushes ReceiveRecentTrades (initial 20) then ReceiveTradeData per order.
   */
  async subscribeToTradeUpdates(ticker: string): Promise<void> {
    const connected = await this.ensureConnected();
    if (!connected) {
      console.warn(`[Trade] SignalR is not connected. Skip subscribe for ${ticker}.`);
      return;
    }
    try {
      await this.connection!.invoke('SubscribeToTradeUpdates', ticker.toUpperCase());
    } catch (e) {
      console.error('[Trade] Subscribe error:', e);
    }
  }

  /**
   * Unsubscribe from real-time matched orders for a specific ticker.
   */
  async unsubscribeFromTradeUpdates(ticker: string): Promise<void> {
    if (!this.connection || this.connection.state !== SignalR.HubConnectionState.Connected) return;
    try {
      await this.connection.invoke('UnsubscribeFromTradeUpdates', ticker.toUpperCase());
    } catch (e) {
      if (this.isConnectionClosedInvocationError(e)) {
        console.warn(`[Trade] Skip unsubscribe for ${ticker} because connection was closed.`);
        return;
      }
      console.error('[Trade] Unsubscribe error:', e);
    }
  }

  /**
   * Subscribe to live index updates for the given index codes.
   */
  async subscribeToIndices(codes: string[]): Promise<void> {
    const connected = await this.ensureConnected();
    if (!connected) {
      console.warn('[Index] SignalR is not connected. Skip subscribeToIndices for now.');
      return;
    }
    codes.forEach(c => this.subscribedIndexCodes.add(c.toUpperCase()));
    try {
      await this.connection!.invoke('SubscribeToIndices', codes.map(c => c.toUpperCase()));
    } catch (e) {
      console.error('[Index] Subscribe error:', e);
    }
  }

  /**
   * Unsubscribe from live index updates for the given index codes.
   */
  async unsubscribeFromIndices(codes: string[]): Promise<void> {
    codes.forEach(c => this.subscribedIndexCodes.delete(c.toUpperCase()));
    if (!this.connection || this.connection.state !== SignalR.HubConnectionState.Connected) return;
    try {
      await this.connection.invoke('UnsubscribeFromIndices', codes.map(c => c.toUpperCase()));
    } catch (e) {
      if (this.isConnectionClosedInvocationError(e)) {
        console.warn('[Index] Skip unsubscribe because connection was closed.');
        return;
      }
      console.error('[Index] Unsubscribe error:', e);
    }
  }

  /**
   * Register a callback for live index data updates (ReceiveIndexData).
   * Returns an unsubscribe function.
   */
  onIndexDataReceived(callback: IndexDataCallback): () => void {
    this.indexDataCallbacks.add(callback);
    return () => this.indexDataCallbacks.delete(callback);
  }

  /**
   * Register a callback for each incoming matched order (ReceiveTradeData).
   * Returns an unsubscribe function.
   */
  onTradeDataReceived(callback: TradeDataCallback): () => void {
    this.tradeDataCallbacks.add(callback);
    return () => this.tradeDataCallbacks.delete(callback);
  }

  /**
   * Register a callback for the initial batch of recent trades (ReceiveRecentTrades).
   * Returns an unsubscribe function.
   */
  onRecentTradesReceived(callback: RecentTradesCallback): () => void {
    this.recentTradesCallbacks.add(callback);
    return () => this.recentTradesCallbacks.delete(callback);
  }
}

export default new MarketDataService();
