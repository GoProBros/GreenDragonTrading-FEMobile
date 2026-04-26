/**
 * ohlcvSubscriptions — manages OHLCV candle update callbacks.
 */

import type { OhlcvCandle } from './ohlcvService';

export type OhlcvCandleCallback = (candle: OhlcvCandle) => void;

type OhlcvKey = string; // "TICKER:TIMEFRAME"

export class OhlcvSubscriptions {
  private readonly subscribers = new Map<OhlcvKey, Set<OhlcvCandleCallback>>();

  /** Add a callback for a given ticker+timeframe. */
  add(ticker: string, timeframe: string, callback: OhlcvCandleCallback): void {
    const key = this.key(ticker, timeframe);
    if (!this.subscribers.has(key)) this.subscribers.set(key, new Set());
    this.subscribers.get(key)!.add(callback);
  }

  /**
   * Remove a callback. Returns true if the Set is now empty (server should unsubscribe).
   */
  remove(ticker: string, timeframe: string, callback: OhlcvCandleCallback): boolean {
    const key = this.key(ticker, timeframe);
    const set = this.subscribers.get(key);
    if (!set) return false;
    set.delete(callback);
    if (set.size === 0) {
      this.subscribers.delete(key);
      return true;
    }
    return false;
  }

  /** Dispatch a parsed candle to matching callbacks. */
  dispatch(candle: OhlcvCandle): void {
    if (!candle.ticker || !candle.timeframe) return;
    const key = this.key(candle.ticker, candle.timeframe);
    this.subscribers.get(key)?.forEach(cb => {
      try { cb(candle); } catch (e) { if (__DEV__) console.error('[OHLCV] callback error', e); }
    });
  }

  /** Returns all currently subscribed "TICKER:TF" keys (for resubscribeAll). */
  getSubscribedKeys(): string[] {
    return Array.from(this.subscribers.keys());
  }

  private key(ticker: string, timeframe: string): OhlcvKey {
    return `${ticker.toUpperCase()}:${timeframe.toUpperCase()}`;
  }
}
