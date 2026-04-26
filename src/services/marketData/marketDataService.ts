/**
 * marketDataService — singleton orchestrator for SignalR market data.
 *
 * Delegates callback management to sub-managers:
 *   - MarketDataSubscriptions (market prices + cache)
 *   - OhlcvSubscriptions      (candlestick updates)
 *   - TradeSubscriptions       (matched trades + indices)
 *
 * Connection lifecycle lives here.
 */

import * as SignalR from '@microsoft/signalr';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EXPO_PUBLIC_API_URL } from '@env';
import { RECONNECT_DELAY_MS, SIGNALR_CONNECT_DELAY_MS } from '@/constants';
import type { MarketSymbolDto } from '@/types/marketData';
import { parseOhlcvCandle } from './ohlcvService';
import { buildHubConnection, isConnectionClosedError } from './marketDataConnection';
import { MarketDataSubscriptions } from './marketDataSubscriptions';
import { OhlcvSubscriptions } from './ohlcvSubscriptions';
import type { OhlcvCandleCallback } from './ohlcvSubscriptions';
import { TradeSubscriptions } from './tradeSubscriptions';
import type { TradeDataCallback, RecentTradesCallback, IndexDataCallback } from './tradeSubscriptions';

export type { OhlcvCandleCallback, TradeDataCallback, RecentTradesCallback, IndexDataCallback };

type MarketDataCallback = (data: MarketSymbolDto) => void;
type ConnectionStateCallback = (state: SignalR.HubConnectionState) => void;

const SIGNALR_HUB_URL = `${EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro'}/hubs/marketdata`;

class MarketDataService {
  private connection: SignalR.HubConnection | null = null;
  private connectPromise: Promise<void> | null = null;
  private readonly serverSubscribedSymbols = new Set<string>();
  private readonly stateCallbacks = new Set<ConnectionStateCallback>();
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 5;
  private isManuallyDisconnected = false;

  private readonly marketSubs = new MarketDataSubscriptions();
  private readonly ohlcvSubs = new OhlcvSubscriptions();
  private readonly tradeSubs = new TradeSubscriptions();

  // ─── Connection helpers ───────────────────────────────────────────────────

  private async waitForConnectedState(timeoutMs = 12000): Promise<boolean> {
    const start = Date.now();
    while (this.connection) {
      if (this.connection.state === SignalR.HubConnectionState.Connected) return true;
      if (this.connection.state === SignalR.HubConnectionState.Disconnected) return false;
      if (Date.now() - start >= timeoutMs) return false;
      await new Promise(r => setTimeout(r, SIGNALR_CONNECT_DELAY_MS));
    }
    return false;
  }

  private async ensureConnected(): Promise<boolean> {
    try {
      await this.connect();
      return this.connection?.state === SignalR.HubConnectionState.Connected;
    } catch {
      return false;
    }
  }

  private notifyStateChange(state: SignalR.HubConnectionState): void {
    this.stateCallbacks.forEach(cb => { try { cb(state); } catch {} });
  }

  // ─── Public: connection ───────────────────────────────────────────────────

  async connect(): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) return;
    if (this.connectPromise) { await this.connectPromise; return; }
    this.connectPromise = this.connectInternal();
    try { await this.connectPromise; } finally { this.connectPromise = null; }
  }

  private async connectInternal(): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) return;

    if (
      this.connection &&
      (this.connection.state === SignalR.HubConnectionState.Connecting ||
        this.connection.state === SignalR.HubConnectionState.Reconnecting)
    ) {
      if (await this.waitForConnectedState()) return;
    }

    this.isManuallyDisconnected = false;

    try {
      if (!this.connection) {
        this.connection = buildHubConnection(SIGNALR_HUB_URL, async () => {
          try { return (await AsyncStorage.getItem('accessToken')) ?? ''; } catch { return ''; }
        });
        this.registerEventHandlers();
      }

      if (this.connection.state === SignalR.HubConnectionState.Disconnected) {
        await this.connection.start();
      } else if (this.connection.state !== SignalR.HubConnectionState.Connected) {
        if (!await this.waitForConnectedState()) throw new Error('SignalR connection is not ready');
      }

      if (__DEV__) console.log('SignalR connected successfully');
      this.notifyStateChange(SignalR.HubConnectionState.Connected);
      this.reconnectAttempts = 0;
    } catch (error) {
      if (__DEV__) console.log('SignalR connection failed:', error instanceof Error ? error.message : error);
      this.notifyStateChange(SignalR.HubConnectionState.Disconnected);
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        setTimeout(() => this.connect(), RECONNECT_DELAY_MS);
      }
      throw error;
    }
  }

  private registerEventHandlers(): void {
    if (!this.connection) return;

    this.connection.on('ReceiveMarketData', (data: unknown) => {
      this.marketSubs.handleUpdate(data);
    });

    this.connection.on('ReceiveBatchMarketData', (dataArray: unknown) => {
      if (!Array.isArray(dataArray)) return;
      dataArray.forEach(d => this.marketSubs.handleUpdate(d));
    });

    this.connection.on('ReceiveTradeData', (rawData: Record<string, unknown>) => {
      if (!rawData || typeof rawData !== 'object') return;
      this.tradeSubs.dispatchTrade(rawData);
    });

    this.connection.on('ReceiveRecentTrades', (rawData: Record<string, unknown>[]) => {
      if (!Array.isArray(rawData)) return;
      this.tradeSubs.dispatchRecentTrades(rawData);
    });

    this.connection.on('ReceiveIndexData', (rawData: Record<string, unknown>) => {
      if (!rawData || typeof rawData !== 'object') return;
      this.tradeSubs.dispatchIndexData(rawData);
    });

    this.connection.on('ReceiveOhlcvUpdate', (rawData: Record<string, unknown>) => {
      try {
        const candle = parseOhlcvCandle(rawData);
        if (candle) this.ohlcvSubs.dispatch(candle);
      } catch (e) {
        if (__DEV__) console.error('[OHLCV] ReceiveOhlcvUpdate error:', e, rawData);
      }
    });

    this.connection.on('ReceiveCurrentCandle', (rawData: Record<string, unknown>) => {
      try {
        const candle = parseOhlcvCandle(rawData);
        if (candle) this.ohlcvSubs.dispatch(candle);
      } catch (e) {
        if (__DEV__) console.error('[OHLCV] ReceiveCurrentCandle error:', e, rawData);
      }
    });

    this.connection.onreconnecting(() => {
      if (__DEV__) console.log('SignalR reconnecting...');
      this.notifyStateChange(SignalR.HubConnectionState.Reconnecting);
      this.reconnectAttempts++;
    });

    this.connection.onreconnected(() => {
      if (__DEV__) console.log('SignalR reconnected');
      this.notifyStateChange(SignalR.HubConnectionState.Connected);
      this.reconnectAttempts = 0;
      this.resubscribeAll();
    });

    this.connection.onclose(error => {
      if (__DEV__) console.log('SignalR connection closed:', error?.message);
      this.notifyStateChange(SignalR.HubConnectionState.Disconnected);
      if (!this.isManuallyDisconnected && this.reconnectAttempts < this.maxReconnectAttempts) {
        setTimeout(() => this.connect(), RECONNECT_DELAY_MS);
      }
    });
  }

  async disconnect(): Promise<void> {
    this.isManuallyDisconnected = true;
    if (this.connection) {
      try { await this.connection.stop(); } catch {}
      this.connection = null;
    }
  }

  onConnectionStateChange(callback: ConnectionStateCallback): () => void {
    this.stateCallbacks.add(callback);
    return () => { this.stateCallbacks.delete(callback); };
  }

  getConnectionState(): SignalR.HubConnectionState {
    return this.connection?.state ?? SignalR.HubConnectionState.Disconnected;
  }

  // ─── Resubscribe after reconnect ─────────────────────────────────────────

  private async resubscribeAll(): Promise<void> {
    if (!this.connection) return;

    const symbols = Array.from(this.serverSubscribedSymbols);
    if (symbols.length > 0) {
      try {
        await this.connection.invoke('SubscribeToSymbols', symbols);
        if (__DEV__) console.log('Resubscribed to', symbols.length, 'symbols');
      } catch (e) {
        if (__DEV__) console.error('Failed to resubscribe:', e);
      }
    }

    const indexCodes = Array.from(this.tradeSubs.subscribedIndexCodes);
    if (indexCodes.length > 0) {
      try { await this.connection.invoke('SubscribeToIndices', indexCodes); } catch (e) {
        if (__DEV__) console.error('[Index] Failed to re-subscribe:', e);
      }
    }

    for (const key of this.ohlcvSubs.getSubscribedKeys()) {
      const [ticker, timeframe] = key.split(':');
      try { await this.connection.invoke('SubscribeToOhlcv', ticker, timeframe); } catch (e) {
        if (__DEV__) console.error(`[OHLCV] Failed to re-subscribe ${key}:`, e);
      }
    }
  }

  // ─── Market data ──────────────────────────────────────────────────────────

  async subscribeToSymbols(symbols: string[]): Promise<void> {
    const connected = await this.ensureConnected();
    if (!connected) {
      if (__DEV__) console.warn('SignalR not connected. Skip subscribeToSymbols.');
      return;
    }
    const upper = symbols.map(s => s.toUpperCase());
    upper.forEach(s => this.serverSubscribedSymbols.add(s));
    try {
      await this.connection!.invoke('SubscribeToSymbols', upper);
    } catch (e) {
      if (__DEV__) console.error('Failed to subscribe to symbols:', e);
    }
  }

  async unsubscribeFromSymbols(symbols: string[]): Promise<void> {
    const upper = symbols.map(s => s.toUpperCase());
    upper.forEach(s => this.serverSubscribedSymbols.delete(s));
    if (!this.connection || this.connection.state !== SignalR.HubConnectionState.Connected) return;
    try {
      await this.connection.invoke('UnsubscribeFromSymbols', upper);
    } catch (e) {
      if (isConnectionClosedError(e)) return;
      if (__DEV__) console.error('Failed to unsubscribe from symbols:', e);
    }
  }

  /** Invoke GetCurrentPrices hub method to immediately receive the latest snapshot for given tickers. */
  async getCurrentPrices(tickers: string[]): Promise<void> {
    if (!this.connection || this.connection.state !== SignalR.HubConnectionState.Connected) return;
    const upper = tickers.map(s => s.toUpperCase());
    try {
      await this.connection.invoke('GetCurrentPrices', upper);
    } catch (e) {
      if (__DEV__) console.error('Failed to get current prices:', e);
    }
  }

  onAllMarketData(callback: MarketDataCallback): () => void {
    return this.marketSubs.onAllMarketData(callback);
  }

  onTickerData(ticker: string, callback: MarketDataCallback): () => void {
    return this.marketSubs.onTickerData(ticker, callback);
  }

  getSymbolSnapshot(ticker: string): MarketSymbolDto | undefined {
    return this.marketSubs.getSnapshot(ticker);
  }

  // ─── OHLCV ───────────────────────────────────────────────────────────────

  async subscribeToOhlcv(ticker: string, timeframe: string, callback: OhlcvCandleCallback): Promise<void> {
    const connected = await this.ensureConnected();
    if (!connected) {
      if (__DEV__) console.warn(`[OHLCV] Not connected. Skip subscribe for ${ticker}:${timeframe}.`);
      return;
    }
    this.ohlcvSubs.add(ticker, timeframe, callback);
    try {
      await this.connection!.invoke('SubscribeToOhlcv', ticker.toUpperCase(), timeframe.toUpperCase());
      if (__DEV__) console.log('[OHLCV] Subscribed:', ticker, timeframe);
    } catch (e) {
      if (__DEV__) console.error('[OHLCV] Subscribe error:', e);
    }
  }

  async unsubscribeFromOhlcv(ticker: string, timeframe: string, callback: OhlcvCandleCallback): Promise<void> {
    const shouldUnsubscribeServer = this.ohlcvSubs.remove(ticker, timeframe, callback);
    if (shouldUnsubscribeServer && this.connection?.state === SignalR.HubConnectionState.Connected) {
      try {
        await this.connection.invoke('UnsubscribeFromOhlcv', ticker.toUpperCase(), timeframe.toUpperCase());
      } catch (e) {
        if (__DEV__) console.error('[OHLCV] Unsubscribe error:', e);
      }
    }
  }

  // ─── Trades ───────────────────────────────────────────────────────────────

  async subscribeToTradeUpdates(ticker: string): Promise<void> {
    const connected = await this.ensureConnected();
    if (!connected) {
      if (__DEV__) console.warn(`[Trade] Not connected. Skip subscribe for ${ticker}.`);
      return;
    }
    try {
      await this.connection!.invoke('SubscribeToTradeUpdates', ticker.toUpperCase());
    } catch (e) {
      if (__DEV__) console.error('[Trade] Subscribe error:', e);
    }
  }

  async unsubscribeFromTradeUpdates(ticker: string): Promise<void> {
    if (!this.connection || this.connection.state !== SignalR.HubConnectionState.Connected) return;
    try {
      await this.connection.invoke('UnsubscribeFromTradeUpdates', ticker.toUpperCase());
    } catch (e) {
      if (isConnectionClosedError(e)) return;
      if (__DEV__) console.error('[Trade] Unsubscribe error:', e);
    }
  }

  onTradeDataReceived(callback: TradeDataCallback): () => void {
    return this.tradeSubs.onTradeData(callback);
  }

  onRecentTradesReceived(callback: RecentTradesCallback): () => void {
    return this.tradeSubs.onRecentTrades(callback);
  }

  // ─── Indices ──────────────────────────────────────────────────────────────

  async subscribeToIndices(codes: string[]): Promise<void> {
    const connected = await this.ensureConnected();
    if (!connected) {
      if (__DEV__) console.warn('[Index] Not connected. Skip subscribeToIndices.');
      return;
    }
    const upper = codes.map(c => c.toUpperCase());
    upper.forEach(c => this.tradeSubs.subscribedIndexCodes.add(c));
    try {
      await this.connection!.invoke('SubscribeToIndices', upper);
    } catch (e) {
      if (__DEV__) console.error('[Index] Subscribe error:', e);
    }
  }

  async unsubscribeFromIndices(codes: string[]): Promise<void> {
    const upper = codes.map(c => c.toUpperCase());
    upper.forEach(c => this.tradeSubs.subscribedIndexCodes.delete(c));
    if (!this.connection || this.connection.state !== SignalR.HubConnectionState.Connected) return;
    try {
      await this.connection.invoke('UnsubscribeFromIndices', upper);
    } catch (e) {
      if (isConnectionClosedError(e)) return;
      if (__DEV__) console.error('[Index] Unsubscribe error:', e);
    }
  }

  onIndexDataReceived(callback: IndexDataCallback): () => void {
    return this.tradeSubs.onIndexData(callback);
  }
}

export default new MarketDataService();
