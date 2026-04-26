/**
 * Heatmap Service
 * REST API service for fetching market heatmap data from backend.
 * Endpoint: GET /api/heatmap?exchange=HSX&sector=...
 */

import { EXPO_PUBLIC_API_URL } from '@env';

const HEATMAP_API_URL = `${EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro'}/api/v1/heatmap`;

export type HeatmapColorType =
  | 'ceiling'      // >= +6.5%  purple
  | 'strong-up'    // >= +3.0%  dark green
  | 'up'           // >= +1.0%  green
  | 'neutral'      // -1% to +1% amber
  | 'down'         // >= -3.0%  light red
  | 'strong-down'  // >= -6.5%  dark red
  | 'floor';       // <= -6.5%  cyan

export interface HeatmapItem {
  ticker: string;
  companyName: string;
  currentPrice: number;
  changePercent: number;
  changeValue: number;
  volume: number;
  totalValue: number;
  exchange: string;
  sector?: string;
  sectorName?: string;
  colorType: HeatmapColorType;
  lastUpdate: string;
}

export interface HeatmapData {
  exchange?: string;
  sector?: string;
  items: HeatmapItem[];
  timestamp: string;
  totalCount: number;
}

class HeatmapService {
  private cache = new Map<string, { data: HeatmapData; timestamp: number }>();
  private CACHE_TTL = 30_000; // 30 seconds

  async getHeatmapData(exchange?: string, sector?: string, tickers?: string[]): Promise<HeatmapData> {
    const tickersKey = tickers ? tickers.join(',') : '';
    const cacheKey = `${exchange ?? 'ALL'}:${sector ?? 'ALL'}:${tickersKey}`;
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const params = new URLSearchParams();
    if (exchange) params.append('exchange', exchange);
    if (sector)   params.append('sector', sector);
    if (tickers && tickers.length > 0) params.append('tickers', tickers.join(','));

    const qs = params.toString();
    const url = qs ? `${HEATMAP_API_URL}?${qs}` : HEATMAP_API_URL;

    const res = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!res.ok) throw new Error(`Heatmap API error: ${res.status}`);

    const result = await res.json();
    if (!result.isSuccess || !result.data) {
      throw new Error(result.message || 'Failed to fetch heatmap data');
    }

    const data = result.data as HeatmapData;
    this.cache.set(cacheKey, { data, timestamp: Date.now() });
    return data;
  }

  clearCache(): void {
    this.cache.clear();
  }

}

export const heatmapService = new HeatmapService();
export default heatmapService;
