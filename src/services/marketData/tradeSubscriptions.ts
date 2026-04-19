/**
 * tradeSubscriptions — manages trade and index data callbacks.
 */

import type { RecentTradeDto, LiveIndexData } from '@/types/marketData';

export type TradeDataCallback = (trade: RecentTradeDto) => void;
export type RecentTradesCallback = (trades: RecentTradeDto[]) => void;
export type IndexDataCallback = (data: LiveIndexData) => void;

function toCamel(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

export class TradeSubscriptions {
  private readonly tradeCallbacks = new Set<TradeDataCallback>();
  private readonly recentTradesCallbacks = new Set<RecentTradesCallback>();
  private readonly indexCallbacks = new Set<IndexDataCallback>();
  readonly subscribedIndexCodes = new Set<string>();

  onTradeData(callback: TradeDataCallback): () => void {
    this.tradeCallbacks.add(callback);
    return () => { this.tradeCallbacks.delete(callback); };
  }

  onRecentTrades(callback: RecentTradesCallback): () => void {
    this.recentTradesCallbacks.add(callback);
    return () => { this.recentTradesCallbacks.delete(callback); };
  }

  onIndexData(callback: IndexDataCallback): () => void {
    this.indexCallbacks.add(callback);
    return () => { this.indexCallbacks.delete(callback); };
  }

  dispatchTrade(rawData: Record<string, unknown>): void {
    const trade = {} as Record<string, unknown>;
    Object.keys(rawData).forEach(k => { trade[toCamel(k)] = rawData[k]; });
    this.tradeCallbacks.forEach(cb => {
      try { cb(trade as unknown as RecentTradeDto); } catch {}
    });
  }

  dispatchRecentTrades(rawData: Record<string, unknown>[]): void {
    const trades: RecentTradeDto[] = rawData.map(item => {
      const t: Record<string, unknown> = {};
      Object.keys(item).forEach(k => { t[toCamel(k)] = item[k]; });
      return t as unknown as RecentTradeDto;
    });
    this.recentTradesCallbacks.forEach(cb => {
      try { cb(trades); } catch {}
    });
  }

  dispatchIndexData(rawData: Record<string, unknown>): void {
    const index = {} as Record<string, unknown>;
    Object.keys(rawData).forEach(k => { index[toCamel(k)] = rawData[k]; });
    this.indexCallbacks.forEach(cb => {
      try { cb(index as unknown as LiveIndexData); } catch {}
    });
  }
}
