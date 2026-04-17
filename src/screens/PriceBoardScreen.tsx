/**
 * PriceBoardScreen - Trang Bảng Giá
 * Hiển thị danh sách cổ phiếu với giá và biến động
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  FlatList,
  TextInput,
  Animated,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Keyboard,
  type ViewToken,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stock, Neutral, Primary, Semantic } from '@/constants';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useWatchlist, useMarketDataActions, useLanguage } from '@/context';
import { useTheme } from '@/context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderInsets } from '@/hooks/useHeaderInsets';
import { AddTickerModal } from '@/components/modals/AddTickerModal';
import { useDebounce } from '@/hooks/useDebounce';
import { fetchAllMarketIndices, fetchLiveIndices, type MarketIndexInfo } from '@/services/indexService';
import symbolService from '@/services/symbolService';
import marketDataService from '@/services/marketDataService';
import type { LiveIndexData, MarketSymbolDto } from '@/types/marketData';
import { SessionInfoModule } from '@/components/modules/SessionInfoModule';
import { HeatmapModule } from '@/components/modules/HeatmapModule';
import { OrderMatchingModule } from '@/components/modules/OrderMatchingModule';
import { GlobalStockChartModule } from '@/components/modules/GlobalStockChartModule';
import { VNStockChartModule } from '@/components/modules/VNStockChartModule';
import { NewsModule } from '@/components/modules/NewsModule';

interface StockData {
  id: string;
  symbol: string;
  price: number;
  change: number;
  totalVolume: number;
  changePercent: number;
}

const MOCK_STOCKS: StockData[] = [
  { id: '1', symbol: 'VND', price: 18.50, change: 0.05, totalVolume: 10447600, changePercent: 0.27 },
  { id: '2', symbol: 'CTR', price: 96.70, change: 0.70, totalVolume: 613000, changePercent: 0.73 },
  { id: '3', symbol: 'HAH', price: 56.50, change: 0.30, totalVolume: 1262300, changePercent: 0.53 },
  { id: '4', symbol: 'SSI', price: 31.15, change: 0, totalVolume: 18979800, changePercent: 0 },
  { id: '5', symbol: 'FPT', price: 104.50, change: -1.60, totalVolume: 10833200, changePercent: -1.51 },
  { id: '6', symbol: 'MSN', price: 84.00, change: -0.10, totalVolume: 10777800, changePercent: -0.12 },
  { id: '7', symbol: 'VIC', price: 140.50, change: 0, totalVolume: 6881400, changePercent: 0 },
  { id: '8', symbol: 'HPG', price: 25.80, change: 0.15, totalVolume: 8543200, changePercent: 0.58 },
  { id: '9', symbol: 'VCB', price: 89.50, change: -0.50, totalVolume: 5432100, changePercent: -0.56 },
  { id: '10', symbol: 'TCB', price: 45.20, change: 0.80, totalVolume: 9876500, changePercent: 1.80 },
  
];

type MarketFilter = 'HOSE' | 'VN30' | 'HNX' | 'HNX30' | 'UPCOM';

const MARKET_FILTERS: { key: MarketFilter; label: string }[] = [
  { key: 'HOSE', label: 'HOSE' },
  { key: 'VN30', label: 'VN30' },
  { key: 'HNX', label: 'HNX' },
  { key: 'HNX30', label: 'HNX30' },
  { key: 'UPCOM', label: 'UPCOM' },
];

const MARKET_TICKERS_BATCH_SIZE = 30;
const MARKET_SUBSCRIPTION_MIN_COUNT = 15;
const MARKET_VIEWPORT_SUBSCRIBE_BUFFER = 5;

/* ─── Shared price-color helper (module-level, stable reference) ─── */
function calcPriceColor(data: MarketSymbolDto | undefined): string {
  if (!data) return Neutral.gray400;
  const p = data.lastPrice;
  if (!p) return Neutral.gray400;
  if (data.ceilingPrice && p >= data.ceilingPrice) return Stock.ceiling;
  if (data.floorPrice && p <= data.floorPrice) return Stock.floor;
  if (data.referencePrice) {
    if (p > data.referencePrice) return Stock.increase;
    if (p < data.referencePrice) return Stock.decrease;
    return Stock.reference;
  }
  return Stock.reference;
}

/* ─── MarketTickerRow ─── */
interface MarketTickerRowProps {
  ticker: string;
  onPress: (ticker: string) => void;
}

const MarketTickerRow = React.memo(({ ticker, onPress }: MarketTickerRowProps) => {
  const { colors } = useTheme();
  const [data, setData] = useState<MarketSymbolDto | undefined>(
    () => marketDataService.getSymbolSnapshot(ticker)
  );
  const flashUpAnim = useRef(new Animated.Value(0)).current;
  const flashDownAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setData(marketDataService.getSymbolSnapshot(ticker));
    let prev: number | undefined;
    return marketDataService.onTickerData(ticker, (next) => {
      setData(next);
      if (prev !== undefined && next?.lastPrice !== undefined) {
        const targetAnim = next.lastPrice > prev ? flashUpAnim : flashDownAnim;
        Animated.sequence([
          Animated.timing(targetAnim, { toValue: 0.25, duration: 60, useNativeDriver: true }),
          Animated.timing(targetAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]).start();
      }
      prev = next?.lastPrice;
    });
  }, [ticker, flashUpAnim, flashDownAnim]);

  const priceColor = calcPriceColor(data);
  const priceText = data?.lastPrice ? (data.lastPrice / 1000).toFixed(2) : '--';
  const change = data?.change ?? 0;
  const changeText = data
    ? change === 0 ? '-' : change > 0 ? `+${(change / 1000).toFixed(2)}` : (change / 1000).toFixed(2)
    : '--';
  const totalVol = data?.totalVol ?? 0;
  const volText = totalVol >= 1000000
    ? `${(totalVol / 1000000).toFixed(2)}Tr`
    : totalVol >= 1000
      ? `${(totalVol / 1000).toFixed(0)}N`
      : totalVol > 0 ? totalVol.toLocaleString() : '--';

  return (
    <TouchableOpacity
      style={{ borderBottomWidth: 1, borderBottomColor: colors.borderFaint, overflow: 'hidden' }}
      onPress={() => onPress(ticker)}
      activeOpacity={0.7}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: Stock.increase,
          opacity: flashUpAnim,
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: Stock.decrease,
          opacity: flashDownAnim,
        }}
      />
      <View className="flex-row items-center px-4 py-3.5">
        <Text className="flex-1 text-[14px] font-bold" style={{ color: priceColor }}>{ticker}</Text>
        <Text className="flex-1 text-[14px] font-semibold text-right" style={{ color: priceColor }}>{priceText}</Text>
        <Text className="flex-1 text-[13px] font-semibold text-center" style={{ color: priceColor }}>{changeText}</Text>
        <Text className="flex-[1.2] text-[13px] text-right" style={{ color: colors.textMuted }}>{volText}</Text>
      </View>
    </TouchableOpacity>
  );
});



/* ─── WatchlistTickerRow ─── */
interface WatchlistTickerRowProps {
  ticker: string;
  onPress: (ticker: string) => void;
  onRemove: (ticker: string) => void;
}

const WatchlistTickerRow = React.memo(({ ticker, onPress, onRemove }: WatchlistTickerRowProps) => {
  const { colors } = useTheme();
  const [data, setData] = useState<MarketSymbolDto | undefined>(
    () => marketDataService.getSymbolSnapshot(ticker)
  );
  const flashUpAnim = useRef(new Animated.Value(0)).current;
  const flashDownAnim = useRef(new Animated.Value(0)).current;
  const prevPriceRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const snapshot = marketDataService.getSymbolSnapshot(ticker);
    setData(snapshot);
    prevPriceRef.current = snapshot?.lastPrice;

    return marketDataService.onTickerData(ticker, (newData) => {
      const prev = prevPriceRef.current;
      const next = newData.lastPrice;
      if (prev !== undefined && next !== prev) {
        const targetAnim = next > prev ? flashUpAnim : flashDownAnim;
        Animated.sequence([
          Animated.timing(targetAnim, { toValue: 0.25, duration: 60, useNativeDriver: true }),
          Animated.timing(targetAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]).start();
      }
      prevPriceRef.current = next;
      setData(newData);
    });
  }, [ticker, flashUpAnim, flashDownAnim]);

  const priceColor = calcPriceColor(data);
  const priceText = data?.lastPrice ? (data.lastPrice / 1000).toFixed(2) : '--';
  const change = data?.change ?? 0;
  const changeText = data
    ? change === 0 ? '-' : change > 0 ? `+${(change / 1000).toFixed(2)}` : (change / 1000).toFixed(2)
    : '--';
  const totalVol = data?.totalVol ?? 0;
  const volText = totalVol >= 1000000
    ? `${(totalVol / 1000000).toFixed(2)}Tr`
    : totalVol >= 1000
      ? `${(totalVol / 1000).toFixed(0)}N`
      : totalVol > 0 ? totalVol.toLocaleString() : '--';

  return (
    <TouchableOpacity
      style={{ borderBottomWidth: 1, borderBottomColor: colors.borderFaint, overflow: 'hidden' }}
      onPress={() => onPress(ticker)}
      activeOpacity={0.7}
    >
      {/* Flash overlays */}
      <Animated.View
        pointerEvents="none"
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: Stock.increase,
          opacity: flashUpAnim,
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: Stock.decrease,
          opacity: flashDownAnim,
        }}
      />
      <View className="flex-row items-center px-4 py-3.5">
        <Text className="flex-1 text-[14px] font-bold" style={{ color: priceColor }}>{ticker}</Text>
        <Text className="flex-1 text-[14px] font-semibold text-right" style={{ color: priceColor }}>{priceText}</Text>
        <Text className="flex-1 text-[13px] font-semibold text-center" style={{ color: priceColor }}>{changeText}</Text>
        <Text className="flex-[1.2] text-[13px] text-right" style={{ color: colors.textMuted }}>{volText}</Text>
        <TouchableOpacity
          className="w-[30px] items-center justify-center ml-2"
          onPress={(e) => { e.stopPropagation(); onRemove(ticker); }}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path d="M6 18L18 6M6 6l12 12" stroke={Semantic.danger} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
});

function normalizeIndexCode(rawCode: string | undefined): string {
  const code = (rawCode || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return '';

  if (code === 'VN-INDEX') return 'VNINDEX';
  if (code === 'HNX-INDEX') return 'HNXINDEX';
  if (code === 'UPCOM' || code === 'UPCOMINDEX') return 'HNXUPCOMINDEX';

  return code;
}

/** Format totalMatchVal (VND) → e.g. "28.92K Tỷ" or "856.3 Tỷ" */
function formatIndexVal(val: number): string {
  const ty = val / 1e9; // convert to tỷ
  if (ty >= 1000) {
    return `${(ty / 1000).toFixed(2)}K Tỷ`;
  }
  return `${ty.toFixed(1)} Tỷ`;
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export const PriceBoardScreen: React.FC = () => {
  const { colors } = useTheme();
  const { strings } = useLanguage();
  const insets = useSafeAreaInsets();
  const headerTop = useHeaderInsets();
  const tabBarHeight = useBottomTabBarHeight();
  // Dynamic bottom padding accounting for custom absolute tab bar
  const listPaddingBottom = tabBarHeight + insets.bottom + 16;
  const tabs = [
    strings.priceBoard.tabWatchlist,
    strings.priceBoard.tabMarket,
    strings.priceBoard.tabOverview,
    strings.priceBoard.tabChart,
    strings.priceBoard.tabNews,
  ];
  const navigation = useNavigation<StackNavigationProp<any>>();
  const { 
    watchlists,
    isLoading: watchlistLoading,
    isFetched: watchlistFetched,
    error: watchlistError,
    actionError: watchlistActionError,
    clearActionError: clearWatchlistActionError,
    selectedWatchlist,
    selectedWatchlistId,
    selectWatchlist,
    fetchWatchlists,
    fetchWatchlistById,
    createWatchlist,
    deleteWatchlist,
    addTickerToWatchlist,
    removeTickerFromWatchlist,
    clearSelectedWatchlist,
  } = useWatchlist();

  // Show alert for CRUD operation errors (create/update/delete)
  // — handled via custom modal below, no useEffect needed

  const { subscribeToSymbols, unsubscribeFromSymbols, isConnected } = useMarketDataActions();
  
  const [activeTab, setActiveTab] = useState(0);
  const [indexList, setIndexList] = useState<MarketIndexInfo[]>([]);
  const [indexData, setIndexData] = useState<Map<string, LiveIndexData>>(new Map());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchResults, setSearchResults] = useState<{ ticker: string; viCompanyName?: string }[]>([]);
  const [isSearchingSymbols, setIsSearchingSymbols] = useState(false);
  const debouncedSearchQuery = useDebounce(searchQuery, 400);
  const [showWatchlistPicker, setShowWatchlistPicker] = useState(false);
  const [showCreateWatchlist, setShowCreateWatchlist] = useState(false);
  const [showAddTickerModal, setShowAddTickerModal] = useState(false);
  const [newWatchlistName, setNewWatchlistName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const [isIndexLoading, setIsIndexLoading] = useState(true);
  const [marketFilter, setMarketFilter] = useState<MarketFilter>('HOSE');
  const [effectiveMarketFilter, setEffectiveMarketFilter] = useState<MarketFilter>('HOSE');
  const [marketTickers, setMarketTickers] = useState<string[]>([]);
  const [visibleTickerCount, setVisibleTickerCount] = useState(MARKET_TICKERS_BATCH_SIZE);
  const [visibleMarketTickers, setVisibleMarketTickers] = useState<string[]>([]);
  const [isMarketLoading, setIsMarketLoading] = useState(false);
  const [marketReloadVersion, setMarketReloadVersion] = useState(0);
  const subscribedMarketTickersRef = useRef<string[]>([]);
  const marketTickerCacheRef = useRef<Partial<Record<MarketFilter, string[]>>>({});
  const marketViewabilityConfigRef = useRef({ itemVisiblePercentThreshold: 60 });
  const onMarketViewableItemsChangedRef = useRef(
    ({ viewableItems }: { viewableItems: ViewToken<string>[] }) => {
      const tickers = viewableItems
        .map((item) => item.item)
        .filter((ticker): ticker is string => typeof ticker === 'string');

      setVisibleMarketTickers((prev) => (areStringArraysEqual(prev, tickers) ? prev : tickers));
    }
  );
  const indexMountedRef = useRef(true);

  const displayedMarketTickers = useMemo(
    () => marketTickers.slice(0, visibleTickerCount),
    [marketTickers, visibleTickerCount]
  );

  const subscriptionTargetTickers = useMemo(() => {
    if (displayedMarketTickers.length === 0) return [];

    if (visibleMarketTickers.length === 0) {
      return displayedMarketTickers.slice(0, MARKET_SUBSCRIPTION_MIN_COUNT);
    }

    const visibleIndexList = visibleMarketTickers
      .map((ticker) => displayedMarketTickers.indexOf(ticker))
      .filter((index) => index >= 0);

    if (visibleIndexList.length === 0) {
      return displayedMarketTickers.slice(0, MARKET_SUBSCRIPTION_MIN_COUNT);
    }

    const minIndex = Math.min(...visibleIndexList);
    const maxIndex = Math.max(...visibleIndexList);

    const start = Math.max(0, minIndex - MARKET_VIEWPORT_SUBSCRIBE_BUFFER);
    const end = Math.min(displayedMarketTickers.length, maxIndex + MARKET_VIEWPORT_SUBSCRIBE_BUFFER + 1);

    return displayedMarketTickers.slice(start, end);
  }, [displayedMarketTickers, visibleMarketTickers]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setEffectiveMarketFilter(marketFilter);
    }, 140);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [marketFilter]);

  const loadInitialIndices = useCallback(async () => {
    try {
      setIsIndexLoading(true);

      // Step 1: fetch all indices from DB
      const allIndices = await fetchAllMarketIndices().catch((err: unknown) => {
        console.warn('[Index] fetchAllMarketIndices failed:', err instanceof Error ? err.message : String(err));
        return [] as MarketIndexInfo[];
      });

      if (!indexMountedRef.current) return;
      setIndexList(allIndices);

      const codes = allIndices.map(i => i.code);
      if (codes.length === 0) return;

      // Step 2: fetch live snapshots for those codes
      const snapshots = await fetchLiveIndices(codes).catch((err: unknown) => {
        console.warn('[Index] fetchLiveIndices failed:', err instanceof Error ? err.message : String(err));
        return [] as LiveIndexData[];
      });

      if (!indexMountedRef.current) return;

      const dataMap = new Map<string, LiveIndexData>();
      snapshots.forEach(item => {
        const code = normalizeIndexCode(item.code);
        if (code) dataMap.set(code, { ...item, code });
      });
      setIndexData(dataMap);
    } finally {
      if (indexMountedRef.current) setIsIndexLoading(false);
    }
  }, []);

  const handleManualRefresh = useCallback(async () => {
    if (isManualRefreshing) return;
    setIsManualRefreshing(true);

    try {
      const tasks: Promise<void>[] = [loadInitialIndices()];

      if (activeTab === 0 && selectedWatchlistId) {
        tasks.push(fetchWatchlistById(selectedWatchlistId));
      }

      if (activeTab === 1) {
        delete marketTickerCacheRef.current[effectiveMarketFilter];
        setMarketReloadVersion((prev) => prev + 1);
      }

      await Promise.all(tasks);
    } finally {
      setIsManualRefreshing(false);
    }
  }, [
    isManualRefreshing,
    loadInitialIndices,
    activeTab,
    selectedWatchlistId,
    fetchWatchlistById,
    effectiveMarketFilter,
  ]);

  // Web-like flow: initial REST load, then periodic retry when empty
  useEffect(() => {
    indexMountedRef.current = true;
    loadInitialIndices();
    return () => {
      indexMountedRef.current = false;
    };
  }, [loadInitialIndices]);

  useEffect(() => {
    if (indexData.size > 0) return;
    const retryId = setInterval(() => {
      if (indexMountedRef.current && indexData.size === 0) {
        loadInitialIndices();
      }
    }, 15000);

    return () => clearInterval(retryId);
  }, [indexData.size, loadInitialIndices]);

  // SignalR subscription — runs after indexList is populated
  useEffect(() => {
    if (indexList.length === 0) return;

    const codes = indexList.map(i => i.code);
    marketDataService.subscribeToIndices(codes).catch(err => {
      console.error('[Index] subscribeToIndices failed:', err);
    });

    const unsub = marketDataService.onIndexDataReceived((update: LiveIndexData) => {
      const code = normalizeIndexCode(update.code);
      if (!code) return;
      setIndexData(prev => {
        const next = new Map(prev);
        next.set(code, { ...update, code });
        return next;
      });
    });

    return () => {
      marketDataService.unsubscribeFromIndices(codes).catch(() => {});
      unsub();
    };
  }, [indexList]);

  // Clear market subscriptions when filter changes (before loading new tickers)
  useEffect(() => {
    if (activeTab !== 1) return;
    if (subscribedMarketTickersRef.current.length > 0) {
      unsubscribeFromSymbols(subscribedMarketTickersRef.current);
      subscribedMarketTickersRef.current = [];
    }
    setVisibleMarketTickers([]);
  }, [effectiveMarketFilter]);

  // Load market tickers when tab=1 or effective filter changes
  useEffect(() => {
    if (activeTab !== 1) return;

    let cancelled = false;

    const applyMarketTickers = (tickers: string[]) => {
      if (cancelled) return;
      setMarketTickers(tickers);
      setVisibleTickerCount(MARKET_TICKERS_BATCH_SIZE);
      setVisibleMarketTickers([]);
    };

    const load = async () => {
      const cachedTickers = marketTickerCacheRef.current[effectiveMarketFilter];
      if (cachedTickers) {
        applyMarketTickers(cachedTickers);
        setIsMarketLoading(false);
        return;
      }

      setIsMarketLoading(true);
      try {
        let tickers: string[] = [];
        if (effectiveMarketFilter === 'VN30' || effectiveMarketFilter === 'HNX30') {
          tickers = await symbolService.getIndexConstituents(effectiveMarketFilter);
        } else {
          const exchangeMap: Record<string, 'HSX' | 'HNX' | 'UPCOM'> = {
            HOSE: 'HSX', HNX: 'HNX', UPCOM: 'UPCOM',
          };
          tickers = await symbolService.getTickersByExchange(exchangeMap[effectiveMarketFilter] as 'HSX' | 'HNX' | 'UPCOM');
        }

        marketTickerCacheRef.current[effectiveMarketFilter] = tickers;
        applyMarketTickers(tickers);
      } catch (err) {
        console.warn('[Market] load tickers failed:', err);
      } finally {
        if (!cancelled) setIsMarketLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [activeTab, effectiveMarketFilter, marketReloadVersion]);

  // Subscribe only to viewport-relevant tickers; unsubscribe from those that leave the window
  useEffect(() => {
    if (activeTab !== 1) return;

    const prev = new Set(subscribedMarketTickersRef.current.map(t => t.toUpperCase()));
    const next = new Set(subscriptionTargetTickers.map(t => t.toUpperCase()));

    const toSubscribe = Array.from(next).filter(t => !prev.has(t));
    const toUnsubscribe = Array.from(prev).filter(t => !next.has(t));

    if (toUnsubscribe.length > 0) {
      unsubscribeFromSymbols(toUnsubscribe);
    }
    if (toSubscribe.length > 0) {
      subscribeToSymbols(toSubscribe);
    }

    subscribedMarketTickersRef.current = Array.from(next);
  }, [activeTab, subscriptionTargetTickers, subscribeToSymbols, unsubscribeFromSymbols]);

  // Cleanup market subscriptions when leaving tab 1
  useEffect(() => {
    if (activeTab !== 1 && subscribedMarketTickersRef.current.length > 0) {
      unsubscribeFromSymbols(subscribedMarketTickersRef.current);
      subscribedMarketTickersRef.current = [];
    }
  }, [activeTab]);

  const handleLoadMoreMarketTickers = useCallback(() => {
    if (visibleTickerCount >= marketTickers.length) return;
    setVisibleTickerCount(prev => Math.min(prev + MARKET_TICKERS_BATCH_SIZE, marketTickers.length));
  }, [marketTickers.length, visibleTickerCount]);

  // Subscribe to SignalR when selected watchlist tickers change.
  // Individual WatchlistTickerRow components handle their own onTickerData callbacks.
  // No isConnected guard — let subscribeToSymbols handle connectivity internally.
  useEffect(() => {
    if (!selectedWatchlist?.tickers?.length) return;

    const tickers = selectedWatchlist.tickers.map(t => t.toUpperCase());
    subscribeToSymbols(tickers);

    return () => {
      unsubscribeFromSymbols(tickers);
    };
  }, [selectedWatchlist?.tickers, subscribeToSymbols, unsubscribeFromSymbols]);

  // Fetch symbol search results when debounced query changes
  useEffect(() => {
    if (!debouncedSearchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    let cancelled = false;
    setIsSearchingSymbols(true);
    symbolService
      .searchSymbols({ searchTerm: debouncedSearchQuery.trim(), isTickerOnly: false, pageIndex: 1, pageSize: 10 })
      .then((res) => {
        if (cancelled) return;
        if (res.isSuccess && res.data) {
          setSearchResults(res.data.items);
        } else {
          setSearchResults([]);
        }
      })
      .catch(() => { if (!cancelled) setSearchResults([]); })
      .finally(() => { if (!cancelled) setIsSearchingSymbols(false); });
    return () => { cancelled = true; };
  }, [debouncedSearchQuery]);

  const handleSelectSearchResult = useCallback((ticker: string) => {
    setSearchQuery('');
    setSearchFocused(false);
    Keyboard.dismiss();
    navigation.getParent()?.navigate('StockDetail' as never, { ticker } as never);
  }, [navigation]);

  const handleSelectWatchlist = (id: number) => {
    void selectWatchlist(id);
    setShowWatchlistPicker(false);
  };

  const handleCreateWatchlist = async () => {
    if (!newWatchlistName.trim()) return;
    
    setIsCreating(true);
    const success = await createWatchlist({
      name: newWatchlistName.trim(),
      tickers: [],
    });
    setIsCreating(false);
    
    if (success) {
      setNewWatchlistName('');
      setShowCreateWatchlist(false);
    }
  };

  const handleDeleteWatchlist = async (id: number) => {
    await deleteWatchlist(id);
    if (selectedWatchlistId === id) {
      clearSelectedWatchlist();
    }
  };

  const handleAddTickerToWatchlist = async (ticker: string): Promise<boolean> => {
    if (!selectedWatchlistId) {
      console.error('No watchlist selected');
      return false;
    }

    const success = await addTickerToWatchlist(selectedWatchlistId, ticker);
    if (success) {
      // Refresh the selected watchlist to show new ticker
      await fetchWatchlistById(selectedWatchlistId);
    }
    return success;
  };

  const handleRemoveTickerFromWatchlist = useCallback(async (ticker: string) => {
    if (!selectedWatchlistId) return;

    const success = await removeTickerFromWatchlist(selectedWatchlistId, ticker);
    if (success) {
      await fetchWatchlistById(selectedWatchlistId);
    }
  }, [selectedWatchlistId, removeTickerFromWatchlist, fetchWatchlistById]);

  const formatPrice = (num: number) => {
    // Giá VN tính theo đồng, chia 1000 để hiển thị dạng nghìn đồng
    const val = num / 1000;
    return val.toFixed(2);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      const formatted = (num / 1000000).toFixed(2);
      return `${formatted}M`;
    } else if (num >= 1000) {
      const formatted = (num / 1000).toFixed(2);
      return `${parseFloat(formatted).toFixed(2)}K`;
    }
    return num.toFixed(2);
  };

  const formatVolume = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(2).replace(/\.?0+$/, '')} Triệu`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(2).replace(/\.?0+$/, '')} Nghìn`;
    }
    return num.toString();
  };

  const getChangeColor = (change: number) => {
    if (change > 0) return Stock.increase;
    if (change < 0) return Stock.decrease;
    return Stock.reference;
  };

  const handleMarketItemPress = useCallback((ticker: string) => {
    navigation.getParent()?.navigate('StockDetail' as never, { ticker } as never);
  }, [navigation]);

  const renderMarketItem = useCallback(({ item: ticker }: { item: string }) => (
    <MarketTickerRow ticker={ticker} onPress={handleMarketItemPress} />
  ), [handleMarketItemPress]);

  const handleWatchlistPress = useCallback((ticker: string) => {
    navigation.getParent()?.navigate('StockDetail' as never, { ticker } as never);
  }, [navigation]);

  const renderWatchlistItem = useCallback(({ item: ticker }: { item: string }) => (
    <WatchlistTickerRow
      ticker={ticker}
      onPress={handleWatchlistPress}
      onRemove={handleRemoveTickerFromWatchlist}
    />
  ), [handleWatchlistPress, handleRemoveTickerFromWatchlist]);

  return (
    <>
      <StatusBar barStyle={colors.statusBarStyle as any} backgroundColor={colors.statusBarBg} translucent={false} />
      <View className="flex-1" style={{ backgroundColor: colors.bgScreen }}>
        <LinearGradient
          colors={colors.gradientScreen as any}
          className="flex-1"
        >
          {/* Top Action Bar with Search */}
          <View className="px-4 pb-2" style={{ paddingTop: headerTop, zIndex: 999, elevation: 999 }}>
            {/* Search Bar */}
            <View
              className="flex-row items-center rounded-xl px-4 py-2.5 mb-3"
              style={{
                backgroundColor: colors.bgSubtle,
                borderWidth: searchFocused ? 2 : 1,
                borderColor: searchFocused ? Primary[400] : colors.borderSubtle,
              }}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={{ marginRight: 10 }}>
                <Circle cx="11" cy="11" r="8" stroke={searchFocused ? Primary[400] : Neutral.gray400} strokeWidth="2" />
                <Path
                  d="M21 21l-4.35-4.35"
                  stroke={searchFocused ? Primary[400] : Neutral.gray400}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </Svg>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder={strings.priceBoard.searchPlaceholder}
                placeholderTextColor={colors.textPlaceholder}
                className="flex-1 text-[15px]"
                style={{ color: colors.textPrimary, fontSize: 15 }}
              />
              {isSearchingSymbols ? (
                <ActivityIndicator size="small" color={Primary[400]} style={{ marginLeft: 8 }} />
              ) : searchQuery.length > 0 ? (
                <TouchableOpacity onPress={() => { setSearchQuery(''); setSearchResults([]); }} className="ml-2">
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M18 6L6 18M6 6l12 12"
                      stroke={Neutral.gray400}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </Svg>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Search Results — inline panel, appears below search bar */}
            {(searchResults.length > 0 || isSearchingSymbols) && searchQuery.trim().length > 0 && (
              <View
                style={{
                  backgroundColor: colors.bgElevated ?? '#1e1e2e',
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                  maxHeight: 300,
                  overflow: 'hidden',
                  marginBottom: 8,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 6,
                  elevation: 8,
                }}
              >
                {isSearchingSymbols && searchResults.length === 0 ? (
                  <View style={{ padding: 20, alignItems: 'center' }}>
                    <ActivityIndicator size="small" color={Primary[400]} />
                  </View>
                ) : (
                  <ScrollView keyboardShouldPersistTaps="always" nestedScrollEnabled showsVerticalScrollIndicator={false}>
                    {searchResults.map((item, idx) => (
                      <TouchableOpacity
                        key={`${item.ticker}-${idx}`}
                        onPress={() => handleSelectSearchResult(item.ticker)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingHorizontal: 16,
                          paddingVertical: 14,
                          borderBottomWidth: idx < searchResults.length - 1 ? 1 : 0,
                          borderBottomColor: colors.borderFaint,
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={{ width: 72, fontSize: 14, fontWeight: '700', color: Primary[400] }}>{item.ticker}</Text>
                        <Text style={{ flex: 1, fontSize: 13, color: colors.textMuted }} numberOfLines={1}>{item.viCompanyName}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </View>
            )}

            {/* Action Icons Row — hidden while search panel is open */}
            {!(searchQuery.trim().length > 0 && (searchResults.length > 0 || isSearchingSymbols)) && (
            <View className="flex-row justify-between items-center">
              <TouchableOpacity
                className="w-10 h-10 items-center justify-center"
                onPress={handleManualRefresh}
                disabled={isManualRefreshing}
              >
                {isManualRefreshing ? (
                  <ActivityIndicator size="small" color={Primary[400]} />
                ) : (
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"
                      fill={Primary[400]}
                    />
                  </Svg>
                )}
              </TouchableOpacity>
              
              <View className="flex-row items-center gap-3">
                {/*
                  Hidden per request:
                  - History button
                  - Location button
                  - Notification button
                */}
                <TouchableOpacity 
                  className="w-10 h-10 items-center justify-center"
                  onPress={() => navigation.getParent()?.navigate('UserProfile' as never)}
                >
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
                      stroke={Neutral.gray400}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <Circle cx="12" cy="7" r="4" stroke={Neutral.gray400} strokeWidth="1.5" />
                  </Svg>
                </TouchableOpacity>
              </View>
            </View>
            )}
          </View>

          {/* Header with Market Info - fixed height prevents layout jump when data loads */}
          <View style={{ height: 106 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 13 }}
            >
              {isIndexLoading && indexData.size === 0 ? (
                // Skeleton placeholders — same size as real cards so height is stable
                [0, 1, 2].map(i => (
                  <View
                    key={i}
                    style={{
                      width: 138,
                      height: 80,
                      borderRadius: 10,
                      marginRight: 8,
                      backgroundColor: colors.skeletonBase,
                    }}
                  />
                ))
              ) : (
                indexList.map(({ code, name }) => {
                  const item = indexData.get(code);
                  if (!item) return null;
                  const isUp = item.change > 0;
                  const isDown = item.change < 0;
                  const priceColor = isUp ? Stock.increase : isDown ? Stock.decrease : colors.textPrimary;
                  const changeColor = isUp ? Stock.increase : isDown ? Stock.decrease : Neutral.gray400;
                  const priceText = item.indexValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                  const changeText = item.change.toFixed(2);
                  const ratioText = `${item.ratioChange.toFixed(2)}%`;
                  const valText = formatIndexVal(item.totalMatchVal);
                  const displayName = name.replace(/^chỉ số\s*/i, '').trim();
                  return (
                    <View
                      key={code}
                      style={{
                        backgroundColor: colors.bgSubtle,
                        borderRadius: 10,
                        marginRight: 8,
                        minWidth: 138,
                        height: 80,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {/* Hàng 1: tên + khối lượng */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
                        <Text style={{ fontSize: 12, color: colors.textPrimary, fontWeight: '700', marginRight: 5 }} numberOfLines={1}>
                          {displayName}
                        </Text>
                        <Text style={{ fontSize: 10, color: colors.textSecondary, flexShrink: 1 }} numberOfLines={1}>
                          {valText}
                        </Text>
                      </View>
                      {/* Hàng 2: giá */}
                      <Text style={{ fontSize: 14, fontWeight: '700', color: priceColor, letterSpacing: -0.2, marginBottom: 4 }}>
                        {priceText}
                      </Text>
                      {/* Hàng 3: thay đổi + phần trăm */}
                      <Text style={{ fontSize: 11, fontWeight: '600', color: changeColor }}>
                        {changeText}{'  '}{ratioText}
                      </Text>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>

          {/* Tabs */}
          <View className="pt-4 border-b" style={{ borderBottomColor: colors.borderFaint }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {tabs.map((tab, index) => (
                <TouchableOpacity
                  key={index}
                  className="px-5 pb-3 relative"
                  onPress={() => setActiveTab(index)}
                >
                  <Text
                    className="text-[15px] font-medium"
                    style={{ color: activeTab === index ? colors.textPrimary : colors.textMuted, fontWeight: activeTab === index ? '600' : '500' }}
                  >
                    {tab}
                  </Text>
                  {activeTab === index && (
                    <LinearGradient
                      colors={[Primary[600], '#14b8a6']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      className="absolute -bottom-px left-0 right-0 h-[3px] rounded-t"
                    />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Market filter sub-tabs - Only show for Market tab */}
          {activeTab === 1 && (
            <View style={{ height: 52 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, alignItems: 'center', gap: 8, height: 52 }}
              >
                {MARKET_FILTERS.map(({ key, label }) => {
                  const isActive = marketFilter === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setMarketFilter(key)}
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 7,
                        borderRadius: 20,
                        backgroundColor: isActive ? Primary[600] : colors.bgSubtle,
                        alignSelf: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '600', color: isActive ? Neutral.white : colors.textMuted }}>
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* List Selector and Add Button - Only show for Watchlist tab */}
          {activeTab === 0 && (
            <View className="flex-row items-center justify-between px-4 py-4">
              <TouchableOpacity 
                className="flex-1 flex-row items-center rounded-lg px-4 py-3 mr-3 border"
              style={{ backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle }}
                onPress={() => setShowWatchlistPicker(true)}
                disabled={watchlists.length === 0}
              >
                <Text className="flex-1 text-[15px] font-medium" style={{ color: colors.textPrimary }}>
                  {selectedWatchlistId && watchlists.find(w => w.id === selectedWatchlistId)?.name || strings.priceBoard.selectWatchlist}
                </Text>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M6 9l6 6 6-6"
                    stroke={Neutral.gray300}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </TouchableOpacity>
              
              {/* Show "Thêm mã" if watchlist is selected, otherwise "Tạo mới" */}
              {selectedWatchlistId ? (
                <TouchableOpacity 
                  className="rounded-lg overflow-hidden"
                  onPress={() => setShowAddTickerModal(true)}
                >
                  <LinearGradient
                    colors={[Primary[600], '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="px-6 py-3"
                  >
                    <Text className="text-[15px] font-semibold text-white">{strings.priceBoard.addTicker}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity 
                  className="rounded-lg overflow-hidden"
                  onPress={() => setShowCreateWatchlist(true)}
                >
                  <LinearGradient
                    colors={[Primary[600], '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="px-6 py-3"
                  >
                    <Text className="text-[15px] font-semibold text-white">{strings.priceBoard.createNew}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Stock Table Header — hide delete column on market tab */}
          {activeTab < 2 && (
          <View
            className="flex-row items-center px-4 py-3 border-b"
            style={{ backgroundColor: colors.bgSubtle, borderBottomColor: colors.borderFaint }}
          >
            <Text className="flex-1 text-[13px] font-semibold" style={{ color: colors.textMuted }}>{strings.priceBoard.colTicker}</Text>
            <Text className="flex-1 text-[13px] font-semibold text-right" style={{ color: colors.textMuted }}>{strings.priceBoard.colPrice}</Text>
            <Text className="flex-1 text-[13px] font-semibold text-center" style={{ color: colors.textMuted }}>+/-</Text>
            <Text className="flex-[1.2] text-[13px] font-semibold text-right" style={{ color: colors.textMuted }}>{strings.priceBoard.colVolume}</Text>
            {activeTab === 0 && <View className="w-[30px]" />}
          </View>
          )}

          {/* Stock List */}
          {activeTab === 0 ? (
            // Watchlist tab content
            !watchlistFetched ? (
              // First-fetch guard: show spinner until we know what data exists
              <View className="flex-1 items-center justify-center" style={{ paddingBottom: listPaddingBottom }}>
                <ActivityIndicator size="large" color={Primary[400]} />
                <Text className="mt-4" style={{ color: colors.textMuted }}>{strings.common.loading}</Text>
              </View>
            ) : watchlistError && watchlists.length === 0 ? (
              // Error state — fetch failed and no cached data
              <View className="flex-1 items-center justify-center px-6" style={{ paddingBottom: listPaddingBottom }}>
                <View className="w-24 h-24 rounded-full items-center justify-center mb-6" style={{ backgroundColor: colors.bgSubtle }}>
                  <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                      fill={Semantic.danger}
                    />
                  </Svg>
                </View>
                <Text className="text-xl font-bold mb-2" style={{ color: colors.textPrimary }}>Không thể tải danh mục</Text>
                <Text className="text-center mb-6" style={{ color: colors.textMuted }}>{watchlistError}</Text>
                <TouchableOpacity
                  className="overflow-hidden rounded-xl"
                  onPress={() => void fetchWatchlists()}
                >
                  <LinearGradient
                    colors={['#dc2626', Semantic.danger]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="px-8 py-4"
                  >
                    <Text className="text-[16px] font-semibold text-white">Thử lại</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : watchlists.length === 0 ? (
              // Truly empty — user has no watchlists
              <View className="flex-1 items-center justify-center px-6" style={{ paddingBottom: listPaddingBottom }}>
                <View className="w-24 h-24 rounded-full items-center justify-center mb-6" style={{ backgroundColor: colors.bgSubtle }}>
                  <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"
                      fill={Neutral.gray400}
                    />
                  </Svg>
                </View>
                <Text className="text-xl font-bold mb-2" style={{ color: colors.textPrimary }}>{strings.priceBoard.noWatchlist}</Text>
                <Text className="text-center mb-6" style={{ color: colors.textMuted }}>{strings.priceBoard.noWatchlistSubtitle}</Text>
                <TouchableOpacity 
                  className="overflow-hidden rounded-xl"
                  onPress={() => setShowCreateWatchlist(true)}
                >
                  <LinearGradient
                    colors={[Primary[600], '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="px-8 py-4"
                  >
                    <Text className="text-[16px] font-semibold text-white">{strings.priceBoard.createWatchlist}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : selectedWatchlist && selectedWatchlist.tickers.length > 0 ? (
              <FlatList
                key="watchlist-flatlist"
                data={selectedWatchlist.tickers}
                renderItem={renderWatchlistItem}
                keyExtractor={(ticker, index) => `${ticker}-${index}`}
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: listPaddingBottom }}
              />
            ) : (
              <View className="flex-1 items-center justify-center px-6" style={{ paddingBottom: listPaddingBottom }}>
                <View className="w-20 h-20 rounded-full items-center justify-center mb-4" style={{ backgroundColor: colors.bgSubtle }}>
                  <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"
                      fill={Neutral.gray400}
                    />
                  </Svg>
                </View>
                <Text className="text-lg font-semibold mb-2" style={{ color: colors.textPrimary }}>{strings.priceBoard.emptyWatchlist}</Text>
                <Text className="text-center" style={{ color: colors.textMuted }}>{strings.priceBoard.emptyWatchlistSubtitle}</Text>
              </View>
            )
          ) : activeTab === 1 ? (
            // Market screener tab
            isMarketLoading ? (
              <View className="flex-1 items-center justify-center" style={{ paddingBottom: listPaddingBottom }}>
                <ActivityIndicator size="large" color={Primary[400]} />
                <Text className="mt-4" style={{ color: colors.textMuted }}>{strings.common.loading}</Text>
              </View>
            ) : (
              <FlatList
                key="market-flatlist"
                data={displayedMarketTickers}
                renderItem={renderMarketItem}
                keyExtractor={item => item}
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: listPaddingBottom }}
                initialNumToRender={15}
                maxToRenderPerBatch={15}
                updateCellsBatchingPeriod={50}
                windowSize={5}
                removeClippedSubviews
                onEndReached={handleLoadMoreMarketTickers}
                onEndReachedThreshold={0.4}
                viewabilityConfig={marketViewabilityConfigRef.current}
                onViewableItemsChanged={onMarketViewableItemsChangedRef.current}
              />
            )
          ) : activeTab === 2 ? (
            // Tổng quan
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: listPaddingBottom }}
              className="flex-1"
              nestedScrollEnabled={true}
            >
              <HeatmapModule />
              <SessionInfoModule />
              <OrderMatchingModule />
            </ScrollView>
          ) : activeTab === 3 ? (
            // Biểu đồ
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: listPaddingBottom }}
              className="flex-1"
              nestedScrollEnabled={true}
            >
              <VNStockChartModule />
              <GlobalStockChartModule />
            </ScrollView>
          ) : activeTab === 4 ? (
            // Tin tức
            <NewsModule onNewsPress={(article) => navigation.navigate('NewsDetail', { newsId: article.id })} />
          ) : null}
        </LinearGradient>

        {/* Watchlist Picker Modal */}
        <Modal
          visible={showWatchlistPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowWatchlistPicker(false)}
        >
          <TouchableOpacity 
            activeOpacity={1}
            onPress={() => setShowWatchlistPicker(false)}
            className="flex-1 bg-black/70 justify-end"
          >
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
              <View className="rounded-t-3xl pt-2 pb-8" style={{ backgroundColor: colors.bgCard }}>
                {/* Handle bar */}
                <View className="w-12 h-1.5 rounded-full self-center mb-4" style={{ backgroundColor: colors.handleBar }} />
                
                <Text className="text-xl font-bold px-6 mb-3" style={{ color: colors.textPrimary }}>{strings.priceBoard.chooseWatchlist}</Text>

                {/* Create new — always visible at the top */}
                <TouchableOpacity
                  onPress={() => {
                    setShowWatchlistPicker(false);
                    setShowCreateWatchlist(true);
                  }}
                  className="mx-4 mb-3 rounded-xl overflow-hidden"
                >
                  <LinearGradient
                    colors={[Primary[600], '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="flex-row items-center px-4 py-3"
                  >
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
                      <Path
                        d="M12 5v14m-7-7h14"
                        stroke={Neutral.white}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </Svg>
                    <Text className="text-[15px] font-semibold text-white">{strings.priceBoard.createWatchlist}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                {/* Divider */}
                {watchlists.length > 0 && (
                  <View className="mx-4 mb-1 border-t" style={{ borderTopColor: colors.borderSubtle }} />
                )}
                
                <ScrollView className="max-h-80">
                  {watchlists.map((watchlist) => (
                    <TouchableOpacity
                      key={watchlist.id}
                      onPress={() => handleSelectWatchlist(watchlist.id)}
                      className="px-6 py-4"
                      style={{ borderBottomWidth: 1, borderBottomColor: colors.borderFaint, backgroundColor: selectedWatchlistId === watchlist.id ? colors.bgSubtle : 'transparent' }}
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="flex-1">
                          <Text className="text-[16px] font-semibold mb-1" style={{ color: colors.textPrimary }}>{watchlist.name}</Text>
                          <Text className="text-[13px]" style={{ color: colors.textMuted }}>{watchlist.tickerCount} mã</Text>
                        </View>
                        {selectedWatchlistId === watchlist.id && (
                          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                            <Path
                              d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
                              fill={Primary[400]}
                            />
                          </Svg>
                        )}
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Create Watchlist Modal */}
        <Modal
          visible={showCreateWatchlist}
          transparent
          animationType="fade"
          onRequestClose={() => setShowCreateWatchlist(false)}
        >
          <TouchableOpacity 
            activeOpacity={1}
            onPress={() => setShowCreateWatchlist(false)}
            className="flex-1 bg-black/70 justify-center items-center px-6"
          >
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()} className="w-full">
              <View className="rounded-2xl p-6 border" style={{ backgroundColor: colors.bgCard, borderColor: colors.borderMedium }}>
                <Text className="text-xl font-bold mb-6" style={{ color: colors.textPrimary }}>{strings.priceBoard.createWatchlist}</Text>
                
                <View className="mb-6">
                  <Text className="text-[14px] mb-2" style={{ color: colors.textMuted }}>{strings.priceBoard.watchlistNameLabel}</Text>
                  <View className="rounded-xl px-4 py-3 border" style={{ backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle }}>
                    <TextInput
                      value={newWatchlistName}
                      onChangeText={setNewWatchlistName}
                      placeholder={strings.priceBoard.watchlistNamePlaceholder}
                      placeholderTextColor={colors.textPlaceholder}
                      className="text-[15px]"
                      style={{ color: colors.textPrimary }}
                      autoFocus
                    />
                  </View>
                </View>

                <View className="flex-row gap-3">
                  <TouchableOpacity 
                    onPress={() => {
                      setShowCreateWatchlist(false);
                      setNewWatchlistName('');
                    }}
                    className="flex-1 rounded-xl py-3.5 border"
                    style={{ backgroundColor: colors.bgSubtle, borderColor: colors.borderMedium }}
                    disabled={isCreating}
                  >
                    <Text className="text-center font-semibold text-[15px]" style={{ color: colors.textPrimary }}>Hủy</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    onPress={handleCreateWatchlist}
                    className="flex-1 overflow-hidden rounded-xl"
                    disabled={!newWatchlistName.trim() || isCreating}
                  >
                    <LinearGradient
                      colors={newWatchlistName.trim() && !isCreating ? [Primary[600], '#14b8a6'] : [Neutral.gray700, Neutral.gray600]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      className="py-3.5"
                    >
                      {isCreating ? (
                        <ActivityIndicator size="small" color={Neutral.white} />
                      ) : (
                        <Text className="text-white text-center font-semibold text-[15px]">Tạo</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Add Ticker Modal */}
        <AddTickerModal
          visible={showAddTickerModal}
          onClose={() => setShowAddTickerModal(false)}
          onAddTicker={handleAddTickerToWatchlist}
          existingTickers={selectedWatchlist?.tickers || []}
        />

        {/* Action Error Modal */}
        <Modal
          visible={!!watchlistActionError}
          transparent
          animationType="fade"
          onRequestClose={clearWatchlistActionError}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={clearWatchlistActionError}
            className="flex-1 bg-black/70 justify-center items-center px-6"
          >
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()} className="w-full">
              <View
                style={{ backgroundColor: colors.bgElevated, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: 'rgba(239,68,68,0.25)' }}
              >
                {/* Icon */}
                <View style={{ alignItems: 'center', marginBottom: 16 }}>
                  <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(239,68,68,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                        fill={Semantic.danger}
                      />
                    </Svg>
                  </View>
                </View>

                {/* Title */}
                <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '700', textAlign: 'center', marginBottom: 8 }}>
                  {strings.priceBoard.cannotPerform}
                </Text>

                {/* Message */}
                <Text style={{ color: colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 24 }}>
                  {watchlistActionError}
                </Text>

                {/* Close button */}
                <TouchableOpacity
                  onPress={clearWatchlistActionError}
                  style={{ borderRadius: 12, overflow: 'hidden' }}
                >
                  <LinearGradient
                    colors={['#dc2626', Semantic.danger]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ paddingVertical: 13, alignItems: 'center' }}
                  >
                    <Text style={{ color: Neutral.white, fontSize: 15, fontWeight: '600' }}>Đã hiểu</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </View>
    </>
  );
};
