/**
 * HeatmapModule — Vietnamese stock market heatmap (treemap).
 *
 * Thin orchestrator: composes `useHeatmapData` + `useHeatmapZoom` and renders
 * the filter bar, picker modals, selected-item bar and the treemap.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';

import { Neutral, Primary, darkColors } from '@/constants';
import { useWatchlist } from '@/context';
import { watchlistService } from '@/services/rest';
import heatmapService, { type HeatmapItem } from '@/services/rest/heatmapService';
import { fetchAllMarketIndices } from '@/services/marketData';
import type { RootStackParamList } from '@/types';
import { useHeatmapData, useHeatmapZoom, type ExchangeType, type IndexFilter } from '@/hooks/dashboard';
import { HeatmapPickerModal } from './HeatmapPickerModal';
import { HeatmapTreemap } from './HeatmapTreemap';
import { getCellColor } from './heatmapColors';

type Nav = StackNavigationProp<RootStackParamList>;

const HEATMAP_H = 460;

const ALL_MARKET_OPTION: { value: IndexFilter; label: string } = { value: null, label: 'Toàn thị trường' };

const EXCHANGE_OPTIONS: { value: ExchangeType | null; label: string }[] = [
  { value: null, label: 'Tất cả' },
  { value: 'HSX', label: 'HOSE' },
  { value: 'HNX', label: 'HNX' },
  { value: 'UPCOM', label: 'UPCOM' },
];

const fmtPrice = (v: number): string => (v > 0 ? (v / 1000).toFixed(2) : '--');
const fmtPct = (v: number): string => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;

export const HeatmapModule: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { watchlists, fetchWatchlists } = useWatchlist();

  const [exchange, setExchange] = useState<ExchangeType | null>(null);
  const [indexFilter, setIndexFilter] = useState<IndexFilter>('VN30');
  const [indexOptions, setIndexOptions] = useState<{ value: IndexFilter; label: string }[]>([ALL_MARKET_OPTION]);

  useEffect(() => {
    fetchAllMarketIndices()
      .then((indices) => {
        if (indices.length === 0) return;
        const opts = indices.map((idx) => ({ value: idx.code, label: idx.code }));
        setIndexOptions([...opts, ALL_MARKET_OPTION]);
        // Set default to first index if current default no longer exists
        const codes = indices.map((i) => i.code);
        if (codes.length > 0) setIndexFilter(codes[0]);
      })
      .catch(() => {
        // Keep fallback options on error
      });
  }, []);
  const [activeSector, setActiveSector] = useState<string | null>(null);
  const [activeWatchlistId, setActiveWatchlistId] = useState<number | null>(null);
  const [watchlistTickers, setWatchlistTickers] = useState<string[] | null>(null);
  const [isLoadingWl, setIsLoadingWl] = useState(false);

  const [showIndexModal, setShowIndexModal] = useState(false);
  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [showSectorModal, setShowSectorModal] = useState(false);
  const [showWatchlistModal, setShowWatchlistModal] = useState(false);

  const [selectedItem, setSelectedItem] = useState<HeatmapItem | null>(null);
  const [mapWidth, setMapWidth] = useState(0);

  const zoom = useHeatmapZoom();

  const { isLoading, sectorNames, sectorRects, stockRects, itemsMapRef } = useHeatmapData({
    exchange,
    indexFilter,
    activeSector,
    watchlistTickers,
    mapWidth,
    heatmapHeight: HEATMAP_H,
  });

  // Reset transient state whenever filter changes.
  const handleIndexChange = useCallback((v: IndexFilter) => {
    setIndexFilter(v);
    setSelectedItem(null);
    setActiveSector(null);
    setActiveWatchlistId(null);
    setWatchlistTickers(null);
  }, []);

  const handleExchangeChange = useCallback((v: ExchangeType | null) => {
    setExchange(v);
    setSelectedItem(null);
    setActiveSector(null);
    setActiveWatchlistId(null);
    setWatchlistTickers(null);
  }, []);

  const handleSelectWatchlist = useCallback(
    async (id: number | null) => {
      if (id === null || activeWatchlistId === id) {
        setActiveWatchlistId(null);
        setWatchlistTickers(null);
        return;
      }
      setIsLoadingWl(true);
      try {
        const res = await watchlistService.getWatchListById(id);
        if (res.isSuccess && res.data) {
          setWatchlistTickers(res.data.tickers.map((t) => t.toUpperCase()));
          setActiveWatchlistId(id);
        }
      } catch (e) {
        if (__DEV__) console.error('[HeatmapModule] Watchlist fetch error:', e);
      } finally {
        setIsLoadingWl(false);
      }
    },
    [activeWatchlistId],
  );

  const handleStockPress = useCallback((ticker: string) => {
    const item = itemsMapRef.current.get(ticker);
    if (item) setSelectedItem(item);
  }, [itemsMapRef]);

  const sectorOptions = [
    { value: null as string | null, label: 'Tất cả ngành' },
    ...sectorNames.map((s) => ({ value: s as string | null, label: s })),
  ];

  const watchlistOptions = [
    { value: null as number | null, label: 'Tất cả cổ phiếu' },
    ...watchlists.map((wl) => ({
      value: wl.id as number | null,
      label: wl.name,
      meta: `${wl.tickerCount} mã`,
    })),
  ];

  return (
    <View
      style={{
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.07)',
      }}
    >
      {/* Filter bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 14,
          paddingTop: 10,
          paddingBottom: 8,
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255,255,255,0.06)',
        }}
      >
        <FilterButton
          label={indexFilter ?? 'Toàn TT'}
          active={!!indexFilter}
          onPress={() => setShowIndexModal(true)}
          flex={false}
        />
        <FilterButton
          label={EXCHANGE_OPTIONS.find((o) => o.value === exchange)?.label ?? 'Tất cả'}
          active={!!exchange}
          onPress={() => setShowExchangeModal(true)}
        />
        <FilterButton
          label={activeSector ?? 'Tất cả ngành'}
          active={!!activeSector}
          onPress={() => setShowSectorModal(true)}
          onClear={activeSector ? () => setActiveSector(null) : undefined}
        />
        <FilterButton
          label={
            activeWatchlistId
              ? watchlists.find((w) => w.id === activeWatchlistId)?.name ?? 'Watchlist'
              : 'Watchlist'
          }
          active={!!activeWatchlistId}
          onPress={() => {
            fetchWatchlists();
            setShowWatchlistModal(true);
          }}
          onClear={
            activeWatchlistId
              ? () => {
                  setActiveWatchlistId(null);
                  setWatchlistTickers(null);
                }
              : undefined
          }
        />
      </View>

      <HeatmapPickerModal
        visible={showIndexModal}
        title="Chọn rổ chỉ số"
        options={indexOptions}
        selected={indexFilter}
        onSelect={handleIndexChange}
        onClose={() => setShowIndexModal(false)}
      />

      <HeatmapPickerModal
        visible={showExchangeModal}
        title="Chọn sàn"
        options={EXCHANGE_OPTIONS}
        selected={exchange}
        onSelect={handleExchangeChange}
        onClose={() => setShowExchangeModal(false)}
      />

      <HeatmapPickerModal
        visible={showSectorModal}
        title="Chọn ngành"
        options={sectorOptions}
        selected={activeSector}
        scrollable
        onSelect={setActiveSector}
        onClose={() => setShowSectorModal(false)}
      />

      <HeatmapPickerModal
        visible={showWatchlistModal}
        title="Chọn Watchlist"
        options={watchlistOptions}
        selected={activeWatchlistId}
        isLoading={isLoadingWl}
        emptyText="Chưa có watchlist nào"
        scrollable
        onSelect={(id) => void handleSelectWatchlist(id)}
        onClose={() => setShowWatchlistModal(false)}
      />

      {/* Selected stock info bar */}
      {selectedItem && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginHorizontal: 14,
            marginTop: 8,
            marginBottom: 2,
            backgroundColor: darkColors.bgScreen,
            borderRadius: 8,
            padding: 8,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.12)',
          }}
        >
          <TouchableOpacity
            onPress={() => navigation.navigate('StockDetail', { ticker: selectedItem.ticker })}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <Text style={{ color: Primary[400], fontWeight: '800', fontSize: 14, width: 44 }}>
              {selectedItem.ticker}
            </Text>
            <Text style={{ color: Neutral.gray500, fontSize: 11, flex: 1 }} numberOfLines={1}>
              {selectedItem.companyName}
            </Text>
            <Text
              style={{
                color: getCellColor(selectedItem.changePercent),
                fontWeight: '700',
                fontSize: 13,
              }}
            >
              {fmtPrice(selectedItem.currentPrice)}
            </Text>
            <View
              style={{
                backgroundColor: `${getCellColor(selectedItem.changePercent)}26`,
                borderRadius: 5,
                paddingHorizontal: 6,
                paddingVertical: 2,
              }}
            >
              <Text
                style={{
                  color: getCellColor(selectedItem.changePercent),
                  fontWeight: '700',
                  fontSize: 11,
                }}
              >
                {fmtPct(selectedItem.changePercent)}
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSelectedItem(null)}
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Text style={{ color: Neutral.gray500, fontSize: 18, paddingHorizontal: 4 }}>×</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Treemap */}
      <View
        style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 14, overflow: 'hidden' }}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width - 28;
          if (w > 0 && w !== mapWidth) setMapWidth(w);
        }}
      >
        {zoom.isZoomed && (
          <TouchableOpacity
            onPress={zoom.resetZoom}
            style={{
              position: 'absolute',
              top: 12,
              right: 18,
              zIndex: 10,
              backgroundColor: 'rgba(0,0,0,0.75)',
              borderRadius: 6,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.2)',
            }}
          >
            <Text style={{ color: 'white', fontSize: 11, fontWeight: '600' }}>↺ Reset</Text>
          </TouchableOpacity>
        )}
        {isLoading ? (
          <View style={{ height: HEATMAP_H, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={Primary[400]} size="large" />
            <Text style={{ color: Neutral.gray500, fontSize: 12, marginTop: 10 }}>
              Đang tải bản đồ nhiệt…
            </Text>
          </View>
        ) : (
          <HeatmapTreemap
            width={mapWidth}
            height={HEATMAP_H}
            sectorRects={sectorRects}
            stockRects={stockRects}
            itemsMap={itemsMapRef.current}
            isZoomed={zoom.isZoomed}
            mapScale={zoom.mapScale}
            translateX={zoom.translateX}
            translateY={zoom.translateY}
            onPinchGestureEvent={zoom.onPinchGestureEvent}
            onPinchStateChange={zoom.onPinchStateChange}
            onPanGestureEvent={zoom.onPanGestureEvent}
            onPanStateChange={zoom.onPanStateChange}
            onStockPress={handleStockPress}
          />
        )}
      </View>
    </View>
  );
};

interface FilterButtonProps {
  label: string;
  active: boolean;
  onPress: () => void;
  onClear?: () => void;
  flex?: boolean;
}

const FilterButton: React.FC<FilterButtonProps> = ({
  label,
  active,
  onPress,
  onClear,
  flex = true,
}) => (
  <TouchableOpacity
    onPress={onPress}
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: active ? Primary[500] : 'rgba(255,255,255,0.1)',
      backgroundColor: active ? `${Primary[500]}22` : 'transparent',
      ...(flex ? { flex: 1 } : {}),
    }}
  >
    <Text
      style={{
        fontSize: 11,
        fontWeight: '600',
        color: active ? Primary[400] : Neutral.gray500,
        flexShrink: 1,
        ...(flex ? { flex: 1 } : {}),
      }}
      numberOfLines={1}
    >
      {label}
    </Text>
    {onClear ? (
      <TouchableOpacity
        onPress={(e) => {
          e.stopPropagation?.();
          onClear();
        }}
        hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
      >
        <Text style={{ color: Neutral.gray500, fontSize: 13, marginLeft: 2 }}>×</Text>
      </TouchableOpacity>
    ) : (
      <Text style={{ color: Neutral.gray500, fontSize: 8 }}>▼</Text>
    )}
  </TouchableOpacity>
);
