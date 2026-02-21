/**
 * Symbol API service
 * Handles all symbol-related API calls
 */

import apiService from './api';
import { ApiResponse, PaginatedResponse } from '../types/auth';
import { SimpleSymbolDto, SearchSymbolsRequest } from '../types/symbol';

const SYMBOL_BASE_URL = '/symbol';

class SymbolService {
  /**
   * Search for symbols by ticker or company name
   */
  async searchSymbols(
    params: SearchSymbolsRequest = {}
  ): Promise<ApiResponse<PaginatedResponse<SimpleSymbolDto>>> {
    const queryParams = new URLSearchParams();
    
    if (params.searchTerm) {
      queryParams.append('query', params.searchTerm);
    }
    
    if (params.isTickerOnly !== undefined) {
      queryParams.append('isTickerOnly', params.isTickerOnly.toString());
    }
    
    if (params.pageIndex !== undefined) {
      queryParams.append('pageIndex', params.pageIndex.toString());
    }
    
    if (params.pageSize !== undefined) {
      queryParams.append('pageSize', params.pageSize.toString());
    }

    const queryString = queryParams.toString();
    const url = queryString 
      ? `${SYMBOL_BASE_URL}/search?${queryString}` 
      : `${SYMBOL_BASE_URL}/search`;

    return apiService.get<PaginatedResponse<SimpleSymbolDto>>(url);
  }

  /**
   * Get all ticker symbols
   */
  async getAllTickers(): Promise<ApiResponse<string[]>> {
    return apiService.get<string[]>(`${SYMBOL_BASE_URL}/tickers`);
  }
}

export default new SymbolService();
