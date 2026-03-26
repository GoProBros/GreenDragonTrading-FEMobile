/**
 * Heatmap Service
 * REST API service for fetching market heatmap data from backend.
 * Endpoint: GET /api/heatmap?exchange=HSX&sector=...
 */

// Note: heatmap endpoint is NOT under /api/v1 prefix
const HEATMAP_API_URL = 'https://chung-khoan-api.techleaf.pro/api/heatmap';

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
  async getHeatmapData(exchange?: string, sector?: string): Promise<HeatmapData> {
    const params = new URLSearchParams();
    if (exchange) params.append('exchange', exchange);
    if (sector)   params.append('sector', sector);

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
    return result.data as HeatmapData;
  }

  /** Return hex color for a given changePercent, matching web version colors */
  getColorHex(changePercent: number): string {
    if (changePercent >= 6.5)  return '#9333ea'; // ceiling - purple
    if (changePercent >= 3.0)  return '#16a34a'; // strong-up - dark green
    if (changePercent >= 1.0)  return '#22c55e'; // up - green
    if (changePercent > 0)     return '#4ade80'; // near-up - light green
    if (changePercent === 0)   return '#f59e0b'; // neutral - amber
    if (changePercent > -1.0)  return '#f87171'; // near-down - light red
    if (changePercent > -3.0)  return '#ef4444'; // down - red
    if (changePercent > -6.5)  return '#dc2626'; // strong-down - dark red
    return '#06b6d4';                             // floor - cyan
  }
}

export default new HeatmapService();
