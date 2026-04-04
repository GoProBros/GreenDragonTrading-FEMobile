/**
 * Watchlist Context
 * Manages watchlist state across the app
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import watchlistService from '../services/watchlistService';
import {
  WatchListListItemDto,
  WatchListDto,
  CreateWatchListRequest,
  UpdateWatchListRequest,
} from '../types/watchlist';
import { useAuth } from './AuthContext';

interface WatchlistContextType {
  watchlists: WatchListListItemDto[];
  isLoading: boolean;
  isFetched: boolean;
  /** Set only by fetch operations — used to show the load-error screen */
  error: string | null;
  /** Set by CRUD operations (create/update/delete) — cleared after reading */
  actionError: string | null;
  clearActionError: () => void;
  selectedWatchlist: WatchListDto | null;
  selectedWatchlistId: number | null;
  
  // Actions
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

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);
const SELECTED_WATCHLIST_KEY_PREFIX = 'selected_watchlist';

export const WatchlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [watchlists, setWatchlists] = useState<WatchListListItemDto[]>([]);
  const [selectedWatchlist, setSelectedWatchlist] = useState<WatchListDto | null>(null);
  const [selectedWatchlistId, setSelectedWatchlistId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetched, setIsFetched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const getSelectedWatchlistStorageKey = () => {
    if (!user?.id) return null;
    return `${SELECTED_WATCHLIST_KEY_PREFIX}_${user.id}`;
  };

  const readPersistedSelectedWatchlistId = async (): Promise<number | null> => {
    try {
      const storageKey = getSelectedWatchlistStorageKey();
      if (!storageKey) return null;

      const rawValue = await AsyncStorage.getItem(storageKey);
      if (!rawValue) return null;

      const parsedValue = Number(rawValue);
      return Number.isFinite(parsedValue) ? parsedValue : null;
    } catch (err) {
      console.error('Error reading selected watchlist from storage:', err);
      return null;
    }
  };

  const persistSelectedWatchlistId = async (id: number | null): Promise<void> => {
    try {
      const storageKey = getSelectedWatchlistStorageKey();
      if (!storageKey) return;

      if (id === null) {
        await AsyncStorage.removeItem(storageKey);
        return;
      }

      await AsyncStorage.setItem(storageKey, id.toString());
    } catch (err) {
      console.error('Error persisting selected watchlist:', err);
    }
  };

  // Fetch watchlists on mount if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchWatchlists();
    } else {
      // Clear watchlists if not authenticated
      setWatchlists([]);
      setSelectedWatchlist(null);
      setSelectedWatchlistId(null);
      setIsFetched(false);
      setError(null);
    }
  }, [isAuthenticated]);

  const fetchWatchlists = async () => {
    if (!isAuthenticated) {
      console.log('User not authenticated, skipping watchlist fetch');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    try {
      const response = await watchlistService.getMyWatchLists();
      if (response.isSuccess && response.data) {
        const nextWatchlists = response.data;
        setWatchlists(nextWatchlists);

        if (nextWatchlists.length === 0) {
          setSelectedWatchlist(null);
          setSelectedWatchlistId(null);
          await persistSelectedWatchlistId(null);
          return;
        }

        const currentSelectedId = selectedWatchlistId ?? selectedWatchlist?.id ?? null;
        const hasCurrentSelected = currentSelectedId
          ? nextWatchlists.some((watchlist) => watchlist.id === currentSelectedId)
          : false;

        if (hasCurrentSelected && currentSelectedId !== null) {
          if (!selectedWatchlist || selectedWatchlist.id !== currentSelectedId) {
            await fetchWatchlistById(currentSelectedId);
          }
          return;
        }

        const persistedSelectedId = await readPersistedSelectedWatchlistId();
        const hasPersistedSelected = persistedSelectedId
          ? nextWatchlists.some((watchlist) => watchlist.id === persistedSelectedId)
          : false;

        const targetSelectedId = hasPersistedSelected && persistedSelectedId !== null
          ? persistedSelectedId
          : nextWatchlists[0].id;

        await fetchWatchlistById(targetSelectedId);
      } else {
        const errorMsg = response.message || 'Không thể tải danh sách watchlist';
        setError(errorMsg);
        console.error('Watchlist fetch failed:', errorMsg);
      }
    } catch (err) {
      const errorMsg = 'Đã xảy ra lỗi khi tải danh sách watchlist';
      setError(errorMsg);
      console.error('Error fetching watchlists:', err);
    } finally {
      setIsLoading(false);
      setIsFetched(true);
    }
  };

  const fetchWatchlistById = async (id: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await watchlistService.getWatchListById(id);
      if (response.isSuccess && response.data) {
        setSelectedWatchlist(response.data);
        setSelectedWatchlistId(response.data.id);
        await persistSelectedWatchlistId(response.data.id);
      } else {
        setError(response.message || 'Không thể tải watchlist');
      }
    } catch (err) {
      setError('Đã xảy ra lỗi khi tải watchlist');
      console.error('Error fetching watchlist:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const createWatchlist = async (data: CreateWatchListRequest): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await watchlistService.createWatchList(data);
      if (response.isSuccess) {
        await fetchWatchlists(); // Refresh list
        return true;
      } else {
        setActionError(response.message || 'Không thể tạo watchlist');
        return false;
      }
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi tạo watchlist');
      console.error('Error creating watchlist:', err);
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
        await fetchWatchlists(); // Refresh list
        if (selectedWatchlist?.id === data.id && response.data) {
          setSelectedWatchlist(response.data); // Update selected if it's the same
        }
        return true;
      } else {
        setActionError(response.message || 'Không thể cập nhật watchlist');
        return false;
      }
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi cập nhật watchlist');
      console.error('Error updating watchlist:', err);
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
        await fetchWatchlists(); // Refresh list
        if (selectedWatchlist?.id === id) {
          setSelectedWatchlist(null); // Clear selected if deleted
        }
        return true;
      } else {
        setActionError(response.message || 'Không thể xóa watchlist');
        return false;
      }
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi xóa watchlist');
      console.error('Error deleting watchlist:', err);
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
        await fetchWatchlists(); // Refresh list
        if (selectedWatchlist?.id === watchlistId && response.data) {
          setSelectedWatchlist(response.data);
        }
        return true;
      } else {
        setActionError(response.message || 'Không thể thêm mã vào watchlist');
        return false;
      }
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi thêm mã vào watchlist');
      console.error('Error adding ticker:', err);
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
        await fetchWatchlists(); // Refresh list
        if (selectedWatchlist?.id === watchlistId && response.data) {
          setSelectedWatchlist(response.data);
        }
        return true;
      } else {
        setActionError(response.message || 'Không thể xóa mã khỏi watchlist');
        return false;
      }
    } catch (err) {
      setActionError('Đã xảy ra lỗi khi xóa mã khỏi watchlist');
      console.error('Error removing ticker:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const clearSelectedWatchlist = () => {
    setSelectedWatchlist(null);
    setSelectedWatchlistId(null);
    void persistSelectedWatchlistId(null);
  };

  const clearActionError = () => setActionError(null);

  const selectWatchlist = async (id: number): Promise<void> => {
    await fetchWatchlistById(id);
  };

  const value: WatchlistContextType = {
    watchlists,
    isLoading,
    isFetched,
    error,
    actionError,
    clearActionError,
    selectedWatchlist,
    selectedWatchlistId,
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

  return (
    <WatchlistContext.Provider value={value}>
      {children}
    </WatchlistContext.Provider>
  );
};

export const useWatchlist = (): WatchlistContextType => {
  const context = useContext(WatchlistContext);
  if (context === undefined) {
    throw new Error('useWatchlist must be used within a WatchlistProvider');
  }
  return context;
};
