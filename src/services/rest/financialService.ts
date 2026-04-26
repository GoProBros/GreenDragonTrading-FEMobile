/**
 * Financial Report Service
 * Calls GET /api/v1/financial-reports/indicators — the same endpoint as the web dashboard.
 */

import apiService from '../api';
import type { ApiResponse } from '@/types/auth';
import type { PaginatedResponse } from '@/types/auth';
import type { FinancialIndicatorItem } from '@/types/financialReport';

const INDICATORS_URL = '/financial-reports/indicators';

class FinancialService {
  /**
   * Fetch all financial indicator rows for a given ticker.
   * Mirrors web: fetchFinancialReportIndicatorsByTicker
   */
  async getIndicators(
    ticker: string,
  ): Promise<ApiResponse<PaginatedResponse<FinancialIndicatorItem>>> {
    const q = new URLSearchParams({
      Ticker: ticker.toUpperCase(),
      Status: '2',
      PageIndex: '1',
      PageSize: '100',
    });
    return apiService.get<PaginatedResponse<FinancialIndicatorItem>>(
      `${INDICATORS_URL}?${q.toString()}`,
    );
  }
}

export const financialService = new FinancialService();
export default financialService;
