/**
 * useWatchlistApi — watchlist CRUD logic extracted from WatchlistContext
 * Contains all state management and API interactions.
 */

import { useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { watchlistService } from '@/services/rest';
import type {
  WatchListListItemDto,
  WatchListDto,
  CreateWatchListRequest,
  UpdateWatchListRequest,
} from '@/types/watchlist';

const SELECTED_WATCHLIST_KEY_PREFIX = 'selected_watchlist';

interface UseWatchlistApiParams {
  isAuthenticated: boolean;
  userId: string | undefined;
}

export interface UseWatchlistApiReturn {
  watchlists: WatchListListItemDto[];
  isLoading: boolean;
  isFetched: boolean;
  error: string | null;
  actionError: string | null;
  selectedWatchlist: WatchListDto | null;
  selectedWatchlistId: number | null;
  clearActionError: () => void;
  fetchWatchlists: () => Promise<void>;
  fetchWatchlistById: (id: number) => Promise<void>;
  selectWatchlist: (id: number) => Promise<void>;
  createWatchlist: (data: CreateWatchListRequest) => Promise<boolean>;
  updateWatchlist: (data: UpdateWatchListRequest) => Promise<boolean>;
  deleteWatchlist: (id: number) => Promise<boolean>;
  addTickerToWatchlist: (watchlistId: number, ticker: string) => Promise<boolean>;
  removeTickerFromWatchlist: (watchlistId: number, ticker: string) => Promise<boolean>;
  clearSelectedWatchlist: () => void;
}

export function useWatchlistApi({ isAuthenticated, userId }: UseWatchlistApiParams): UseWatchlistApiReturn {
  const [watchlists, setWatchlists] = useState<WatchListListItemDto[]>([]);
  const [selectedWatchlist, setSelectedWatchlist] = useState<WatchListDto | null>(null);
  const [selectedWatchlistId, setSelectedWatchlistId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetched, setIsFetched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const getStorageKey = (): string | null => {
    if (!userId) return null;
    return `${SELECTED_WATCHLIST_KEY_PREFIX}_${userId}`;
  };

  const readPersistedId = async (): Promise<number | null> => {
    try {
      const key = getStorageKey();
      if (!key) return null;
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : null;
    } catch (err) {
      if (__DEV__) console.log('Error reading selected watchlist from storage:', err);
      return null;
    }
  };

  const persistId = async (id: number | null): Promise<void> => {
    try {
      const key = getStorageKey();
      if (!key) return;
      if (id === null) {
        await AsyncStorage.removeItem(key);
      } else {
        await AsyncStorage.setItem(key, id.toString());
      }
    } catch (err) {
      if (__DEV__) console.log('Error persisting selected watchlist:', err);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchWatchlists();
    } else {
      setWatchlists([]);
      setSelectedWatchlist(null);
      setSelectedWatchlistId(null);
      setIsFetched(false);
      setError(null);
    }
  }, [isAuthenticated]);

  const fetchWatchlists = async (): Promise<void> => {
    if (!isAuthenticated) {
      if (__DEV__) console.log('User not authenticated, skipping watchlist fetch');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await watchlistService.getMyWatchLists();
      if (!mountedRef.current) return;
      if (response.isSuccess) {
        const nextWatchlists = response.data ?? [];
        setWatchlists(nextWatchlists);

        if (nextWatchlists.length === 0) {
          setSelectedWatchlist(null);
          setSelectedWatchlistId(null);
          await persistId(null);
          return;
        }

        const currentSelectedId = selectedWatchlistId ?? selectedWatchlist?.id ?? null;
        const hasCurrentSelected = currentSelectedId
          ? nextWatchlists.some(w => w.id === currentSelectedId)
          : false;

        if (hasCurrentSelected && currentSelectedId !== null) {
          if (!selectedWatchlist || selectedWatchlist.id !== currentSelectedId) {
            await fetchWatchlistById(currentSelectedId);
          }
          return;
        }

        const persistedId = await readPersistedId();
        const hasPersistedSelected = persistedId
          ? nextWatchlists.some(w => w.id === persistedId)
          : false;

        const targetId = hasPersistedSelected && persistedId !== null
          ? persistedId
          : nextWatchlists[0].id;

        await fetchWatchlistById(targetId);
      } else {
        const msg = response.message || 'Không thể tải danh sách watchlist';
        setError(msg);
        if (__DEV__) console.log('Watchlist fetch failed:', msg);
      }
    } catch (err) {
      setError('Đã xảy ra lỗi khi tải danh sách watchlist');
      if (__DEV__) console.log('Error fetching watchlists:', err);
    } finally {
      setIsLoading(false);
      setIsFetched(true);
    }
  };

  const fetchWatchlistById = async (id: number): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await watchlistService.getWatchListById(id);
      if (response.isSuccess && response.data) {
        setSelectedWatchlist(response.data);
        setSelectedWatchlistId(response.data.id);
        await persistId(response.data.id);
      } else {
        setError(response.message || 'Không thể tải watchlist');
      }
    } catch (err) {
      setError('Đã xảy ra lỗi khi tải watchlist');
      if (__DEV__) console.log('Error fetching watchlist:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const createWatchlist = async (data: CreateWatchListRequest): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await watchlistService.createWatchList(data);
      if (response.isSuccess) {
        await fetchWatchlists();
        return true;
      }
      setActionError(response.message || 'Không thể tạo watchlist');
      return false;
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi tạo watchlist');
      if (__DEV__) console.log('Error creating watchlist:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const updateWatchlist = async (data: UpdateWatchListRequest): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await watchlistService.updateWatchList(data);
      if (response.isSuccess) {
        await fetchWatchlists();
        if (selectedWatchlist?.id === data.id && response.data) {
          setSelectedWatchlist(response.data);
        }
        return true;
      }
      setActionError(response.message || 'Không thể cập nhật watchlist');
      return false;
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi cập nhật watchlist');
      if (__DEV__) console.log('Error updating watchlist:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const deleteWatchlist = async (id: number): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await watchlistService.deleteWatchList(id);
      if (response.isSuccess) {
        await fetchWatchlists();
        if (selectedWatchlist?.id === id) {
          setSelectedWatchlist(null);
        }
        return true;
      }
      setActionError(response.message || 'Không thể xóa watchlist');
      return false;
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi xóa watchlist');
      if (__DEV__) console.log('Error deleting watchlist:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const addTickerToWatchlist = async (watchlistId: number, ticker: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await watchlistService.addTickerToWatchList(watchlistId, ticker);
      if (response.isSuccess) {
        await fetchWatchlists();
        if (selectedWatchlist?.id === watchlistId && response.data) {
          setSelectedWatchlist(response.data);
        }
        return true;
      }
      setActionError(response.message || 'Không thể thêm mã vào watchlist');
      return false;
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi thêm mã vào watchlist');
      if (__DEV__) console.log('Error adding ticker:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const removeTickerFromWatchlist = async (watchlistId: number, ticker: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await watchlistService.removeTickerFromWatchList(watchlistId, ticker);
      if (response.isSuccess) {
        await fetchWatchlists();
        if (selectedWatchlist?.id === watchlistId && response.data) {
          setSelectedWatchlist(response.data);
        }
        return true;
      }
      setActionError(response.message || 'Không thể xóa mã khỏi watchlist');
      return false;
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi xóa mã khỏi watchlist');
      if (__DEV__) console.log('Error removing ticker:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const clearSelectedWatchlist = (): void => {
    setSelectedWatchlist(null);
    setSelectedWatchlistId(null);
    void persistId(null);
  };

  const clearActionError = (): void => setActionError(null);

  const selectWatchlist = async (id: number): Promise<void> => {
    await fetchWatchlistById(id);
  };

  return {
    watchlists,
    isLoading,
    isFetched,
    error,
    actionError,
    selectedWatchlist,
    selectedWatchlistId,
    clearActionError,
    fetchWatchlists,
    fetchWatchlistById,
    selectWatchlist,
    createWatchlist,
    updateWatchlist,
    deleteWatchlist,
    addTickerToWatchlist,
    removeTickerFromWatchlist,
    clearSelectedWatchlist,
  };
}
