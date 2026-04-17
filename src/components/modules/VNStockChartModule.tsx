/**
 * VNStockChartModule - Biểu đồ nến (Candlestick) cổ phiếu Việt Nam
 * - Dữ liệu lịch sử: REST GET /api/Ohlcv/{ticker}
 * - Dữ liệu realtime: SignalR ReceiveOhlcvUpdate
 * - Vẽ biểu đồ bằng react-native-svg (KHÔNG dùng TradingView / WebView)
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  Dimensions,
  Platform,
  ScrollView,
} from 'react-native';
import Svg, { Rect, Line, Text as SvgText } from 'react-native-svg';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary, Neutral, Stock, darkColors } from '@/constants';
import { useMarketData } from '@/context';
import symbolService from '@/services/symbolService';
import ohlcvService, { OhlcvDataPoint, OhlcvCandle, OhlcvTimeframe, getInitialPageRange, getMorePageRange } from '@/services/ohlcvService';
import marketDataService from '@/services/marketDataService';
import { SimpleSymbolDto } from '@/types/symbol';

/* ─────────────────────── Constants ─────────────────────── */

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MODULE_PADDING = 14;
const CHART_W = SCREEN_WIDTH - MODULE_PADDING * 2 - 16;
const CHART_H = 220;
const Y_LABEL_W = 52;
const SCROLL_AREA_W = CHART_W - Y_LABEL_W;
const CHART_PAD_TOP = 12;
const CHART_PAD_BOTTOM = 8;
const INNER_H = CHART_H - CHART_PAD_TOP - CHART_PAD_BOTTOM;
const CANDLE_SLOT_W = 8;
const CANDLE_BODY_W = 5;

/* ─────────────────────── Timeframe tabs ─────────────────────── */

type TabKey = '1m' | '5p' | '1h' | '1d' | '1w' | '1M';
const TABS: { label: string; key: TabKey; tf: OhlcvTimeframe }[] = [
  { label: '1P', key: '1m', tf: 'M1' },
  { label: '5P', key: '5p', tf: 'M5' },
  { label: '1H', key: '1h', tf: 'H1' },
  { label: '1D', key: '1d', tf: 'D1' },
  { label: '1W', key: '1w', tf: 'W1' },
  { label: '1T', key: '1M', tf: 'MN1' },
];

/* ─────────────────────── Candle Tooltip ─────────────────────── */

const CandleTooltip: React.FC<{
  candle: OhlcvDataPoint;
  onClose: () => void;
}> = ({ candle, onClose }) => {
  const fmtP = (v: number) => (v / 1000).toFixed(2);
  const d = new Date(candle.time);
  const isGreen = candle.close >= candle.open;
  const dateStr =
    d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
    + '  '
    + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const fmtVol = (v: number) =>
    v >= 1_000_000 ? `${(v / 1_000_000).toFixed(2)}Tr`
    : v >= 1_000 ? `${(v / 1_000).toFixed(0)}N`
    : String(v);
  const cols: { label: string; value: string; color?: string }[] = [
    { label: 'Mở', value: fmtP(candle.open) },
    { label: 'Cao', value: fmtP(candle.high), color: Stock.increase },
    { label: 'Thấp', value: fmtP(candle.low), color: Stock.decrease },
    { label: 'Đóng', value: fmtP(candle.close), color: isGreen ? Stock.increase : Stock.decrease },
    { label: 'KL', value: fmtVol(candle.volume) },
  ];
  return (
    <View style={{
      borderRadius: 10, padding: 10, marginBottom: 6,
      backgroundColor: darkColors.bgScreen,
      borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
      flexDirection: 'row', alignItems: 'center',
    }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: Neutral.gray500, fontSize: 9, marginBottom: 5 }}>{dateStr}</Text>
        <View style={{ flexDirection: 'row', gap: 14 }}>
          {cols.map(col => (
            <View key={col.label} style={{ alignItems: 'center' }}>
              <Text style={{ color: Neutral.gray600, fontSize: 9 }}>{col.label}</Text>
              <Text style={{ color: col.color ?? '#e2e8f0', fontSize: 11, fontWeight: '700' }}>
                {col.value}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
        <Text style={{ color: Neutral.gray500, fontSize: 18, paddingHorizontal: 6, lineHeight: 22 }}>×</Text>
      </TouchableOpacity>
    </View>
  );
};

/* ─────────────────────── SVG Candlestick Chart ─────────────────────── */

const CandlestickChart: React.FC<{
  candles: OhlcvDataPoint[];
  referencePrice: number;
  onReachLeftEdge?: () => void;
  isLoadingMore?: boolean;
  pendingPrependCountRef: React.MutableRefObject<number>;
}> = ({ candles, referencePrice, onReachLeftEdge, isLoadingMore = false, pendingPrependCountRef }) => {
  const scrollRef = useRef<ScrollView>(null);
  // Tracks horizontal scroll offset so we can adjust after prepend
  const scrollXRef = useRef(0);

  // Zoom: candle slot width (px), range 4–24
  const [slotW, setSlotW] = useState(CANDLE_SLOT_W);
  // Ref kept in sync so effects can read current slotW without adding it to deps
  const slotWRef = useRef(CANDLE_SLOT_W);
  slotWRef.current = slotW;
  const baseSlotW = useRef(CANDLE_SLOT_W);

  // Tapped candle for info tooltip
  const [selectedCandle, setSelectedCandle] = useState<OhlcvDataPoint | null>(null);

  // Pinch-to-zoom gesture
  const pinchGesture = Gesture.Pinch()
    .runOnJS(true)
    .onStart(() => { baseSlotW.current = slotW; })
    .onUpdate((e) => {
      setSlotW(Math.min(24, Math.max(4, baseSlotW.current * e.scale)));
    });

  // Maintain scroll when prepending; scroll to end on initial load / realtime append
  useEffect(() => {
    const prependCount = pendingPrependCountRef.current;
    if (prependCount > 0) {
      // Compensate for newly prepended candles shifting existing content right
      const addedWidth = prependCount * slotWRef.current;
      const curX = scrollXRef.current;
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ x: curX + addedWidth, animated: false });
      });
      pendingPrependCountRef.current = 0;
    } else if (candles.length > 0) {
      // Initial load or realtime append — show the latest candle
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 80);
    }
  }, [candles.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (candles.length === 0) {
    return (
      <View style={{ width: CHART_W, height: CHART_H, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={Primary[400]} size="small" />
        <Text style={{ color: Neutral.gray600, fontSize: 12, marginTop: 8 }}>Đang tải dữ liệu…</Text>
      </View>
    );
  }

  const bodyW = Math.max(1, slotW * 0.625);
  const N = candles.length;
  const totalCandleW = Math.max(N * slotW, SCROLL_AREA_W);

  // Price range from ALL candles
  const minP = Math.min(...candles.map(c => c.low), referencePrice > 0 ? referencePrice : Infinity);
  const maxP = Math.max(...candles.map(c => c.high), referencePrice > 0 ? referencePrice : 0);
  const priceRange = maxP - minP || 1;
  const pad = priceRange * 0.05;
  const lo = minP - pad;
  const hi = maxP + pad;
  const range = hi - lo;

  const priceToY = (p: number) => CHART_PAD_TOP + (1 - (p - lo) / range) * INNER_H;
  const fmtP = (v: number) => (v / 1000).toFixed(2);

  const gridLevels = [0, 0.25, 0.5, 0.75, 1].map(f => lo + f * range);
  const refY = referencePrice > 0 ? priceToY(referencePrice) : -1;

  return (
    <View>
      {/* Candle info tooltip */}
      {selectedCandle && (
        <CandleTooltip candle={selectedCandle} onClose={() => setSelectedCandle(null)} />
      )}

      {/* Chart: pinch wrapper → row(scroll + y-axis) */}
      <GestureDetector gesture={pinchGesture}>
          <View style={{ flexDirection: 'row', height: CHART_H }}>
            {/* Loading-more spinner on the left edge */}
            {isLoadingMore && (
              <View style={{
                position: 'absolute', left: 0, top: 0, bottom: 0, width: 36,
                alignItems: 'center', justifyContent: 'center',
                backgroundColor: 'rgba(13,13,13,0.7)',
                zIndex: 1,
              }}>
                <ActivityIndicator size="small" color={Primary[400]} />
              </View>
            )}
            {/* ─ Scrollable candle area ─ */}
          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ width: SCROLL_AREA_W }}
            bounces={false}
            decelerationRate="normal"
            scrollEventThrottle={100}
            onScroll={(e) => {
              const x = e.nativeEvent.contentOffset.x;
              scrollXRef.current = x;
              // Trigger lazy load when user scrolls near the left edge
              if (x < 80) {
                onReachLeftEdge?.();
              }
            }}
          >
            <Svg width={totalCandleW} height={CHART_H}>
              {/* Horizontal grid lines */}
              {gridLevels.map((price, idx) => (
                <Line key={idx} x1={0} y1={priceToY(price)} x2={totalCandleW} y2={priceToY(price)}
                  stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
              ))}

              {/* Reference price (TC) dashed line */}
              {refY > 0 && (
                <Line x1={0} y1={refY} x2={totalCandleW} y2={refY}
                  stroke={Stock.reference} strokeWidth={1} strokeDasharray="5,3" />
              )}

              {/* Candles */}
              {candles.map((candle, i) => {
                const cx = i * slotW + slotW / 2;
                const isGreen = candle.close >= candle.open;
                const color = isGreen ? Stock.increase : Stock.decrease;
                const bodyTop = priceToY(Math.max(candle.open, candle.close));
                const bodyBottom = priceToY(Math.min(candle.open, candle.close));
                const wickTop = priceToY(candle.high);
                const wickBottom = priceToY(candle.low);
                const bodyH = Math.max(1, bodyBottom - bodyTop);
                const isSelected = selectedCandle?.time === candle.time;

                return (
                  <React.Fragment key={candle.time}>
                    {/* Invisible full-height hit area for tap */}
                    <Rect
                      x={i * slotW} y={0}
                      width={slotW} height={CHART_H}
                      fill={isSelected ? 'rgba(255,255,255,0.05)' : 'transparent'}
                      onPress={() =>
                        setSelectedCandle(prev => prev?.time === candle.time ? null : candle)
                      }
                    />
                    {/* Wick */}
                    <Line x1={cx} y1={wickTop} x2={cx} y2={wickBottom}
                      stroke={isSelected ? '#fff' : color}
                      strokeWidth={isSelected ? 1.5 : 1} />
                    {/* Body */}
                    <Rect
                      x={cx - bodyW / 2} y={bodyTop}
                      width={bodyW} height={bodyH}
                      fill={isSelected ? Neutral.white : color}
                      fillOpacity={isSelected ? 1 : isGreen ? 1 : 0.85}
                    />
                  </React.Fragment>
                );
              })}
            </Svg>
          </ScrollView>

          {/* ─ Fixed Y-axis panel ─ */}
          <Svg width={Y_LABEL_W} height={CHART_H}>
            <Line x1={0} y1={0} x2={0} y2={CHART_H}
              stroke="rgba(255,255,255,0.08)" strokeWidth={1} />
            {gridLevels.map((price, idx) => {
              const y = priceToY(price);
              if (y < CHART_PAD_TOP - 6 || y > CHART_PAD_TOP + INNER_H + 6) return null;
              return (
                <SvgText key={idx} x={Y_LABEL_W - 3} y={y + 3}
                  fontSize={9} fill={Neutral.gray400} textAnchor="end">
                  {fmtP(price)}
                </SvgText>
              );
            })}
            {refY > 0 && refY >= CHART_PAD_TOP && refY <= CHART_PAD_TOP + INNER_H && (
              <SvgText x={Y_LABEL_W - 3} y={refY - 2}
                fontSize={9} fill={Stock.reference} textAnchor="end">TC</SvgText>
            )}
          </Svg>
        </View>
      </GestureDetector>
    </View>
  );
};

/* ─────────────────────── Main Component ─────────────────────── */

interface VNStockChartModuleProps {
  initialTicker?: string;
}

export const VNStockChartModule: React.FC<VNStockChartModuleProps> = ({ initialTicker }) => {
  const { getSymbolData, subscribeToSymbols, unsubscribeFromSymbols, isConnected } = useMarketData();

  // Ticker state
  const defaultTicker = initialTicker?.toUpperCase() ?? 'FPT';
  const [ticker, setTicker] = useState(defaultTicker);
  const [inputText, setInputText] = useState(defaultTicker);
  const [searchResults, setSearchResults] = useState<SimpleSymbolDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Timeframe
  const [activeTab, setActiveTab] = useState<TabKey>('1d');
  const currentTf = TABS.find(t => t.key === activeTab)!.tf;

  // OHLCV candle data
  const [candles, setCandles] = useState<OhlcvDataPoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Lazy-load state
  const oldestDateRef = useRef<string | null>(null);
  const hasMoreRef = useRef(true);
  const isLoadingMoreRef = useRef(false);
  const pendingPrependCountRef = useRef(0);

  // Track prev ticker/tf for cleanup
  const prevTickerRef = useRef('');
  const prevTfRef = useRef('');
  const ohlcvCallbackRef = useRef<((c: OhlcvCandle) => void) | null>(null);

  /** Fetches older candles and prepends them; preserves scroll position via pendingPrependCountRef. */
  const handleLoadMore = useCallback(async () => {
    if (isLoadingMoreRef.current || !hasMoreRef.current || !oldestDateRef.current) return;
    isLoadingMoreRef.current = true;
    setIsLoadingMore(true);
    try {
      const { fromDate, toDate } = getMorePageRange(currentTf, oldestDateRef.current);
      const moreData = await ohlcvService.fetchOhlcv(ticker, currentTf, fromDate, toDate);
      if (moreData.length === 0) {
        hasMoreRef.current = false;
      } else {
        oldestDateRef.current = new Date(moreData[0].time).toISOString().split('T')[0];
        setCandles(prev => {
          // Deduplicate: exclude any candle whose time already exists in the current array
          const existingTimes = new Set(prev.map(c => c.time));
          const unique = moreData.filter(c => !existingTimes.has(c.time));
          pendingPrependCountRef.current = unique.length;
          return unique.length > 0 ? [...unique, ...prev] : prev;
        });
        if (moreData.length < 5) hasMoreRef.current = false;
      }
    } finally {
      isLoadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [ticker, currentTf]);

  /* ── 1. Subscribe to ticker price (for price card) ── */
  useEffect(() => {
    const prev = prevTickerRef.current;
    if (prev && prev !== ticker) unsubscribeFromSymbols([prev]);
    prevTickerRef.current = ticker;
    subscribeToSymbols([ticker]);
  }, [ticker]);

  /* ── 2. Fetch historical OHLCV + subscribe to realtime candles ── */
  useEffect(() => {
    let cancelled = false;

    // Unsubscribe from previous OHLCV stream
    if (ohlcvCallbackRef.current && prevTfRef.current) {
      marketDataService.unsubscribeFromOhlcv(
        prevTickerRef.current || ticker,
        prevTfRef.current,
        ohlcvCallbackRef.current,
      );
    }
    prevTfRef.current = currentTf;

    // --- Fetch historical data (initial page only) ---
    setIsLoadingChart(true);
    setCandles([]);
    oldestDateRef.current = null;
    hasMoreRef.current = true;

    const { fromDate, toDate } = getInitialPageRange(currentTf);
    ohlcvService.fetchOhlcv(ticker, currentTf, fromDate, toDate).then(data => {
      if (!cancelled) {
        setCandles(data);
        setIsLoadingChart(false);
        if (data.length > 0) {
          oldestDateRef.current = new Date(data[0].time).toISOString().split('T')[0];
        }
        hasMoreRef.current = data.length >= 5;
      }
    });

    // --- Subscribe to real-time candle updates ---
    const onCandle = (candle: OhlcvCandle) => {
      if (cancelled) return;
      // Convert backend units → same format as REST data (time ms, raw price)
      const point: OhlcvDataPoint = {
        time: new Date(candle.startTime).getTime(),
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volume,
      };
      setCandles(prev => {
        if (prev.length === 0) return [point];
        const last = prev[prev.length - 1];
        if (last.time === point.time) {
          // Update in-progress candle
          return [...prev.slice(0, -1), point];
        }
        // New candle
        return [...prev, point];
      });
    };
    ohlcvCallbackRef.current = onCandle;
    marketDataService.subscribeToOhlcv(ticker, currentTf, onCandle);

    return () => {
      cancelled = true;
      marketDataService.unsubscribeFromOhlcv(ticker, currentTf, onCandle);
    };
  }, [ticker, currentTf]);

  /* ── Symbol search (debounced) ── */
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearchInput = (text: string) => {
    const upper = text.toUpperCase();
    setInputText(upper);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!upper.trim()) { setShowDropdown(false); return; }
    searchTimerRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await symbolService.searchSymbols({ searchTerm: upper, pageSize: 10 });
        if (res.isSuccess && res.data?.items) {
          setSearchResults(res.data.items);
          setShowDropdown(true);
        }
      } catch { /* ignore */ } finally {
        setIsSearching(false);
      }
    }, 350);
  };

  const selectTicker = useCallback((t: string) => {
    const upper = t.toUpperCase();
    setTicker(upper);
    setInputText(upper);
    setShowDropdown(false);
    Keyboard.dismiss();
  }, []);

  const applySearch = () => {
    const t = inputText.trim();
    if (t) selectTicker(t);
  };

  /* ── Price card values ── */
  const data = getSymbolData(ticker);
  const lastPrice = data?.lastPrice ?? 0;
  const referencePrice = data?.referencePrice ?? 0;
  const change = data?.change ?? 0;
  const ratioChange = data?.ratioChange ?? 0;
  const isUp = change >= 0;
  const priceColor = !referencePrice ? Primary[400]
    : lastPrice > referencePrice ? Stock.increase
    : lastPrice < referencePrice ? Stock.decrease
    : Stock.reference;

  const fmtPrice = (v: number) => v > 0 ? (v / 1000).toFixed(2) : '--';
  const fmtVol = (v: number) =>
    v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}Tr`
    : v >= 1_000 ? `${(v / 1_000).toFixed(1)}N`
    : v > 0 ? String(v) : '-';

  return (
    <View style={{ borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>

      {/* ── Header: search ── */}
      <View
        style={{ padding: MODULE_PADDING, gap: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' }}
      >
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{
            flex: 1, flexDirection: 'row', alignItems: 'center',
            backgroundColor: 'rgba(255,255,255,0.07)',
            borderRadius: 10, borderWidth: 1, borderColor: Primary[500] + '55',
            paddingHorizontal: 12,
            paddingVertical: Platform.OS === 'ios' ? 9 : 5,
          }}>
            <TextInput
              value={inputText}
              onChangeText={handleSearchInput}
              onSubmitEditing={applySearch}
              placeholder="Tìm mã CK…"
              placeholderTextColor={Neutral.gray600}
              autoCapitalize="characters"
              returnKeyType="search"
              style={{ flex: 1, color: '#fff', fontSize: 15, fontWeight: '700', letterSpacing: 0.5 }}
            />
            {isSearching && <ActivityIndicator size="small" color={Primary[400]} />}
          </View>
          <TouchableOpacity
            onPress={applySearch}
            style={{ backgroundColor: Primary[500], borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' }}
          >
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>Xem</Text>
          </TouchableOpacity>
        </View>

        {/* Dropdown */}
        {showDropdown && searchResults.length > 0 && (
          <View style={{
            backgroundColor: darkColors.bgScreen, borderRadius: 10,
            borderWidth: 1, borderColor: 'rgba(74,222,128,0.15)',
            maxHeight: 180, overflow: 'hidden',
          }}>
            {searchResults.map(item => (
              <TouchableOpacity
                key={item.ticker}
                onPress={() => selectTicker(item.ticker)}
                style={{
                  flexDirection: 'row', alignItems: 'center',
                  paddingHorizontal: 14, paddingVertical: 10,
                  borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
                }}
              >
                <Text style={{ color: Primary[500] + '88', fontWeight: '700', fontSize: 14, width: 52 }}>{item.ticker}</Text>
                <Text style={{ color: Neutral.gray400, fontSize: 12, flex: 1 }} numberOfLines={1}>
                  {item.viCompanyName ?? item.enCompanyName ?? ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* ── Price card ── */}
      <View style={{ padding: MODULE_PADDING, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 8 }}>
              <Text style={{ color: '#fff', fontSize: 20, fontWeight: 'bold' }}>{ticker}</Text>
              <View style={{ backgroundColor: Primary[500] + '22', borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 1, borderColor: Primary[500] + '55' }}>
                <Text style={{ color: Primary[400], fontSize: 11, fontWeight: '600' }}>HOSE</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: isConnected ? Stock.increase : Neutral.gray500 }} />
                <Text style={{ color: Neutral.gray600, fontSize: 10 }}>{isConnected ? 'Live' : 'Offline'}</Text>
              </View>
            </View>
            <Text style={{ color: priceColor, fontSize: 32, fontWeight: 'bold', letterSpacing: 0.3 }}>
              {fmtPrice(lastPrice)}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              {[`${change >= 0 ? '+' : ''}${(change / 1000).toFixed(2)}`, `${ratioChange >= 0 ? '+' : ''}${ratioChange.toFixed(2)}%`].map((label, i) => (
                <View key={i} style={{
                  backgroundColor: isUp ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
                  borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
                  borderWidth: 1, borderColor: isUp ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)',
                }}>
                  <Text style={{ color: priceColor, fontSize: 13, fontWeight: '700' }}>{label}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 8 }}>
            {[
              { label: 'Sàn', val: fmtPrice(data?.floorPrice ?? 0), color: Stock.floor },
              { label: 'TC', val: fmtPrice(referencePrice), color: Stock.reference },
              { label: 'Trần', val: fmtPrice(data?.ceilingPrice ?? 0), color: Stock.ceiling },
            ].map(item => (
              <View key={item.label} style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: Neutral.gray500, fontSize: 10 }}>{item.label}</Text>
                <Text style={{ color: item.color, fontSize: 13, fontWeight: '700' }}>{item.val}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Stats row - removed */}
      </View>

      {/* ── Timeframe tabs ── */}
      <View style={{ flexDirection: 'row', paddingHorizontal: MODULE_PADDING, paddingTop: 10, gap: 6 }}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={{
              paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
              borderWidth: 1,
              borderColor: activeTab === tab.key ? Primary[500] : 'rgba(255,255,255,0.08)',
              backgroundColor: activeTab === tab.key ? Primary[500] + '22' : 'transparent',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: activeTab === tab.key ? Primary[400] : Neutral.gray500 }}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Candlestick Chart ── */}
      <View style={{ paddingHorizontal: MODULE_PADDING, paddingTop: 8, paddingBottom: MODULE_PADDING }}>
        {isLoadingChart ? (
          <View style={{ height: CHART_H, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={Primary[400]} />
            <Text style={{ color: Neutral.gray500, fontSize: 12, marginTop: 8 }}>Đang tải biểu đồ…</Text>
          </View>
        ) : (
          <CandlestickChart
            candles={candles}
            referencePrice={referencePrice}
            onReachLeftEdge={handleLoadMore}
            isLoadingMore={isLoadingMore}
            pendingPrependCountRef={pendingPrependCountRef}
          />
        )}
      </View>
    </View>
  );
};
