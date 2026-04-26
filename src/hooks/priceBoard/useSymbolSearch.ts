/**
 * useSymbolSearch — Debounced symbol/ticker search.
 *
 * The hook owns:
 *  - The current input text (`query`, `setQuery`)
 *  - A debounced API call to `symbolService.searchSymbols`
 *  - Result state and a loading flag
 *  - A `clear()` helper that resets both query and results
 */

import { useEffect, useState, useCallback } from 'react';
import { symbolService } from '@/services/rest';
import { useDebounce } from '@/hooks/shared';

export interface SymbolSearchResult {
  ticker: string;
  viCompanyName?: string;
}

interface UseSymbolSearchOptions {
  /** Debounce delay in ms. Defaults to 400ms. */
  delayMs?: number;
  /** Page size for the search request. Defaults to 10. */
  pageSize?: number;
}

interface UseSymbolSearchResult {
  query: string;
  setQuery: (value: string) => void;
  results: SymbolSearchResult[];
  isSearching: boolean;
  clear: () => void;
}

export function useSymbolSearch({
  delayMs = 400,
  pageSize = 10,
}: UseSymbolSearchOptions = {}): UseSymbolSearchResult {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SymbolSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const debouncedQuery = useDebounce(query, delayMs);

  useEffect(() => {
    const term = debouncedQuery.trim();
    if (!term) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    symbolService
      .searchSymbols({ searchTerm: term, isTickerOnly: false, pageIndex: 1, pageSize })
      .then((res) => {
        if (cancelled) return;
        setResults(res.isSuccess && res.data ? res.data.items : []);
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, pageSize]);

  const clear = useCallback(() => {
    setQuery('');
    setResults([]);
  }, []);

  return { query, setQuery, results, isSearching, clear };
}
