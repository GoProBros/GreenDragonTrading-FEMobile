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
  FlatList,
  Keyboard,
  Dimensions,
  Platform,
  ScrollView,
} from 'react-native';
import Svg, { Rect, Line, Text as SvgText } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary, Neutral, Stock } from '@/constants';
import { useMarketData } from '@/context';
import symbolService from '@/services/symbolService';
import ohlcvService, { OhlcvDataPoint, OhlcvCandle, OhlcvTimeframe } from '@/services/ohlcvService';
import marketDataService from '@/services/marketDataService';
import { SimpleSymbolDto } from '@/types/symbol';

/* ─────────────────────── Constants ─────────────────────── */

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MODULE_PADDING = 14;
const CHART_W = SCREEN_WIDTH - MODULE_PADDING * 2 - 16; // account for outer card padding
const CHART_H = 220;
const Y_LABEL_W = 48;
const DRAW_W = CHART_W - Y_LABEL_W;
const CHART_PAD_TOP = 12;
const CHART_PAD_BOTTOM = 20;
const INNER_H = CHART_H - CHART_PAD_TOP - CHART_PAD_BOTTOM;
const MAX_VISIBLE_CANDLES = 60;

/* ─────────────────────── Timeframe tabs ─────────────────────── */

type TabKey = '5p' | '1h' | '1d' | '1w' | '1M';
const TABS: { label: string; key: TabKey; tf: OhlcvTimeframe }[] = [
  { label: '5P', key: '5p', tf: 'M5' },
  { label: '1H', key: '1h', tf: 'H1' },
  { label: '1D', key: '1d', tf: 'D1' },
  { label: '1W', key: '1w', tf: 'W1' },
  { label: '1T', key: '1M', tf: 'MN1' },
];

/* ─────────────────────── SVG Candlestick Chart ─────────────────────── */

const CandlestickChart: React.FC<{
  candles: OhlcvDataPoint[];
  referencePrice: number;
}> = ({ candles, referencePrice }) => {
  if (candles.length === 0) {
    return (
      <View style={{ width: CHART_W, height: CHART_H, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={Primary[400]} size="small" />
        <Text style={{ color: Neutral.gray600, fontSize: 12, marginTop: 8 }}>Đang tải dữ liệu…</Text>
      </View>
    );
  }

  // Take last N candles for display
  const visible = candles.slice(-MAX_VISIBLE_CANDLES);
  const N = visible.length;

  // Price range with 3% padding
  const allLow = visible.map(c => c.low);
  const allHigh = visible.map(c => c.high);
  const minP = Math.min(...allLow, referencePrice > 0 ? referencePrice : Infinity);
  const maxP = Math.max(...allHigh, referencePrice > 0 ? referencePrice : 0);
  const priceRange = maxP - minP || 1;
  const pad = priceRange * 0.03;
  const lo = minP - pad;
  const hi = maxP + pad;
  const range = hi - lo;

  const priceToY = (p: number) => CHART_PAD_TOP + (1 - (p - lo) / range) * INNER_H;

  const slotW = DRAW_W / N;
  const bodyW = Math.max(1.5, slotW * 0.65);
  const fmtP = (v: number) => (v / 1000).toFixed(2);

  // Y-axis grid levels (4 lines)
  const gridLevels = [0, 0.25, 0.5, 0.75, 1].map(f => lo + f * range);

  // Reference price Y
  const refY = referencePrice > 0 ? priceToY(referencePrice) : -1;

  return (
    <Svg width={CHART_W} height={CHART_H}>
      {/* Grid + Y-axis labels */}
      {gridLevels.map((price, idx) => {
        const y = priceToY(price);
        if (y < CHART_PAD_TOP - 4 || y > CHART_PAD_TOP + INNER_H + 4) return null;
        return (
          <React.Fragment key={idx}>
            <Line
              x1={0} y1={y} x2={DRAW_W} y2={y}
              stroke="rgba(255,255,255,0.06)" strokeWidth={1}
            />
            <SvgText
              x={DRAW_W + 4} y={y + 3}
              fontSize={9} fill={Neutral.gray600}
            >
              {fmtP(price)}
            </SvgText>
          </React.Fragment>
        );
      })}

      {/* Reference price (TC) dashed line */}
      {refY > 0 && (
        <>
          <Line
            x1={0} y1={refY} x2={DRAW_W} y2={refY}
            stroke={Stock.reference} strokeWidth={1}
            strokeDasharray="5,3"
          />
          <SvgText x={DRAW_W - 2} y={refY - 3} fontSize={9} fill={Stock.reference} textAnchor="end">TC</SvgText>
        </>
      )}

      {/* Candles */}
      {visible.map((candle, i) => {
        const cx = i * slotW + slotW / 2;
        const isGreen = candle.close >= candle.open;
        const color = isGreen ? Stock.increase : Stock.decrease;
        const bodyTop = priceToY(Math.max(candle.open, candle.close));
        const bodyBottom = priceToY(Math.min(candle.open, candle.close));
        const wickTop = priceToY(candle.high);
        const wickBottom = priceToY(candle.low);
        const bodyH = Math.max(1, bodyBottom - bodyTop);

        return (
          <React.Fragment key={candle.time}>
            {/* Wick (high-low) */}
            <Line
              x1={cx} y1={wickTop}
              x2={cx} y2={wickBottom}
              stroke={color} strokeWidth={1.2}
            />
            {/* Body (open-close) */}
            <Rect
              x={cx - bodyW / 2}
              y={bodyTop}
              width={bodyW}
              height={bodyH}
              fill={isGreen ? color : color}
              fillOpacity={isGreen ? 1 : 0.85}
            />
          </React.Fragment>
        );
      })}

      {/* X-axis: show date for first and last visible candle */}
      {N > 0 && (
        <>
          <SvgText x={2} y={CHART_H - 4} fontSize={9} fill={Neutral.gray600}>
            {new Date(visible[0].time).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
          </SvgText>
          <SvgText x={DRAW_W - 2} y={CHART_H - 4} fontSize={9} fill={Neutral.gray600} textAnchor="end">
            {new Date(visible[N - 1].time).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
          </SvgText>
        </>
      )}
    </Svg>
  );
};

/* ─────────────────────── Main Component ─────────────────────── */

export const VNStockChartModule: React.FC = () => {
  const { getSymbolData, subscribeToSymbols, unsubscribeFromSymbols, isConnected } = useMarketData();

  // Ticker state
  const [ticker, setTicker] = useState('FPT');
  const [inputText, setInputText] = useState('FPT');
  const [searchResults, setSearchResults] = useState<SimpleSymbolDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Timeframe
  const [activeTab, setActiveTab] = useState<TabKey>('1d');
  const currentTf = TABS.find(t => t.key === activeTab)!.tf;

  // OHLCV candle data
  const [candles, setCandles] = useState<OhlcvDataPoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);

  // Track prev ticker/tf for cleanup
  const prevTickerRef = useRef('');
  const prevTfRef = useRef('');
  const ohlcvCallbackRef = useRef<((c: OhlcvCandle) => void) | null>(null);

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

    // --- Fetch historical data ---
    setIsLoadingChart(true);
    setCandles([]);

    ohlcvService.fetchOhlcv(ticker, currentTf).then(data => {
      if (!cancelled) {
        setCandles(data);
        setIsLoadingChart(false);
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
    v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M`
    : v >= 1_000 ? `${(v / 1_000).toFixed(1)}K`
    : v > 0 ? String(v) : '-';

  return (
    <View style={{ backgroundColor: '#0a0f1a', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(74,222,128,0.1)' }}>

      {/* ── Header: search ── */}
      <LinearGradient
        colors={['rgba(74,222,128,0.08)', 'transparent']}
        style={{ padding: MODULE_PADDING, gap: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(74,222,128,0.08)' }}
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
            backgroundColor: '#141c2b', borderRadius: 10,
            borderWidth: 1, borderColor: 'rgba(74,222,128,0.15)',
            maxHeight: 180, overflow: 'hidden',
          }}>
            <FlatList
              data={searchResults}
              keyExtractor={item => item.ticker}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => selectTicker(item.ticker)}
                  style={{
                    flexDirection: 'row', alignItems: 'center',
                    paddingHorizontal: 14, paddingVertical: 10,
                    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
                  }}
                >
                  <Text style={{ color: Primary[400], fontWeight: '700', fontSize: 14, width: 52 }}>{item.ticker}</Text>
                  <Text style={{ color: Neutral.gray400, fontSize: 12, flex: 1 }} numberOfLines={1}>
                    {item.viCompanyName ?? item.enCompanyName ?? ''}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}
      </LinearGradient>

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

        {/* Stats row */}
        <View style={{ flexDirection: 'row', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', gap: 4 }}>
          {[
            { label: 'Thấp', val: fmtPrice(data?.lowest ?? 0), color: Stock.decrease },
            { label: 'Cao', val: fmtPrice(data?.highest ?? 0), color: Stock.increase },
            { label: 'TB', val: fmtPrice(data?.avgPrice ?? 0), color: Neutral.gray300 },
            { label: 'KL', val: fmtVol(data?.totalVol ?? 0), color: '#fff' },
            { label: 'NN mua', val: fmtVol(data?.fBuyVol ?? 0), color: Stock.increase },
            { label: 'NN bán', val: fmtVol(data?.fSellVol ?? 0), color: Stock.decrease },
          ].map(item => (
            <View key={item.label} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: Neutral.gray500, fontSize: 9, marginBottom: 2 }}>{item.label}</Text>
              <Text style={{ color: item.color, fontSize: 11, fontWeight: '600' }}>{item.val}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ── Timeframe tabs ── */}
      <View style={{ flexDirection: 'row', paddingHorizontal: MODULE_PADDING, paddingTop: 10, gap: 6 }}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={{
              paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8,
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
        <View style={{ flex: 1 }} />
        <Text style={{ color: Neutral.gray600, fontSize: 11, alignSelf: 'center' }}>
          {candles.length > 0 ? `${candles.slice(-MAX_VISIBLE_CANDLES).length} nến` : ''}
        </Text>
      </View>

      {/* ── Candlestick Chart ── */}
      <View style={{ paddingHorizontal: MODULE_PADDING, paddingTop: 8, paddingBottom: MODULE_PADDING }}>
        {isLoadingChart ? (
          <View style={{ height: CHART_H, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={Primary[400]} />
            <Text style={{ color: Neutral.gray500, fontSize: 12, marginTop: 8 }}>Đang tải biểu đồ…</Text>
          </View>
        ) : (
          <CandlestickChart candles={candles} referencePrice={referencePrice} />
        )}
      </View>
    </View>
  );
};
