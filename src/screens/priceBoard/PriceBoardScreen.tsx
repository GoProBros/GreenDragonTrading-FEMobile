/**
 * PriceBoardScreen — Main "Bảng Giá" tab.
 *
 * Acts as a thin orchestrator: it composes hooks (market indices, market tickers,
 * symbol search, watchlist context) and stitches the sub-components together.
 *
 * The screen is intentionally presentation-only — all data lifecycle lives in
 * `useMarketIndices`, `useMarketTickers`, `useSymbolSearch`, and the watchlist context.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Neutral, Primary } from '@/constants';
import type { RootStackParamList, MainTabParamList } from '@/types';
import { useWatchlist, useMarketDataActions } from '@/context';
import { useTheme } from '@/context';
import { useHeaderInsets } from '@/hooks/shared';
import { useMarketIndices, useMarketTickers, useSymbolSearch } from '@/hooks/priceBoard';

import { AddTickerModal } from '@/components/priceBoard';
import {
  SessionInfoModule,
  HeatmapModule,
  OrderMatchingModule,
  GlobalStockChartModule,
  VNStockChartModule,
  NewsModule,
  FinancialReportModule,
} from '@/components/dashboard/modules';
import { AnalysisReportModule } from '@/components/dashboard/modules/analysisReport/AnalysisReportModule';
import {
  MarketTickerRow,
  WatchlistTickerRow,
  SymbolSearchPanel,
  MarketIndicesStrip,
  PriceBoardTabsBar,
  MarketFilterPills,
  WatchlistSelectorBar,
  WatchlistLoadingState,
  WatchlistErrorState,
  NoWatchlistsState,
  EmptyTickersState,
  WatchlistPickerModal,
  CreateWatchlistModal,
  WatchlistActionErrorModal,
} from '@/components/priceBoard';

type PriceBoardNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'PriceBoard'>,
  StackNavigationProp<RootStackParamList>
>;

const TAB_WATCHLIST = 0;
const TAB_MARKET = 1;
const TAB_OVERVIEW = 2;
const TAB_CHART = 3;
const TAB_NEWS = 4;
const TAB_FINANCIAL = 5;
const TAB_ANALYSIS = 6;

export const PriceBoardScreen: React.FC = () => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const headerTop = useHeaderInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const listPaddingBottom = tabBarHeight;
  const navigation = useNavigation<PriceBoardNavProp>();

  const tabs = [
    'Danh mục',
    'Thị trường',
    'Tổng quan',
    'Biểu đồ',
    'Tin tức',
    'Tài chính',
    'Phân tích',
  ];

  const {
    watchlists,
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
    addTickerToWatchlist,
    removeTickerFromWatchlist,
  } = useWatchlist();

  const { subscribeToSymbols, unsubscribeFromSymbols } = useMarketDataActions();

  const [activeTab, setActiveTab] = useState(TAB_WATCHLIST);
  const [showWatchlistPicker, setShowWatchlistPicker] = useState(false);
  const [showCreateWatchlist, setShowCreateWatchlist] = useState(false);
  const [showAddTickerModal, setShowAddTickerModal] = useState(false);
  const [newWatchlistName, setNewWatchlistName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  // Market indices (top strip)
  const {
    indexList,
    indexData,
    isLoading: isIndexLoading,
    refresh: refreshIndices,
  } = useMarketIndices();

  // Market tickers (Market tab)
  const {
    filter: marketFilter,
    setFilter: setMarketFilter,
    displayedTickers: displayedMarketTickers,
    isLoading: isMarketLoading,
    loadMore: handleLoadMoreMarketTickers,
    reload: reloadMarketTickers,
    viewabilityConfig: marketViewabilityConfig,
    onViewableItemsChanged: onMarketViewableItemsChanged,
  } = useMarketTickers({ enabled: activeTab === TAB_MARKET });

  // Symbol search (header search bar)
  const {
    query: searchQuery,
    setQuery: setSearchQuery,
    results: searchResults,
    isSearching: isSearchingSymbols,
    clear: clearSymbolSearch,
  } = useSymbolSearch();

  // Subscribe to SignalR for the selected watchlist's tickers.
  useEffect(() => {
    if (!selectedWatchlist?.tickers?.length) return;
    const tickers = selectedWatchlist.tickers.map((t) => t.toUpperCase());
    subscribeToSymbols(tickers);
    return () => {
      unsubscribeFromSymbols(tickers);
    };
  }, [selectedWatchlist?.tickers, subscribeToSymbols, unsubscribeFromSymbols]);

  const handleManualRefresh = useCallback(async () => {
    if (isManualRefreshing) return;
    setIsManualRefreshing(true);
    try {
      const tasks: Promise<void>[] = [refreshIndices()];
      if (activeTab === TAB_WATCHLIST && selectedWatchlistId) {
        tasks.push(fetchWatchlistById(selectedWatchlistId));
      }
      if (activeTab === TAB_MARKET) {
        reloadMarketTickers();
      }
      await Promise.all(tasks);
    } finally {
      setIsManualRefreshing(false);
    }
  }, [
    isManualRefreshing,
    refreshIndices,
    activeTab,
    selectedWatchlistId,
    fetchWatchlistById,
    reloadMarketTickers,
  ]);

  const handleSelectSearchResult = useCallback(
    (ticker: string) => {
      clearSymbolSearch();
      Keyboard.dismiss();
      navigation.navigate('StockDetail', { ticker });
    },
    [navigation, clearSymbolSearch],
  );

  const handleSelectWatchlist = useCallback(
    (id: number) => {
      void selectWatchlist(id);
      setShowWatchlistPicker(false);
    },
    [selectWatchlist],
  );

  const handleCreateWatchlist = useCallback(async () => {
    const name = newWatchlistName.trim();
    if (!name) return;
    setIsCreating(true);
    const success = await createWatchlist({ name, tickers: [] });
    setIsCreating(false);
    if (success) {
      setNewWatchlistName('');
      setShowCreateWatchlist(false);
    }
  }, [newWatchlistName, createWatchlist]);

  const handleAddTickerToWatchlist = useCallback(
    async (ticker: string): Promise<boolean> => {
      if (!selectedWatchlistId) return false;
      const success = await addTickerToWatchlist(selectedWatchlistId, ticker);
      if (success) await fetchWatchlistById(selectedWatchlistId);
      return success;
    },
    [selectedWatchlistId, addTickerToWatchlist, fetchWatchlistById],
  );

  const handleRemoveTickerFromWatchlist = useCallback(
    async (ticker: string) => {
      if (!selectedWatchlistId) return;
      const success = await removeTickerFromWatchlist(selectedWatchlistId, ticker);
      if (success) await fetchWatchlistById(selectedWatchlistId);
    },
    [selectedWatchlistId, removeTickerFromWatchlist, fetchWatchlistById],
  );

  const handleStockPress = useCallback(
    (ticker: string) => navigation.navigate('StockDetail', { ticker }),
    [navigation],
  );

  const renderMarketItem = useCallback(
    ({ item: ticker }: { item: string }) => (
      <MarketTickerRow ticker={ticker} onPress={handleStockPress} />
    ),
    [handleStockPress],
  );

  const renderWatchlistItem = useCallback(
    ({ item: ticker }: { item: string }) => (
      <WatchlistTickerRow
        ticker={ticker}
        onPress={handleStockPress}
        onRemove={handleRemoveTickerFromWatchlist}
      />
    ),
    [handleStockPress, handleRemoveTickerFromWatchlist],
  );

  const selectedWatchlistName =
    (selectedWatchlistId && watchlists.find((w) => w.id === selectedWatchlistId)?.name) || null;

  const showSearchPanelOpen =
    searchQuery.trim().length > 0 && (searchResults.length > 0 || isSearchingSymbols);

  return (
    <>
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor={colors.statusBarBg}
        translucent={false}
      />
      <View className="flex-1" style={{ backgroundColor: colors.bgScreen }}>
        <LinearGradient colors={colors.gradientScreen} className="flex-1">
          {/* Header: search + actions */}
          <View
            className="px-4 pb-2"
            style={{ paddingTop: headerTop, zIndex: 999, elevation: 999 }}
          >
            <SymbolSearchPanel
              query={searchQuery}
              onChangeQuery={setSearchQuery}
              onClear={clearSymbolSearch}
              results={searchResults}
              isSearching={isSearchingSymbols}
              onSelectResult={handleSelectSearchResult}
              placeholder={'Tìm mã chứng khoán...'}
              colors={colors}
            />

            {!showSearchPanelOpen && (
              <View className="flex-row justify-between items-center">
                <TouchableOpacity
                  className="w-10 h-10 items-center justify-center"
                  onPress={handleManualRefresh}
                  disabled={isManualRefreshing}
                >
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"
                      fill={Primary[400]}
                    />
                  </Svg>
                </TouchableOpacity>

                <TouchableOpacity
                  className="w-10 h-10 items-center justify-center"
                  onPress={() => navigation.navigate('UserProfile')}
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
            )}
          </View>

          <MarketIndicesStrip
            indexList={indexList}
            indexData={indexData}
            isLoading={isIndexLoading}
            colors={colors}
          />

          <PriceBoardTabsBar
            tabs={tabs}
            activeIndex={activeTab}
            onChangeIndex={setActiveTab}
            colors={colors}
          />

          {activeTab === TAB_MARKET && (
            <MarketFilterPills filter={marketFilter} onChangeFilter={setMarketFilter} colors={colors} />
          )}

          {activeTab === TAB_WATCHLIST && (
            <WatchlistSelectorBar
              selectedName={selectedWatchlistName}
              hasWatchlists={watchlists.length > 0}
              isWatchlistSelected={!!selectedWatchlistId}
              placeholder={'Chọn danh mục'}
              addTickerLabel={'Thêm mã'}
              createLabel={'Tạo mới'}
              onPickerPress={() => { fetchWatchlists(); setShowWatchlistPicker(true); }}
              onAddTickerPress={() => setShowAddTickerModal(true)}
              onCreatePress={() => setShowCreateWatchlist(true)}
              colors={colors}
            />
          )}

          {/* Stock table header (shared by Watchlist and Market tabs) */}
          {activeTab < TAB_OVERVIEW && !(activeTab === TAB_WATCHLIST && watchlists.length === 0) && (
            <View
              className="flex-row items-center px-4 py-3 border-b"
              style={{ backgroundColor: colors.bgSubtle, borderBottomColor: colors.borderFaint }}
            >
              <Text className="flex-1 text-[13px] font-semibold" style={{ color: colors.textMuted }}>
                {'Mã CK'}
              </Text>
              <Text
                className="flex-1 text-[13px] font-semibold text-right"
                style={{ color: colors.textMuted }}
              >
                {'Khớp'}
              </Text>
              <Text
                className="flex-1 text-[13px] font-semibold text-center"
                style={{ color: colors.textMuted }}
              >
                +/-
              </Text>
              <Text
                className="flex-[1.2] text-[13px] font-semibold text-right"
                style={{ color: colors.textMuted }}
              >
                {'Tổng KL'}
              </Text>
              {activeTab === TAB_WATCHLIST && <View className="w-[30px]" />}
            </View>
          )}

          {/* Body content per tab */}
          {activeTab === TAB_WATCHLIST ? (
            !watchlistFetched ? (
              <WatchlistLoadingState
                paddingBottom={listPaddingBottom}
                loadingLabel={'Đang tải...'}
                colors={colors}
              />
            ) : watchlistError && watchlists.length === 0 ? (
              <WatchlistErrorState
                paddingBottom={listPaddingBottom}
                message={watchlistError}
                retryLabel="Thử lại"
                onRetry={() => void fetchWatchlists()}
                colors={colors}
              />
            ) : watchlists.length === 0 ? (
              <NoWatchlistsState
                paddingBottom={listPaddingBottom}
                title={'Chưa có danh mục'}
                subtitle={'Tạo danh mục đầu tiên để theo dõi cổ phiếu yêu thích'}
                ctaLabel={'Tạo danh mục mới'}
                onCreate={() => setShowCreateWatchlist(true)}
                colors={colors}
              />
            ) : selectedWatchlist && selectedWatchlist.tickers.length > 0 ? (
              <FlatList
                key="watchlist-flatlist"
                data={selectedWatchlist.tickers}
                renderItem={renderWatchlistItem}
                keyExtractor={(ticker, index) => `${ticker}-${index}`}
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: listPaddingBottom }}
                initialNumToRender={15}
                maxToRenderPerBatch={15}
                updateCellsBatchingPeriod={50}
                windowSize={5}
                removeClippedSubviews
              />
            ) : (
              <EmptyTickersState
                paddingBottom={listPaddingBottom}
                title={'Danh mục trống'}
                subtitle={'Thêm mã cổ phiếu vào danh mục này'}
                colors={colors}
              />
            )
          ) : activeTab === TAB_MARKET ? (
            isMarketLoading ? (
              <WatchlistLoadingState
                paddingBottom={listPaddingBottom}
                loadingLabel={'Đang tải...'}
                colors={colors}
              />
            ) : (
              <FlatList
                key="market-flatlist"
                data={displayedMarketTickers}
                renderItem={renderMarketItem}
                keyExtractor={(item) => item}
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
                viewabilityConfig={marketViewabilityConfig}
                onViewableItemsChanged={onMarketViewableItemsChanged}
              />
            )
          ) : activeTab === TAB_OVERVIEW ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: listPaddingBottom }}
              className="flex-1"
              nestedScrollEnabled
            >
              <HeatmapModule />
              <SessionInfoModule />
              <OrderMatchingModule />
            </ScrollView>
          ) : activeTab === TAB_CHART ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: listPaddingBottom }}
              className="flex-1"
              nestedScrollEnabled
            >
              <VNStockChartModule />
              <View style={{ marginHorizontal: 16, marginTop: 20, marginBottom: 4, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
                <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                  {'Thị trường quốc tế'}
                </Text>
                <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
              </View>
              <View style={{ marginTop: 8 }}>
                <GlobalStockChartModule />
              </View>
            </ScrollView>
          ) : activeTab === TAB_NEWS ? (
            <NewsModule
              onNewsPress={(article) => navigation.navigate('NewsDetail', { newsId: article.id })}
            />
          ) : activeTab === TAB_FINANCIAL ? (
            <FinancialReportModule />
          ) : activeTab === TAB_ANALYSIS ? (
            <AnalysisReportModule />
          ) : null}
        </LinearGradient>

        <WatchlistPickerModal
          visible={showWatchlistPicker}
          watchlists={watchlists}
          selectedId={selectedWatchlistId}
          title={'Chọn danh mục'}
          createLabel={'Tạo danh mục mới'}
          tickerCountLabel={(count) => `${count} mã`}
          onSelect={handleSelectWatchlist}
          onCreatePress={() => {
            setShowWatchlistPicker(false);
            setShowCreateWatchlist(true);
          }}
          onClose={() => setShowWatchlistPicker(false)}
          colors={colors}
        />

        <CreateWatchlistModal
          visible={showCreateWatchlist}
          name={newWatchlistName}
          onChangeName={setNewWatchlistName}
          isSubmitting={isCreating}
          title={'Tạo danh mục mới'}
          inputLabel={'Tên danh mục'}
          placeholder={'VD: Danh mục cổ phiếu yêu thích'}
          cancelLabel="Hủy"
          confirmLabel="Tạo"
          onCancel={() => {
            setShowCreateWatchlist(false);
            setNewWatchlistName('');
          }}
          onConfirm={() => void handleCreateWatchlist()}
          colors={colors}
        />

        <AddTickerModal
          visible={showAddTickerModal}
          onClose={() => setShowAddTickerModal(false)}
          onAddTicker={handleAddTickerToWatchlist}
          existingTickers={selectedWatchlist?.tickers || []}
        />

        <WatchlistActionErrorModal
          message={watchlistActionError}
          title={'Không thể thực hiện'}
          dismissLabel="Đã hiểu"
          onDismiss={clearWatchlistActionError}
          colors={colors}
        />
      </View>
    </>
  );
};
