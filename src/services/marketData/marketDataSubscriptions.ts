/**
 * marketDataSubscriptions — manages market data callbacks and local price cache.
 */

import type { MarketSymbolDto } from '@/types/marketData';

type MarketDataCallback = (data: MarketSymbolDto) => void;

export class MarketDataSubscriptions {
  private readonly subscribers = new Map<string, Set<MarketDataCallback>>();
  private readonly globalCallbacks = new Set<MarketDataCallback>();
  private readonly cache = new Map<string, MarketSymbolDto>();

  /** Register a callback for every ticker's data update. Returns unsub function. */
  onAllMarketData(callback: MarketDataCallback): () => void {
    this.globalCallbacks.add(callback);
    return () => { this.globalCallbacks.delete(callback); };
  }

  /** Register a per-ticker callback. Does NOT send SignalR subscribe. Returns unsub function. */
  onTickerData(ticker: string, callback: MarketDataCallback): () => void {
    const upper = ticker.toUpperCase();
    if (!this.subscribers.has(upper)) this.subscribers.set(upper, new Set());
    this.subscribers.get(upper)!.add(callback);
    return () => { this.subscribers.get(upper)?.delete(callback); };
  }

  /** Get last cached snapshot for a ticker (no subscription). */
  getSnapshot(ticker: string): MarketSymbolDto | undefined {
    return this.cache.get(ticker.toUpperCase());
  }

  /** Normalize, cache, and dispatch raw SignalR market data payload. */
  handleUpdate(rawData: unknown): void {
    if (!rawData || typeof rawData !== 'object') return;

    const source = rawData as Record<string, unknown>;
    const normalised: Record<string, unknown> = {};
    for (const key of Object.keys(source)) {
      normalised[key.charAt(0).toLowerCase() + key.slice(1)] = source[key];
    }

    const ticker = normalised.ticker as string | undefined;
    if (!ticker) return;
    const upper = ticker.toUpperCase();
    normalised.ticker = upper;

    const existing = this.cache.get(upper);
    const merged: MarketSymbolDto = existing
      ? { ...existing, ...normalised }
      : (normalised as unknown as MarketSymbolDto);
    this.cache.set(upper, merged);

    this.subscribers.get(upper)?.forEach(cb => {
      try { cb(merged); } catch (e) { if (__DEV__) console.error('[MDS] callback error:', e); }
    });
    this.globalCallbacks.forEach(cb => {
      if (typeof cb !== 'function') return;
      try { cb(merged); } catch (e) { if (__DEV__) console.error('[MDS] global callback error:', e); }
    });
  }
}
