/**
 * Watchlist type definitions matching backend DTOs
 */

export enum CommonStatus {
  Active = 0,
  Inactive = 1,
  Deleted = 2,
}

export interface WatchListListItemDto {
  id: number;
  name: string;
  tickerCount: number;
  status: CommonStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface WatchListDto {
  id: number;
  name: string;
  tickers: string[]; // Array of ticker symbols
  status: CommonStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateWatchListRequest {
  name: string;
  tickers: string[];
}

export interface UpdateWatchListRequest {
  id: number;
  name: string;
  tickers: string[];
}

// Response types
export type GetWatchListsResponse = WatchListListItemDto[];
export type GetWatchListByIdResponse = WatchListDto;
