/**
 * HeatmapModule — Bản đồ nhiệt thị trường chứng khoán VN
 * - Dữ liệu gốc: REST GET /api/heatmap?exchange=HSX|HNX|UPCOM
 * - Real-time: SignalR trực tiếp qua marketDataService callbacks
 * - Thuật toán layout: Squarified Treemap (2 cấp: ngành → cổ phiếu)
 * - Tap ô → xem chi tiết, tap ticker → navigate StockDetail
 */

import React, {
  useState, useEffect, useRef, useMemo, useCallback,
} from 'react';
import {
  View, Text, TouchableOpacity, ActivityIndicator,
  ScrollView, Modal, Animated,
} from 'react-native';
import {
  PinchGestureHandler, PanGestureHandler,
  State as GestureState,
  type PinchGestureHandlerStateChangeEvent,
  type PanGestureHandlerStateChangeEvent,
} from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { Primary, Neutral, Accent, Semantic, Stock, darkColors } from '@/constants';
import { useMarketData, useWatchlist } from '@/context';
import marketDataService from '@/services/marketDataService';
import watchlistService from '@/services/watchlistService';
import heatmapService, { HeatmapItem } from '@/services/heatmapService';
import { MarketSymbolDto } from '@/types/marketData';
import { RootStackParamList } from '@/types';

type Nav = StackNavigationProp<RootStackParamList>;

/* ─── Layout constants ─── */
const HEATMAP_H = 460;
const SECTOR_HEADER_H = 18;
const CELL_GAP = 1;

/* ─── Color helpers (matching web version) ─── */
function getCellColor(pct: number): string {
  if (pct >= 6.5)  return Accent[600];
  if (pct >= 3.0)  return Primary[600];
  if (pct >= 1.0)  return Primary[500];
  if (pct > 0)     return Primary[400];
  if (pct === 0)   return Semantic.warning;
  if (pct > -1.0)  return '#f87171';
  if (pct > -3.0)  return Semantic.danger;
  if (pct > -6.5)  return '#dc2626';
  return Stock.floor;
}

/* ─── Squarified Treemap Layout Algorithm ─── */
interface TreeNode { id: string; value: number; scaledArea: number; [key: string]: any; }
interface PlacedNode extends TreeNode { x: number; y: number; w: number; h: number; }

function squarifyLayout(
  nodes: TreeNode[],
  x: number, y: number, w: number, h: number,
  result: PlacedNode[],
): void {
  if (nodes.length === 0 || w <= 0 || h <= 0) return;

  if (nodes.length === 1) {
    result.push({ ...nodes[0], x, y, w, h });
    return;
  }

  const isWide = w >= h;
  const shortSide = isWide ? h : w;

  // Find the optimal row that minimises worst aspect ratio
  let row: TreeNode[] = [];
  let rowArea = 0;
  let prevWorst = Infinity;

  for (let i = 0; i < nodes.length; i++) {
    const testArea = rowArea + nodes[i].scaledArea;
    const rowLen = testArea / shortSide;
    if (rowLen <= 0) continue;

    let worst = 0;
    for (const rn of row) {
      const cellDim = rn.scaledArea / rowLen;
      if (cellDim > 0) worst = Math.max(worst, Math.max(rowLen / cellDim, cellDim / rowLen));
    }
    const newCellDim = nodes[i].scaledArea / rowLen;
    if (newCellDim > 0) worst = Math.max(worst, Math.max(rowLen / newCellDim, newCellDim / rowLen));

    // Stop if adding this node worsens aspect ratio (and we already have something in the row)
    if (row.length > 0 && worst > prevWorst) break;

    row.push(nodes[i]);
    rowArea += nodes[i].scaledArea;
    prevWorst = worst;
  }

  if (row.length === 0) {
    // Fallback: add first node
    row.push(nodes[0]);
    rowArea = nodes[0].scaledArea;
  }

  const rowLen = rowArea / shortSide;
  let pos = isWide ? y : x;

  for (const rn of row) {
    const cellDim = rn.scaledArea / rowLen;
    result.push({
      ...rn,
      x: isWide ? x      : pos,
      y: isWide ? pos    : y,
      w: isWide ? rowLen : cellDim,
      h: isWide ? cellDim : rowLen,
    });
    pos += cellDim;
  }

  // Recurse on remaining nodes in the leftover rectangle
  const remaining = nodes.slice(row.length);
  if (remaining.length > 0) {
    squarifyLayout(
      remaining,
      isWide ? x + rowLen : x,
      isWide ? y          : y + rowLen,
      isWide ? w - rowLen : w,
      isWide ? h          : h - rowLen,
      result,
    );
  }
}

interface SectorGroup { name: string; value: number; stocks: HeatmapItem[]; }
interface LayoutResult { sectorRects: PlacedNode[]; stockRects: PlacedNode[]; }

function computeHeatmapLayout(sectors: SectorGroup[], totalW: number, totalH: number): LayoutResult {
  const grandTotal = sectors.reduce((s, sec) => s + sec.value, 0);
  if (grandTotal === 0 || totalW <= 0 || totalH <= 0) return { sectorRects: [], stockRects: [] };

  const totalArea = totalW * totalH;

  // Level-1: sector nodes
  const sectorNodes: TreeNode[] = sectors
    .filter(s => s.value > 0)
    .sort((a, b) => b.value - a.value)
    .map(s => ({
      id: s.name,
      value: s.value,
      scaledArea: (s.value / grandTotal) * totalArea,
      stocks: s.stocks,
    }));

  const sectorRects: PlacedNode[] = [];
  squarifyLayout(sectorNodes, 0, 0, totalW, totalH, sectorRects);

  // Level-2: stocks inside each sector rect
  const stockRects: PlacedNode[] = [];

  for (const secRect of sectorRects) {
    const sector = sectorNodes.find(s => s.id === secRect.id);
    if (!sector || !sector.stocks?.length) continue;

    const innerX = secRect.x + CELL_GAP;
    const innerY = secRect.y + SECTOR_HEADER_H;
    const innerW = secRect.w - CELL_GAP * 2;
    const innerH = secRect.h - SECTOR_HEADER_H - CELL_GAP;
    if (innerW <= 2 || innerH <= 2) continue;

    const innerArea = innerW * innerH;
    const stocks: HeatmapItem[] = sector.stocks;
    const sectorStockTotal = stocks.reduce((s, stk) => {
      const val = stk.totalValue > 0 ? stk.totalValue : stk.volume * stk.currentPrice;
      return s + Math.max(val, 1);
    }, 0);
    if (sectorStockTotal === 0) continue;

    const stockNodes: TreeNode[] = stocks
      .map(stk => {
        const val = Math.max(stk.totalValue > 0 ? stk.totalValue : stk.volume * stk.currentPrice, 1);
        return {
          id: stk.ticker,
          value: val,
          scaledArea: (val / sectorStockTotal) * innerArea,
        };
      })
      .sort((a, b) => b.value - a.value);

    squarifyLayout(stockNodes, innerX, innerY, innerW, innerH, stockRects);
  }

  return { sectorRects, stockRects };
}

/* ─── Main component ─── */
type ExchangeType = 'HSX' | 'HNX' | 'UPCOM';
const EXCHANGE_OPTIONS: { value: ExchangeType | null; label: string }[] = [
  { value: null,    label: 'Tất cả' },
  { value: 'HSX',   label: 'HOSE' },
  { value: 'HNX',   label: 'HNX' },
  { value: 'UPCOM', label: 'UPCOM' },
];

export const HeatmapModule: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { isConnected } = useMarketData();
  const { watchlists, fetchWatchlists } = useWatchlist();

  const [exchange, setExchange] = useState<ExchangeType | null>(null);
  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<HeatmapItem | null>(null);
  const [version, setVersion] = useState(0);

  // Sector filter
  const [sectorNames, setSectorNames] = useState<string[]>([]); // unique sector names from loaded data
  const [activeSector, setActiveSector] = useState<string | null>(null);
  const [showSectorModal, setShowSectorModal] = useState(false);

  // Watchlist filter
  const [activeWatchlistId, setActiveWatchlistId] = useState<number | null>(null);
  const [watchlistTickers, setWatchlistTickers] = useState<string[] | null>(null);
  const [showWatchlistModal, setShowWatchlistModal] = useState(false);
  const [isLoadingWl, setIsLoadingWl] = useState(false);

  // Actual treemap container width measured via onLayout
  const [mapWidth, setMapWidth] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  // ── Zoom gesture state (RN Animated, no reanimated)
  const baseScale   = useRef(new Animated.Value(1)).current;
  const pinchScale  = useRef(new Animated.Value(1)).current;
  const mapScale    = Animated.multiply(baseScale, pinchScale);
  const lastScaleRef = useRef(1);

  const translateX  = useRef(new Animated.Value(0)).current;
  const translateY  = useRef(new Animated.Value(0)).current;
  const lastOffsetRef = useRef({ x: 0, y: 0 });

  const onPinchGestureEvent = Animated.event(
    [{ nativeEvent: { scale: pinchScale } }],
    { useNativeDriver: true },
  );
  const onPinchStateChange = (e: PinchGestureHandlerStateChangeEvent) => {
    if (e.nativeEvent.oldState === GestureState.ACTIVE) {
      lastScaleRef.current = Math.max(1, Math.min(lastScaleRef.current * e.nativeEvent.scale, 5));
      baseScale.setValue(lastScaleRef.current);
      pinchScale.setValue(1);
      setIsZoomed(lastScaleRef.current > 1.05);
    }
  };

  const onPanGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX, translationY: translateY } }],
    { useNativeDriver: true },
  );
  const onPanStateChange = (e: PanGestureHandlerStateChangeEvent) => {
    if (e.nativeEvent.oldState === GestureState.ACTIVE) {
      lastOffsetRef.current.x += e.nativeEvent.translationX;
      lastOffsetRef.current.y += e.nativeEvent.translationY;
      translateX.setOffset(lastOffsetRef.current.x);
      translateX.setValue(0);
      translateY.setOffset(lastOffsetRef.current.y);
      translateY.setValue(0);
    }
  };

  const handleResetZoom = useCallback(() => {
    lastScaleRef.current = 1;
    baseScale.setValue(1);
    pinchScale.setValue(1);
    lastOffsetRef.current = { x: 0, y: 0 };
    translateX.setOffset(0); translateX.setValue(0);
    translateY.setOffset(0); translateY.setValue(0);
    setIsZoomed(false);
  }, []);

  const itemsMapRef = useRef<Map<string, HeatmapItem>>(new Map());
  const subscribedRef = useRef<string[]>([]);

  /* ── Load data from REST API ── */
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      setSelectedItem(null);
      setActiveSector(null);
      setActiveWatchlistId(null);
      setWatchlistTickers(null);

      if (subscribedRef.current.length > 0) {
        marketDataService.unsubscribeFromSymbols(subscribedRef.current, realtimeCallback);
        subscribedRef.current = [];
      }
      itemsMapRef.current.clear();

      try {
        const data = await heatmapService.getHeatmapData(exchange ?? undefined);
        if (cancelled) return;

        data.items.forEach(item => itemsMapRef.current.set(item.ticker, item));

        // Extract unique sector names for filter
        const secs = Array.from(
          new Set(data.items.map(i => i.sectorName || 'Khác'))
        ).sort();
        setSectorNames(secs);
        setVersion(v => v + 1);

        const tickers = data.items.map(i => i.ticker);
        if (tickers.length > 0) {
          await marketDataService.subscribeToSymbols(tickers, realtimeCallback);
          subscribedRef.current = tickers;
        }
      } catch (e) {
        console.error('[HeatmapModule] Load error:', e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [exchange]);

  // Cleanup subscriptions on unmount
  useEffect(() => {
    return () => {
      if (subscribedRef.current.length > 0) {
        marketDataService.unsubscribeFromSymbols(subscribedRef.current, realtimeCallback);
      }
    };
  }, []);

  /* ── Throttled real-time updates (500ms) ── */
  const throttleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const realtimeCallback = useCallback((data: MarketSymbolDto) => {
    const ticker = data.ticker?.toUpperCase();
    const existing = itemsMapRef.current.get(ticker);
    if (!existing || !data.lastPrice || data.lastPrice === 0) return;

    const changePercent = data.ratioChange ?? existing.changePercent;

    // Skip no-op updates
    if (
      Math.abs(data.lastPrice - existing.currentPrice) < 0.01 &&
      Math.abs(changePercent - existing.changePercent) < 0.01
    ) return;

    itemsMapRef.current.set(ticker, {
      ...existing,
      currentPrice: data.lastPrice,
      changePercent,
      changeValue: data.change ?? existing.changeValue,
      volume: data.totalVol || existing.volume,
      totalValue: data.totalVal || existing.totalValue,
    });

    if (!throttleRef.current) {
      throttleRef.current = setTimeout(() => {
        throttleRef.current = null;
        setVersion(v => v + 1);
      }, 500);
    }
  }, []);

  /* ── Watchlist selection ── */
  const handleSelectWatchlist = useCallback(async (id: number) => {
    if (activeWatchlistId === id) {
      setActiveWatchlistId(null);
      setWatchlistTickers(null);
      setShowWatchlistModal(false);
      return;
    }
    setIsLoadingWl(true);
    try {
      const res = await watchlistService.getWatchListById(id);
      if (res.isSuccess && res.data) {
        setWatchlistTickers(res.data.tickers.map(t => t.toUpperCase()));
        setActiveWatchlistId(id);
      }
    } catch (e) {
      console.error('[HeatmapModule] Watchlist fetch error:', e);
    } finally {
      setIsLoadingWl(false);
      setShowWatchlistModal(false);
    }
  }, [activeWatchlistId]);

  /* ── Compute treemap layout (respects sector + watchlist filters) ── */
  const { sectorRects, stockRects } = useMemo(() => {
    let items = Array.from(itemsMapRef.current.values());
    if (items.length === 0) return { sectorRects: [], stockRects: [] };

    // Apply watchlist filter first
    if (watchlistTickers && watchlistTickers.length > 0) {
      const set = new Set(watchlistTickers);
      items = items.filter(i => set.has(i.ticker));
    }

    // Apply sector filter
    if (activeSector) {
      items = items.filter(i => (i.sectorName || 'Khác') === activeSector);
    }

    const sectorMap = new Map<string, SectorGroup>();
    items.forEach(item => {
      const key = item.sectorName || 'Khác';
      const val = item.totalValue > 0 ? item.totalValue : item.volume * item.currentPrice;
      const existing = sectorMap.get(key);
      if (existing) {
        existing.value += val;
        existing.stocks.push(item);
      } else {
        sectorMap.set(key, { name: key, value: val, stocks: [item] });
      }
    });

    const sectors = Array.from(sectorMap.values()).filter(s => s.value > 0);
    return computeHeatmapLayout(sectors, mapWidth || 300, HEATMAP_H);
  }, [version, activeSector, watchlistTickers, mapWidth]);

  /* ── Helpers ── */
  const fmtPrice = (v: number) => v > 0 ? (v / 1000).toFixed(2) : '--';
  const fmtPct = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;

  const handleStockPress = useCallback((ticker: string) => {
    const item = itemsMapRef.current.get(ticker);
    if (item) setSelectedItem(item);
  }, []);

  /* ── Render ── */
  return (
    <View style={{ borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>

      {/* ── Filters row: Exchange + Sector + Watchlist ── */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8,
        borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
      }}>
        {/* Exchange dropdown button */}
        <TouchableOpacity
          onPress={() => setShowExchangeModal(true)}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 3,
            paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
            borderWidth: 1,
            borderColor: exchange ? Primary[500] : 'rgba(255,255,255,0.1)',
            backgroundColor: exchange ? Primary[500] + '22' : 'transparent',
            flex: 1,
          }}
        >
          <Text style={{
            fontSize: 11, fontWeight: '600', flex: 1,
            color: exchange ? Primary[400] : Neutral.gray500,
          }} numberOfLines={1}>
            {EXCHANGE_OPTIONS.find(o => o.value === exchange)?.label ?? 'Tất cả'}
          </Text>
          <Text style={{ color: Neutral.gray500, fontSize: 8 }}>▼</Text>
        </TouchableOpacity>

        {/* Sector filter button */}
        <TouchableOpacity
          onPress={() => setShowSectorModal(true)}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 4,
            paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
            borderWidth: 1,
            borderColor: activeSector ? Primary[500] : 'rgba(255,255,255,0.1)',
            backgroundColor: activeSector ? Primary[500] + '22' : 'transparent',
            flex: 1,
          }}
        >
          <Text style={{
            fontSize: 11, fontWeight: '600',
            color: activeSector ? Primary[400] : Neutral.gray500,
            flexShrink: 1,
          }} numberOfLines={1}>
            {activeSector ? activeSector : 'Tất cả ngành'}
          </Text>
          {activeSector && (
            <TouchableOpacity
              onPress={(e) => { e.stopPropagation?.(); setActiveSector(null); }}
              hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
            >
              <Text style={{ color: Neutral.gray500, fontSize: 13, marginLeft: 2 }}>×</Text>
            </TouchableOpacity>
          )}
        </TouchableOpacity>

        {/* Watchlist filter button */}
        <TouchableOpacity
          onPress={() => { fetchWatchlists(); setShowWatchlistModal(true); }}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 4,
            paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
            borderWidth: 1,
            borderColor: activeWatchlistId ? Primary[500] : 'rgba(255,255,255,0.1)',
            backgroundColor: activeWatchlistId ? Primary[500] + '22' : 'transparent',
            flex: 1,
          }}
        >
          <Text style={{
            fontSize: 11, fontWeight: '600',
            color: activeWatchlistId ? Primary[400] : Neutral.gray500,
            flexShrink: 1,
          }} numberOfLines={1}>
            {activeWatchlistId
              ? (watchlists.find(w => w.id === activeWatchlistId)?.name ?? 'Watchlist')
              : 'Watchlist'}
          </Text>
          {activeWatchlistId && (
            <TouchableOpacity
              onPress={(e) => { e.stopPropagation?.(); setActiveWatchlistId(null); setWatchlistTickers(null); }}
              hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
            >
              <Text style={{ color: Neutral.gray500, fontSize: 13, marginLeft: 2 }}>×</Text>
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      </View>

      {/* ── Exchange picker modal ── */}
      <Modal visible={showExchangeModal} transparent animationType="fade" onRequestClose={() => setShowExchangeModal(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', paddingHorizontal: 24 }}
          activeOpacity={1}
          onPress={() => setShowExchangeModal(false)}
        >
          <View style={{ backgroundColor: darkColors.bgScreen, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14, padding: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' }}>
              Chọn sàn
            </Text>
            {EXCHANGE_OPTIONS.map(opt => (
              <TouchableOpacity
                key={String(opt.value)}
                onPress={() => { setExchange(opt.value); setShowExchangeModal(false); }}
                style={{
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                  paddingHorizontal: 14, paddingVertical: 12,
                  borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
                  backgroundColor: exchange === opt.value ? Primary[500] + '18' : 'transparent',
                }}
              >
                <Text style={{ color: exchange === opt.value ? Primary[400] : Neutral.gray400, fontSize: 13 }}>{opt.label}</Text>
                {exchange === opt.value && <Text style={{ color: Primary[400], fontSize: 16 }}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ── Sector picker modal ── */}
      <Modal visible={showSectorModal} transparent animationType="fade" onRequestClose={() => setShowSectorModal(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', paddingHorizontal: 24 }}
          activeOpacity={1}
          onPress={() => setShowSectorModal(false)}
        >
          <View style={{ backgroundColor: darkColors.bgScreen, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14, padding: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' }}>
              Chọn ngành
            </Text>
            <ScrollView style={{ maxHeight: 350 }} keyboardShouldPersistTaps="handled">
              {/* All sectors option */}
              <TouchableOpacity
                onPress={() => { setActiveSector(null); setShowSectorModal(false); }}
                style={{
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                  paddingHorizontal: 14, paddingVertical: 11,
                  borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
                  backgroundColor: !activeSector ? Primary[500] + '18' : 'transparent',
                }}
              >
                <Text style={{ color: !activeSector ? Primary[400] : Neutral.gray400, fontSize: 13 }}>Tất cả ngành</Text>
                {!activeSector && <Text style={{ color: Primary[400], fontSize: 16 }}>✓</Text>}
              </TouchableOpacity>
              {sectorNames.map(sec => (
                <TouchableOpacity
                  key={sec}
                  onPress={() => { setActiveSector(sec); setShowSectorModal(false); }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                    paddingHorizontal: 14, paddingVertical: 11,
                    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
                    backgroundColor: activeSector === sec ? Primary[500] + '18' : 'transparent',
                  }}
                >
                  <Text style={{ color: activeSector === sec ? Primary[400] : Neutral.gray400, fontSize: 13 }}>{sec}</Text>
                  {activeSector === sec && <Text style={{ color: Primary[400], fontSize: 16 }}>✓</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ── Watchlist picker modal ── */}
      <Modal visible={showWatchlistModal} transparent animationType="fade" onRequestClose={() => setShowWatchlistModal(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', paddingHorizontal: 24 }}
          activeOpacity={1}
          onPress={() => setShowWatchlistModal(false)}
        >
          <View style={{ backgroundColor: darkColors.bgScreen, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14, padding: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' }}>
              Chọn Watchlist
            </Text>
            {isLoadingWl ? (
              <View style={{ padding: 30, alignItems: 'center' }}>
                <ActivityIndicator color={Primary[400]} />
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 300 }} keyboardShouldPersistTaps="handled">
                <TouchableOpacity
                  onPress={() => { setActiveWatchlistId(null); setWatchlistTickers(null); setShowWatchlistModal(false); }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                    paddingHorizontal: 14, paddingVertical: 11,
                    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
                    backgroundColor: !activeWatchlistId ? Primary[500] + '18' : 'transparent',
                  }}
                >
                  <Text style={{ color: !activeWatchlistId ? Primary[400] : Neutral.gray400, fontSize: 13 }}>Tất cả cổ phiếu</Text>
                  {!activeWatchlistId && <Text style={{ color: Primary[400], fontSize: 16 }}>✓</Text>}
                </TouchableOpacity>
                {watchlists.map(wl => (
                  <TouchableOpacity
                    key={wl.id}
                    onPress={() => handleSelectWatchlist(wl.id)}
                    style={{
                      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                      paddingHorizontal: 14, paddingVertical: 11,
                      borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
                      backgroundColor: activeWatchlistId === wl.id ? Primary[500] + '18' : 'transparent',
                    }}
                  >
                    <View>
                      <Text style={{ color: activeWatchlistId === wl.id ? Primary[400] : Neutral.gray400, fontSize: 13 }}>{wl.name}</Text>
                      <Text style={{ color: Neutral.gray600, fontSize: 10, marginTop: 1 }}>{wl.tickerCount} mã</Text>
                    </View>
                    {activeWatchlistId === wl.id && <Text style={{ color: Primary[400], fontSize: 16 }}>✓</Text>}
                  </TouchableOpacity>
                ))}
                {watchlists.length === 0 && (
                  <Text style={{ color: Neutral.gray600, fontSize: 12, padding: 16, textAlign: 'center' }}>Chưa có watchlist nào</Text>
                )}
              </ScrollView>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ── Selected stock info bar ── */}
      {selectedItem && (
        <View style={{
          flexDirection: 'row', alignItems: 'center', gap: 8,
          marginHorizontal: 14, marginTop: 8, marginBottom: 2,
          backgroundColor: darkColors.bgScreen,
          borderRadius: 8, padding: 8,
          borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
        }}>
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
            <Text style={{
              color: getCellColor(selectedItem.changePercent),
              fontWeight: '700', fontSize: 13,
            }}>
              {fmtPrice(selectedItem.currentPrice)}
            </Text>
            <View style={{
              backgroundColor: getCellColor(selectedItem.changePercent) + '26',
              borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2,
            }}>
              <Text style={{
                color: getCellColor(selectedItem.changePercent),
                fontWeight: '700', fontSize: 11,
              }}>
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

      {/* ── Treemap ── */}
      <View
        style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 14, overflow: 'hidden' }}
        onLayout={e => {
          const w = e.nativeEvent.layout.width - 28; // subtract paddingHorizontal 14*2
          if (w > 0 && w !== mapWidth) setMapWidth(w);
        }}
      >
        {isZoomed && (
          <TouchableOpacity
            onPress={handleResetZoom}
            style={{
              position: 'absolute', top: 12, right: 18, zIndex: 10,
              backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 6,
              paddingHorizontal: 8, paddingVertical: 4,
              borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '600' }}>↺ Reset</Text>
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
          <PanGestureHandler
            onGestureEvent={onPanGestureEvent}
            onHandlerStateChange={onPanStateChange}
            minPointers={2}
            maxPointers={2}
            enabled={isZoomed}
          >
            <Animated.View>
              <PinchGestureHandler
                onGestureEvent={onPinchGestureEvent}
                onHandlerStateChange={onPinchStateChange}
              >
                <Animated.View style={[{ width: mapWidth || '100%', height: HEATMAP_H }, {
                  transform: [{ translateX }, { translateY }, { scale: mapScale }],
                }]}>

            {/* Sector backgrounds + labels (depth 0) */}
            {sectorRects.map(sec => (
              <View
                key={`sec-${sec.id}`}
                style={{
                  position: 'absolute',
                  left: sec.x, top: sec.y,
                  width: Math.max(sec.w, 0),
                  height: Math.max(sec.h, 0),
                  backgroundColor: 'rgba(13, 13, 13, 0.95)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                  overflow: 'hidden',
                }}
              >
                {sec.w > 40 && (
                  <Text style={{
                    color: 'rgba(255,255,255,0.55)',
                    fontSize: Math.min(11, Math.max(8, sec.w / 12)),
                    fontWeight: '600',
                    paddingHorizontal: 3,
                    paddingTop: 2,
                    lineHeight: SECTOR_HEADER_H - 2,
                  }} numberOfLines={1}>
                    {sec.id}
                  </Text>
                )}
              </View>
            ))}

            {/* Stock cells (depth 1) */}
            {stockRects.map(rect => {
              const item = itemsMapRef.current.get(rect.id);
              const pct = item?.changePercent ?? 0;
              const color = getCellColor(pct);
              const cw = Math.max(rect.w - CELL_GAP * 2, 0);
              const ch = Math.max(rect.h - CELL_GAP * 2, 0);
              const showTicker = cw >= 28 && ch >= 14;
              const showPct = cw >= 34 && ch >= 28;

              return (
                <TouchableOpacity
                  key={`stk-${rect.id}`}
                  onPress={() => handleStockPress(rect.id)}
                  activeOpacity={0.75}
                  style={{
                    position: 'absolute',
                    left: rect.x + CELL_GAP,
                    top: rect.y + CELL_GAP,
                    width: cw,
                    height: ch,
                    backgroundColor: color,
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {showTicker && (
                    <Text
                      style={{
                        color: '#fff',
                        fontSize: Math.min(11, Math.max(7, cw / 5)),
                        fontWeight: '700',
                        lineHeight: Math.min(14, ch * 0.45),
                        textShadowColor: 'rgba(0,0,0,0.4)',
                        textShadowOffset: { width: 0, height: 1 },
                        textShadowRadius: 2,
                      }}
                      numberOfLines={1}
                    >
                      {rect.id}
                    </Text>
                  )}
                  {showPct && (
                    <Text
                      style={{
                        color: 'rgba(255,255,255,0.92)',
                        fontSize: Math.min(9, Math.max(7, cw / 6)),
                        lineHeight: 11,
                        textShadowColor: 'rgba(0,0,0,0.3)',
                        textShadowOffset: { width: 0, height: 1 },
                        textShadowRadius: 2,
                      }}
                      numberOfLines={1}
                    >
                      {pct >= 0 ? '+' : ''}{pct.toFixed(2)}%
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </Animated.View>
              </PinchGestureHandler>
            </Animated.View>
          </PanGestureHandler>
        )}
      </View>

      {/* ── Color legend — removed ── */}
    </View>
  );
};
