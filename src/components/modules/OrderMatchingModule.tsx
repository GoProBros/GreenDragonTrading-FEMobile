/**
 * OrderMatchingModule — Khớp Lệnh
 * Real-time matched order feed via SubscribeToTradeUpdates (SignalR)
 * Layout: badge → search → stats (KL/GT/Ref) → table
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ActivityIndicator, FlatList, Keyboard, Platform,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Primary, Neutral, Stock } from '@/constants';
import { useMarketData } from '@/context';
import marketDataService from '@/services/marketDataService';
import symbolService from '@/services/symbolService';
import { SimpleSymbolDto } from '@/types/symbol';
import { RecentTradeDto } from '@/types/marketData';

/* ─── Helpers ─── */
function fmtPrice(raw: number): string {
  if (!raw) return '—';
  return (raw / 1000).toFixed(2);
}

function fmtVol(v: number): string {
  if (!v) return '—';
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}tr`;
  if (v >= 1_000)     return `${(v / 1_000).toFixed(1)}K`;
  return String(v);
}

function fmtVal(v: number): string {
  if (!v) return '—';
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)} tỷ`;
  if (v >= 1_000_000)     return `${(v / 1_000_000).toFixed(1)} triệu`;
  return `${(v / 1_000).toFixed(0)} nghìn`;
}

// Parse SSI side codes: B* = Mua, S* / M* = Bán
function parseSide(raw: string): 'B' | 'S' | 'N' {
  if (!raw) return 'N';
  const u = raw.toUpperCase();
  if (u.startsWith('B')) return 'B';
  if (u.startsWith('S') || u.startsWith('M')) return 'S';
  return 'N';
}

function getPriceColor(price: number, ref: number, ceiling: number, floor: number): string {
  if (!price || !ref) return '#e2e8f0';
  if (ceiling > 0 && price >= ceiling) return '#d97bff';
  if (floor   > 0 && price <= floor)   return '#00c8f8';
  if (price > ref) return Stock.increase;
  if (price < ref) return Stock.decrease;
  return Stock.reference;
}

const MODULE_PADDING = 14;
const MAX_TRADES = 200;
let tradeIdCounter = 0;

interface Trade {
  id: number;
  time: string;
  price: number;
  volume: number;
  side: 'B' | 'S' | 'N';
}

/* ─── Component ─── */
export const OrderMatchingModule: React.FC = () => {
  const { subscribeToSymbols, unsubscribeFromSymbols, getSymbolData, isConnected } = useMarketData();

  const [ticker, setTicker]             = useState('FPT');
  const [inputText, setInputText]       = useState('FPT');
  const [searchResults, setSearchResults] = useState<SimpleSymbolDto[]>([]);
  const [isSearching, setIsSearching]   = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [trades, setTrades]             = useState<Trade[]>([]);

  const prevTickerRef  = useRef('');
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ── Subscribe for stats snapshot (MarketData group) ── */
  useEffect(() => {
    const prev = prevTickerRef.current;
    if (prev && prev !== ticker) unsubscribeFromSymbols([prev]);
    prevTickerRef.current = ticker;
    subscribeToSymbols([ticker]);
  }, [ticker]);

  /* ── Subscribe to trade feed ── */
  useEffect(() => {
    setTrades([]);

    if (!isConnected) return;

    const unsubRecent = marketDataService.onRecentTradesReceived((recent: RecentTradeDto[]) => {
      setTrades(recent.map(t => ({
        id: ++tradeIdCounter,
        time: t.time,
        price: t.price,
        volume: t.volume,
        side: parseSide(t.side),
      })));
    });

    const unsubTrade = marketDataService.onTradeDataReceived((t: RecentTradeDto) => {
      if (t.ticker?.toUpperCase() !== ticker.toUpperCase()) return;
      const entry: Trade = {
        id: ++tradeIdCounter,
        time: t.time || new Date().toLocaleTimeString('vi-VN', { hour12: false }),
        price: t.price,
        volume: t.volume,
        side: parseSide(t.side),
      };
      setTrades(prev => {
        const updated = [entry, ...prev];
        return updated.length > MAX_TRADES ? updated.slice(0, MAX_TRADES) : updated;
      });
    });

    marketDataService.subscribeToTradeUpdates(ticker).catch(() => {});

    return () => {
      unsubRecent();
      unsubTrade();
      marketDataService.unsubscribeFromTradeUpdates(ticker).catch(() => {});
    };
  }, [isConnected, ticker]);

  /* ── Symbol search ── */
  const handleSearchInput = (text: string) => {
    const upper = text.toUpperCase();
    setInputText(upper);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!upper.trim()) { setShowDropdown(false); return; }
    searchTimerRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await symbolService.searchSymbols({ searchTerm: upper, pageSize: 8 });
        if (res.isSuccess && res.data?.items) {
          setSearchResults(res.data.items);
          setShowDropdown(true);
        }
      } catch { /* ignore */ } finally {
        setIsSearching(false);
      }
    }, 300);
  };

  const selectTicker = useCallback((t: string) => {
    const upper = t.toUpperCase();
    setTicker(upper);
    setInputText(upper);
    setShowDropdown(false);
    Keyboard.dismiss();
  }, []);

  /* ── Stats from snapshot ── */
  const snap     = getSymbolData(ticker);
  const totalVol = snap?.totalVol    ?? 0;
  const totalVal = snap?.totalVal    ?? 0;
  const refPrice = snap?.referencePrice ?? 0;
  const ceiling  = snap?.ceilingPrice   ?? 0;
  const floor    = snap?.floorPrice     ?? 0;

  /* ─── Render ─── */
  return (
    <View style={{ borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>

      {/* ── Badge ── */}
      <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 8 }}>
        <View style={{ backgroundColor: Stock.increase, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 4 }}>
          <Text style={{ color: '#000', fontWeight: '800', fontSize: 13, letterSpacing: 0.5 }}>Khớp Lệnh</Text>
        </View>
      </View>

      {/* ── Search ── */}
      <View style={{ paddingHorizontal: MODULE_PADDING, paddingBottom: 10 }}>
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          backgroundColor: 'rgba(255,255,255,0.07)',
          borderRadius: 10, borderWidth: 1, borderColor: Primary[500] + '55',
          paddingHorizontal: 12,
          paddingVertical: Platform.OS === 'ios' ? 9 : 5,
          gap: 6,
        }}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path d="M21 21l-4.35-4.35M17 11A6 6 0 111 11a6 6 0 0116 0z"
              stroke={Neutral.gray500} strokeWidth={2} strokeLinecap="round" />
          </Svg>
          <TextInput
            value={inputText}
            onChangeText={handleSearchInput}
            onSubmitEditing={() => { const t = inputText.trim(); if (t) selectTicker(t); }}
            placeholder="Nhập mã CK…"
            placeholderTextColor={Neutral.gray600}
            autoCapitalize="characters"
            returnKeyType="search"
            style={{ flex: 1, color: '#fff', fontSize: 14, fontWeight: '700', letterSpacing: 0.5 }}
          />
          {isSearching && <ActivityIndicator size="small" color={Primary[400]} />}
        </View>

        {/* Dropdown */}
        {showDropdown && searchResults.length > 0 && (
          <View style={{
            backgroundColor: '#0d0d0d', borderRadius: 10, marginTop: 4,
            borderWidth: 1, borderColor: 'rgba(74,222,128,0.15)',
            maxHeight: 160, overflow: 'hidden',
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
                    paddingHorizontal: 12, paddingVertical: 9,
                    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
                  }}
                >
                  <Text style={{ color: Stock.increase, fontWeight: '700', fontSize: 13, width: 48 }}>
                    {item.ticker}
                  </Text>
                  <Text style={{ color: Neutral.gray400, fontSize: 11, flex: 1 }} numberOfLines={1}>
                    {item.viCompanyName ?? item.enCompanyName ?? ''}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}
      </View>

      {/* ── Stats row ── */}
      <View style={{
        flexDirection: 'row', justifyContent: 'space-between',
        paddingHorizontal: MODULE_PADDING, paddingBottom: 10,
        borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
      }}>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={{ color: Neutral.gray500, fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5 }}>KL Khớp</Text>
          <Text style={{ color: '#e5e7eb', fontSize: 13, fontWeight: '700', marginTop: 1 }}>{fmtVol(totalVol)}</Text>
        </View>
        <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.07)', marginVertical: 2 }} />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={{ color: Neutral.gray500, fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5 }}>Giá Trị</Text>
          <Text style={{ color: '#e5e7eb', fontSize: 13, fontWeight: '700', marginTop: 1 }}>{fmtVal(totalVal)}</Text>
        </View>
        <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.07)', marginVertical: 2 }} />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={{ color: Neutral.gray500, fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5 }}>Tham Chiếu</Text>
          <Text style={{ color: Stock.reference, fontSize: 13, fontWeight: '700', marginTop: 1 }}>
            {refPrice > 0 ? fmtPrice(refPrice) : '—'}
          </Text>
        </View>
      </View>

      {/* ── Table header ── */}
      <View style={{
        flexDirection: 'row', paddingHorizontal: MODULE_PADDING,
        paddingTop: 8, paddingBottom: 4,
      }}>
        <Text style={{ width: 74, fontSize: 10, color: Neutral.gray500, fontWeight: '600', textTransform: 'uppercase', paddingLeft: 4 }}>Thời gian</Text>
        <Text style={{ flex: 1, fontSize: 10, color: Neutral.gray500, fontWeight: '600', textTransform: 'uppercase', textAlign: 'center' }}>Giá</Text>
        <Text style={{ flex: 1, fontSize: 10, color: Neutral.gray500, fontWeight: '600', textTransform: 'uppercase', textAlign: 'center' }}>KL</Text>
        <Text style={{ width: 44, fontSize: 10, color: Neutral.gray500, fontWeight: '600', textTransform: 'uppercase', textAlign: 'right', paddingRight: 4 }}>Lệnh</Text>
      </View>

      {/* ── Trade rows ── */}
      <View style={{ paddingHorizontal: MODULE_PADDING, paddingBottom: MODULE_PADDING, height: 320 }}>
        {trades.length === 0 ? (
          <View style={{ paddingVertical: 24, alignItems: 'center' }}>
            <Text style={{ color: Neutral.gray500, fontSize: 12 }}>
              {isConnected ? `Chờ lệnh khớp của ${ticker}…` : 'Đang kết nối…'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={trades}
            keyExtractor={item => String(item.id)}
            scrollEnabled={true}
            nestedScrollEnabled={true}
            showsVerticalScrollIndicator={false}
            renderItem={({ item: trade }) => {
              const isBuy  = trade.side === 'B';
              const isSell = trade.side === 'S';
              const pColor = getPriceColor(trade.price, refPrice, ceiling, floor);
              const vColor = isBuy ? '#86efac' : isSell ? '#fca5a5' : Neutral.gray400;
              const bgFrom = isBuy
                ? 'rgba(22,101,52,0.45)'
                : isSell
                ? 'rgba(153,27,27,0.45)'
                : 'transparent';

              return (
                <View style={{
                  flexDirection: 'row', alignItems: 'center',
                  height: 30, borderRadius: 4, marginBottom: 2,
                  overflow: 'hidden',
                  backgroundColor: bgFrom,
                }}>
                  {/* Time */}
                  <Text style={{ width: 74, fontSize: 11, color: Neutral.gray400, fontVariant: ['tabular-nums'], paddingLeft: 4 }}>
                    {trade.time}
                  </Text>
                  {/* Price */}
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: pColor, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
                    {fmtPrice(trade.price)}
                  </Text>
                  {/* Volume */}
                  <Text style={{ flex: 1, fontSize: 12, color: vColor, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
                    {trade.volume.toLocaleString('vi-VN')}
                  </Text>
                  {/* Side badge */}
                  <View style={{ width: 44, alignItems: 'flex-end', paddingRight: 4 }}>
                    <View style={{
                      backgroundColor: isBuy ? Stock.increase + '33' : isSell ? Stock.decrease + '33' : 'transparent',
                      borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1,
                    }}>
                      <Text style={{
                        fontSize: 11, fontWeight: '800',
                        color: isBuy ? Stock.increase : isSell ? Stock.decrease : Neutral.gray500,
                      }}>
                        {isBuy ? 'M' : isSell ? 'B' : '—'}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
};
