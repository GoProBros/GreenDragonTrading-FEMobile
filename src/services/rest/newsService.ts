/**
 * News API service
 * Handles all news-related API calls
 */

import apiService from '../api';
import type { ApiResponse } from '@/types/auth';
import type { PaginatedResponse } from '@/types/auth';
import type { NewsArticleDto, GetNewsParams } from '@/types/news';

const NEWS_BASE_URL = '/news';

class NewsService {
  /**
   * Get paginated news articles with optional filters
   */
  async getNews(
    params: GetNewsParams = {}
  ): Promise<ApiResponse<PaginatedResponse<NewsArticleDto>>> {
    const query = new URLSearchParams();
    query.append('pageIndex', String(params.pageIndex ?? 1));
    query.append('pageSize', String(params.pageSize ?? 10));
    if (params.search) query.append('search', params.search);
    if (params.ticker) query.append('ticker', params.ticker);

    return apiService.get<PaginatedResponse<NewsArticleDto>>(
      `${NEWS_BASE_URL}?${query.toString()}`
    );
  }

  /**
   * Get a single news article by ID
   */
  async getNewsById(id: number): Promise<ApiResponse<NewsArticleDto>> {
    return apiService.get<NewsArticleDto>(`${NEWS_BASE_URL}/${id}`);
  }
}

export const newsService = new NewsService();
export default newsService;
