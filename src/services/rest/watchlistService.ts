/**
 * Watchlist API service
 * Handles all watchlist-related API calls
 */

import apiService from '../api';
import { ApiResponse } from '@/types/auth';
import {
  WatchListListItemDto,
  WatchListDto,
  CreateWatchListRequest,
  UpdateWatchListRequest,
} from '@/types/watchlist';

const WATCHLIST_BASE_URL = '/watch-lists';

class WatchlistService {
  /**
   * Get all watchlists for the current user
   */
  async getMyWatchLists(): Promise<ApiResponse<WatchListListItemDto[]>> {
    return apiService.get<WatchListListItemDto[]>(WATCHLIST_BASE_URL);
  }

  /**
   * Get a specific watchlist by ID
   */
  async getWatchListById(id: number): Promise<ApiResponse<WatchListDto>> {
    return apiService.get<WatchListDto>(`${WATCHLIST_BASE_URL}/${id}`);
  }

  /**
   * Create a new watchlist
   */
  async createWatchList(
    data: CreateWatchListRequest
  ): Promise<ApiResponse<WatchListDto>> {
    return apiService.post<WatchListDto>(WATCHLIST_BASE_URL, data);
  }

  /**
   * Update an existing watchlist
   */
  async updateWatchList(
    data: UpdateWatchListRequest
  ): Promise<ApiResponse<WatchListDto>> {
    return apiService.put<WatchListDto>(
      `${WATCHLIST_BASE_URL}/${data.id}`,
      data
    );
  }

  /**
   * Delete a watchlist
   */
  async deleteWatchList(id: number): Promise<ApiResponse<null>> {
    return apiService.delete<null>(`${WATCHLIST_BASE_URL}/${id}`);
  }

  /**
   * Add a ticker to watchlist
   */
  async addTickerToWatchList(
    watchlistId: number,
    ticker: string
  ): Promise<ApiResponse<WatchListDto>> {
    // First get the current watchlist
    const response = await this.getWatchListById(watchlistId);
    if (!response.isSuccess || !response.data) {
      throw new Error('Failed to get watchlist');
    }

    const currentTickers = response.data.tickers || [];
    
    // Check if ticker already exists
    if (currentTickers.includes(ticker)) {
      return response;
    }

    // Add the new ticker
    const updatedTickers = [...currentTickers, ticker];

    // Update the watchlist
    return this.updateWatchList({
      id: watchlistId,
      name: response.data.name,
      tickers: updatedTickers,
    });
  }

  /**
   * Remove a ticker from watchlist
   */
  async removeTickerFromWatchList(
    watchlistId: number,
    ticker: string
  ): Promise<ApiResponse<WatchListDto>> {
    // First get the current watchlist
    const response = await this.getWatchListById(watchlistId);
    if (!response.isSuccess || !response.data) {
      throw new Error('Failed to get watchlist');
    }

    const currentTickers = response.data.tickers || [];
    
    // Remove the ticker
    const updatedTickers = currentTickers.filter((t) => t !== ticker);

    // Update the watchlist
    return this.updateWatchList({
      id: watchlistId,
      name: response.data.name,
      tickers: updatedTickers,
    });
  }
}

export const watchlistService = new WatchlistService();
export default watchlistService;
