/**
 * Generic API response shapes shared across all services.
 * Extracted from types/auth.ts — import from '@/types' for convenience.
 */

export interface ApiResponse<T = unknown> {
  isSuccess: boolean;
  message: string;
  data?: T;
  validationErrors?: Record<string, string[]>;
  responseTime: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  pageIndex: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
