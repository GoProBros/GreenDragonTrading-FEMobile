/**
 * Watchlist Context
 * Thin provider — wires useWatchlistApi into React context.
 */

import React, { createContext, useContext } from 'react';
import { useAuth } from '@/context/global/AuthContext';
import { useWatchlistApi } from '@/hooks/priceBoard';
import type { UseWatchlistApiReturn } from '@/hooks/priceBoard';

type WatchlistContextType = UseWatchlistApiReturn;

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

export const WatchlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const api = useWatchlistApi({ isAuthenticated, userId: user?.id });

  return (
    <WatchlistContext.Provider value={api}>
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
