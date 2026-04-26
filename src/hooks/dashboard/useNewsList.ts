/**
 * useNewsList — data-fetching hook for NewsModule
 * Manages pagination, search debounce, refresh, and load-more.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useDebounce } from '@/hooks/shared';
import { newsService } from '@/services/rest';
import type { NewsArticleDto } from '@/types/news';

export interface UseNewsListReturn {
  articles: NewsArticleDto[];
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  searchText: string;
  setSearchText: (text: string) => void;
  debouncedSearch: string;
  handleRefresh: () => void;
  handleLoadMore: () => void;
  handleClearSearch: () => void;
  formatRelativeTime: (iso: string) => string;
}

export function useNewsList(): UseNewsListReturn {
  const [articles, setArticles] = useState<NewsArticleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageIndex, setPageIndex] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 400);
  const isFirstLoad = useRef(true);

  const fetchNews = useCallback(async (page: number, reset: boolean) => {
    if (reset) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    const search = debouncedSearch.trim() || undefined;
    const res = await newsService.getNews({ pageIndex: page, pageSize: 15, search });
    if (res.isSuccess && res.data) {
      const items = res.data.items;
      setArticles(prev => (reset ? items : [...prev, ...items]));
      setHasMore(res.data.hasNextPage);
    }
    setLoading(false);
    setLoadingMore(false);
    setRefreshing(false);
  }, [debouncedSearch]);

  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      fetchNews(1, true);
      return;
    }
    setPageIndex(1);
    fetchNews(1, true);
  }, [debouncedSearch]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setPageIndex(1);
    fetchNews(1, true);
  }, [fetchNews]);

  const handleLoadMore = useCallback(() => {
    if (!hasMore || loadingMore || loading) return;
    const next = pageIndex + 1;
    setPageIndex(next);
    fetchNews(next, false);
  }, [hasMore, loadingMore, loading, pageIndex, fetchNews]);

  const handleClearSearch = useCallback(() => {
    setSearchText('');
  }, []);

  const formatRelativeTime = useCallback((iso: string): string => {
    const now = Date.now();
    const published = new Date(iso).getTime();
    const diffMs = now - published;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Vừa xong';
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return `${diffDay} ngày trước`;
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }, []);

  return {
    articles,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    searchText,
    setSearchText,
    debouncedSearch,
    handleRefresh,
    handleLoadMore,
    handleClearSearch,
    formatRelativeTime,
  };
}
