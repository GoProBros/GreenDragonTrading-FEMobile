/**
 * Symbol API service
 * Handles all symbol-related API calls
 */

import apiService from '../api';
import { ApiResponse, PaginatedResponse } from '@/types/auth';
import { SimpleSymbolDto, SearchSymbolsRequest } from '@/types/symbol';

const SYMBOL_BASE_URL = '/symbol';

export type ExchangeCode = 'HSX' | 'HNX' | 'UPCOM';

const EXCHANGE_PAGE_SIZE = 1000;

class SymbolService {
  /**
   * Search for symbols by ticker or company name
   */
  async searchSymbols(
    params: SearchSymbolsRequest = {}
  ): Promise<ApiResponse<PaginatedResponse<SimpleSymbolDto>>> {
    const queryParams = new URLSearchParams();
    if (params.searchTerm) queryParams.append('query', params.searchTerm);
    if (params.isTickerOnly !== undefined) queryParams.append('isTickerOnly', params.isTickerOnly.toString());
    if (params.pageIndex !== undefined) queryParams.append('pageIndex', params.pageIndex.toString());
    if (params.pageSize !== undefined) queryParams.append('pageSize', params.pageSize.toString());
    const queryString = queryParams.toString();
    const url = queryString ? `${SYMBOL_BASE_URL}/search?${queryString}` : `${SYMBOL_BASE_URL}/search`;
    return apiService.get<PaginatedResponse<SimpleSymbolDto>>(url);
  }

  /**
   * Get all ticker symbols
   */
  async getAllTickers(): Promise<ApiResponse<string[]>> {
    return apiService.get<string[]>(`${SYMBOL_BASE_URL}/tickers`);
  }

  /**
   * Fetch tickers filtered by exchange (HOSE/HNX/UPCOM)
   * Uses allowed backend page sizes and paginates until completion.
   */
  async getTickersByExchange(exchange: ExchangeCode, signal?: AbortSignal): Promise<string[]> {
    let pageIndex = 1;
    const allTickers: string[] = [];

    while (true) {
      const res = await apiService.get<PaginatedResponse<SimpleSymbolDto>>(
        `${SYMBOL_BASE_URL}?Exchange=${exchange}&PageSize=${EXCHANGE_PAGE_SIZE}&PageIndex=${pageIndex}`,
        signal
      );

      if (!res.isSuccess || !res.data) {
        // Silently break on abort — this is expected when the filter changes mid-fetch.
        if (__DEV__ && res.message !== 'Aborted') console.warn(
          `[SymbolService] Failed to fetch ${exchange.toUpperCase()} tickers at page ${pageIndex}: ${res.message}`
        );
        break;
      }

      const items = res.data.items ?? [];
      items.forEach(symbol => allTickers.push(symbol.ticker));

      if (!res.data.hasNextPage || items.length === 0 || pageIndex >= res.data.totalPages) {
        break;
      }

      pageIndex++;

      // Yield to event loop between pages to keep UI responsive on large datasets.
      await new Promise<void>((resolve) => {
        setTimeout(() => resolve(), 0);
      });
    }

    return Array.from(new Set(allTickers));
  }

  /**
   * Fetch ALL constituent tickers of a market index (VN30, HNX30, etc.)
   * Paginates automatically since API max pageSize = 100
   */
  async getIndexConstituents(indexCode: string, signal?: AbortSignal): Promise<string[]> {
    const PAGE_SIZE = 100;
    let pageIndex = 1;
    const allTickers: string[] = [];

    while (true) {
      const res = await apiService.get<PaginatedResponse<{ ticker: string }>>(
        `/market-indices/${indexCode}/constituents?pageSize=${PAGE_SIZE}&pageIndex=${pageIndex}`,
        signal
      );

      if (!res.isSuccess || !res.data) {
        // Silently break on abort — this is expected when the filter changes mid-fetch.
        if (__DEV__ && res.message !== 'Aborted') console.warn(
          `[SymbolService] Failed to fetch constituents for ${indexCode} at page ${pageIndex}: ${res.message}`
        );
        break;
      }

      const items = res.data?.items ?? [];
      items.forEach(s => allTickers.push(s.ticker));
      const totalPages = res.data?.totalPages ?? 1;
      if (pageIndex >= totalPages || items.length === 0) break;
      pageIndex++;
    }
    return allTickers;
  }
}

export const symbolService = new SymbolService();
export default symbolService;
