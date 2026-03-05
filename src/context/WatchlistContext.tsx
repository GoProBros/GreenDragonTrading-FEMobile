/**
 * Watchlist Context
 * Manages watchlist state across the app
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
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
  error: string | null;
  selectedWatchlist: WatchListDto | null;
  
  // Actions
  fetchWatchlists: () => Promise<void>;
  fetchWatchlistById: (id: number) => Promise<void>;
  createWatchlist: (data: CreateWatchListRequest) => Promise<boolean>;
  updateWatchlist: (data: UpdateWatchListRequest) => Promise<boolean>;
  deleteWatchlist: (id: number) => Promise<boolean>;
  addTickerToWatchlist: (watchlistId: number, ticker: string) => Promise<boolean>;
  removeTickerFromWatchlist: (watchlistId: number, ticker: string) => Promise<boolean>;
  clearSelectedWatchlist: () => void;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

export const WatchlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [watchlists, setWatchlists] = useState<WatchListListItemDto[]>([]);
  const [selectedWatchlist, setSelectedWatchlist] = useState<WatchListDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch watchlists on mount if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchWatchlists();
    } else {
      // Clear watchlists if not authenticated
      setWatchlists([]);
      setSelectedWatchlist(null);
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
        setWatchlists(response.data);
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
    }
  };

  const fetchWatchlistById = async (id: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await watchlistService.getWatchListById(id);
      if (response.isSuccess && response.data) {
        setSelectedWatchlist(response.data);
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
    setError(null);
    try {
      const response = await watchlistService.createWatchList(data);
      if (response.isSuccess) {
        await fetchWatchlists(); // Refresh list
        return true;
      } else {
        setError(response.message || 'Không thể tạo watchlist');
        return false;
      }
    } catch (err) {
      setError('Đã xảy ra lỗi khi tạo watchlist');
      console.error('Error creating watchlist:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const updateWatchlist = async (data: UpdateWatchListRequest): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await watchlistService.updateWatchList(data);
      if (response.isSuccess) {
        await fetchWatchlists(); // Refresh list
        if (selectedWatchlist?.id === data.id && response.data) {
          setSelectedWatchlist(response.data); // Update selected if it's the same
        }
        return true;
      } else {
        setError(response.message || 'Không thể cập nhật watchlist');
        return false;
      }
    } catch (err) {
      setError('Đã xảy ra lỗi khi cập nhật watchlist');
      console.error('Error updating watchlist:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const deleteWatchlist = async (id: number): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await watchlistService.deleteWatchList(id);
      if (response.isSuccess) {
        await fetchWatchlists(); // Refresh list
        if (selectedWatchlist?.id === id) {
          setSelectedWatchlist(null); // Clear selected if deleted
        }
        return true;
      } else {
        setError(response.message || 'Không thể xóa watchlist');
        return false;
      }
    } catch (err) {
      setError('Đã xảy ra lỗi khi xóa watchlist');
      console.error('Error deleting watchlist:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const addTickerToWatchlist = async (watchlistId: number, ticker: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await watchlistService.addTickerToWatchList(watchlistId, ticker);
      if (response.isSuccess) {
        await fetchWatchlists(); // Refresh list
        if (selectedWatchlist?.id === watchlistId && response.data) {
          setSelectedWatchlist(response.data);
        }
        return true;
      } else {
        setError(response.message || 'Không thể thêm mã vào watchlist');
        return false;
      }
    } catch (err) {
      setError('Đã xảy ra lỗi khi thêm mã vào watchlist');
      console.error('Error adding ticker:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const removeTickerFromWatchlist = async (watchlistId: number, ticker: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await watchlistService.removeTickerFromWatchList(watchlistId, ticker);
      if (response.isSuccess) {
        await fetchWatchlists(); // Refresh list
        if (selectedWatchlist?.id === watchlistId && response.data) {
          setSelectedWatchlist(response.data);
        }
        return true;
      } else {
        setError(response.message || 'Không thể xóa mã khỏi watchlist');
        return false;
      }
    } catch (err) {
      setError('Đã xảy ra lỗi khi xóa mã khỏi watchlist');
      console.error('Error removing ticker:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const clearSelectedWatchlist = () => {
    setSelectedWatchlist(null);
  };

  const value: WatchlistContextType = {
    watchlists,
    isLoading,
    error,
    selectedWatchlist,
    fetchWatchlists,
    fetchWatchlistById,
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
