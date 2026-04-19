import apiService from '../api';
import type { LiveIndexData } from '@/types/marketData';

export interface MarketIndexInfo {
  code: string;
  name: string;
}

/**
 * Fetch all active market indices from DB.
 * GET /api/v1/market-indices?status=1&pageIndex=1&pageSize=100
 */
export async function fetchAllMarketIndices(): Promise<MarketIndexInfo[]> {
  const response = await apiService.get<{ items: MarketIndexInfo[] }>(
    '/market-indices?status=1&pageIndex=1&pageSize=100'
  );
  return response.data?.items ?? [];
}

/**
 * Fetch live market index snapshots from REST API.
 * GET /api/v1/market-indices/live?codes=VNINDEX&codes=VN30&...
 */
export async function fetchLiveIndices(codes: string[]): Promise<LiveIndexData[]> {
  if (codes.length === 0) return [];
  const params = codes.map(c => `codes=${encodeURIComponent(c)}`).join('&');
  const response = await apiService.get<LiveIndexData[]>(`/market-indices/live?${params}`);
  return response.data ?? [];
}
