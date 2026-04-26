/**
 * Analysis Report Service
 * GET /api/v1/analysis-reports — reports list with filters
 * GET /api/v1/analysis-reports/{id} — report detail
 * GET /api/v1/analysis-reports/sources — sources lookup
 * GET /api/v1/analysis-reports/categories — categories lookup
 */

import apiService from '../api';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  AnalysisReport,
  AnalysisReportSource,
  AnalysisReportCategory,
  GetAnalysisReportsParams,
} from '@/types/analysisReport';

const BASE = '/analysis-reports';

class AnalysisReportService {
  async getReports(
    params: GetAnalysisReportsParams = {},
  ): Promise<ApiResponse<PaginatedResponse<AnalysisReport>>> {
    const {
      sourceId,
      categoryId,
      ticker,
      searchTerm,
      status,
      pageIndex = 1,
      pageSize = 10,
    } = params;

    const q = new URLSearchParams();
    if (sourceId) q.append('sourceId', sourceId);
    if (categoryId) q.append('categoryId', categoryId);
    if (ticker) q.append('ticker', ticker);
    if (searchTerm) q.append('searchTerm', searchTerm);
    if (status !== undefined) q.append('status', status.toString());
    q.append('pageIndex', pageIndex.toString());
    q.append('pageSize', pageSize.toString());

    return apiService.get<PaginatedResponse<AnalysisReport>>(`${BASE}?${q.toString()}`);
  }

  async getReportById(id: string): Promise<ApiResponse<AnalysisReport>> {
    return apiService.get<AnalysisReport>(`${BASE}/${id}`);
  }

  async getSources(): Promise<ApiResponse<PaginatedResponse<AnalysisReportSource>>> {
    return apiService.get<PaginatedResponse<AnalysisReportSource>>(
      `${BASE}/sources?pageIndex=1&pageSize=100`,
    );
  }

  async getCategories(): Promise<ApiResponse<PaginatedResponse<AnalysisReportCategory>>> {
    return apiService.get<PaginatedResponse<AnalysisReportCategory>>(
      `${BASE}/categories?pageIndex=1&pageSize=100`,
    );
  }
}

export const analysisReportService = new AnalysisReportService();
export default analysisReportService;
