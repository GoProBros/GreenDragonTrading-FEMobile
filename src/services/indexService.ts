import apiService from './api';
import type { LiveIndexData } from '@/types/marketData';

export const INDEX_CODES = ['VNINDEX', 'VN30', 'HNX30', 'HNXINDEX', 'HNXUPCOMINDEX'];

/**
 * Fetch live market index snapshots from REST API.
 * GET /api/v1/market-indices/live?codes=VNINDEX&codes=VN30&...
 */
export async function fetchLiveIndices(codes: string[] = INDEX_CODES): Promise<LiveIndexData[]> {
  const params = codes.map(c => `codes=${encodeURIComponent(c)}`).join('&');
  const response = await apiService.get<LiveIndexData[]>(`/market-indices/live?${params}`);
  return response.data ?? [];
}
