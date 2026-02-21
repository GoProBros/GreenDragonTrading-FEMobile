/**
 * Symbol type definitions
 */

export interface SimpleSymbolDto {
  ticker: string;
  viCompanyName?: string;
  enCompanyName?: string;
}

export interface SymbolDto extends SimpleSymbolDto {
  isin?: string;
  exchangeCode: string;
  sectorId?: string;
  type: SymbolType;
  status: CommonStatus;
}

export enum SymbolType {
  Stock = 0,
  Index = 1,
  ETF = 2,
  CoveredWarrant = 3,
  Bond = 4,
  Derivative = 5,
}

export enum CommonStatus {
  Active = 0,
  Inactive = 1,
  Deleted = 2,
}

export interface SearchSymbolsRequest {
  searchTerm?: string;
  isTickerOnly?: boolean;
  pageIndex?: number;
  pageSize?: number;
}
