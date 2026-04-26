/**
 * News types — matching backend NewsArticleDto
 */

export interface NewsArticleTickerScoreDto {
  ticker: string;
  relevanceScore: number | null;
  sentimentScore: number | null;
}

export interface NewsArticleDto {
  id: number;
  title: string;
  summary: string | null;
  link: string | null;
  source: string | null;
  thumbnailUrl: string | null;
  publishedAt: string;
  tickers: string[];
  tickerScores: NewsArticleTickerScoreDto[];
}

export interface GetNewsParams {
  pageIndex?: number;
  pageSize?: number;
  search?: string;
  ticker?: string;
}
