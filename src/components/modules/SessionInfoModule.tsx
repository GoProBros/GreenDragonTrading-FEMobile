/**
 * SessionInfoModule — 3 Bước Giá (Price Depth)
 * Ask x3 / separator / Bid x3, footer: Tổng KL + NN pill
 * Real-time via MarketDataContext (SignalR)
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ActivityIndicator, FlatList, Keyboard, Platform,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Primary, Neutral, Stock } from '@/constants';
import { useMarketData } from '@/context';
import symbolService from '@/services/symbolService';
import { SimpleSymbolDto } from '@/types/symbol';
import { MarketSymbolDto } from '@/types/marketData';

/* ─── Helpers ─── */
function fmtPrice(raw: number): string {
  if (!raw) return '—';
  return (raw / 1000).toFixed(2);
}

function fmtVol(v: number): string {
  if (v === undefined || v === null || v === 0) return '—';
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}tr`;
  if (v >= 1_000)     return `${(v / 1_000).toFixed(1)}K`;
  return String(v);
}

function getPriceColor(price: number, ref: number, ceiling: number, floor: number): string {
  if (!price)                               return Neutral.gray500;
  if (ceiling > 0 && price >= ceiling)      return '#d97bff'; // trần - tím
  if (floor   > 0 && price <= floor)        return '#00c8f8'; // sàn - cyan
  if (price > ref) return Stock.increase;                     // xanh
  if (price < ref) return Stock.decrease;                     // đỏ
  return Stock.reference;                                     // vàng
}

const MODULE_PADDING = 14;

/* ─── Component ─── */
export const SessionInfoModule: React.FC = () => {
  const { subscribeToSymbols, unsubscribeFromSymbols, getSymbolData, isConnected } = useMarketData();

  const [ticker, setTicker]           = useState('FPT');
  const [inputText, setInputText]     = useState('FPT');
  const [searchResults, setSearchResults] = useState<SimpleSymbolDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const prevTickerRef    = useRef('');
  const searchTimerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ── Subscribe / unsubscribe on ticker change ── */
  useEffect(() => {
    const prev = prevTickerRef.current;
    if (prev && prev !== ticker) unsubscribeFromSymbols([prev]);
    prevTickerRef.current = ticker;
    subscribeToSymbols([ticker]);
  }, [ticker]);

  /* ── Live data ── */
  const d = getSymbolData(ticker);
  const ref     = d?.referencePrice ?? 0;
  const ceiling = d?.ceilingPrice   ?? 0;
  const floor   = d?.floorPrice     ?? 0;
  const totalVol = d?.totalVol ?? 0;
  const fBuyVol  = d?.fBuyVol  ?? 0;
  const fSellVol = d?.fSellVol ?? 0;
  const fTrade   = fBuyVol + fSellVol;
  const fBuyPct  = fTrade > 0 ? ((fBuyVol  / fTrade) * 100).toFixed(1) : '—';
  const fSellPct = fTrade > 0 ? ((fSellVol / fTrade) * 100).toFixed(1) : '—';

  type PriceRow = { price: number; vol: number; isBid: boolean };
  const levels: PriceRow[] = d ? [
    { price: d.askPrice3, vol: d.askVol3, isBid: false },
    { price: d.askPrice2, vol: d.askVol2, isBid: false },
    { price: d.askPrice1, vol: d.askVol1, isBid: false },
    { price: d.bidPrice1, vol: d.bidVol1, isBid: true  },
    { price: d.bidPrice2, vol: d.bidVol2, isBid: true  },
    { price: d.bidPrice3, vol: d.bidVol3, isBid: true  },
  ] : [];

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

  /* ── Render ── */
  return (
    <View style={{ borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>

      {/* ── Badge title ── */}
      <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 8 }}>
        <View style={{
          backgroundColor: Stock.increase,
          paddingHorizontal: 20, paddingVertical: 4,
          borderRadius: 20,
        }}>
          <Text style={{ color: '#000', fontWeight: '800', fontSize: 13, letterSpacing: 0.5 }}>
            3 Bước Giá
          </Text>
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
          {!isSearching && inputText.length > 0 && (
            <View style={{
              backgroundColor: Primary[500] + '22', borderRadius: 6,
              paddingHorizontal: 8, paddingVertical: 2,
              borderWidth: 1, borderColor: Primary[500] + '55',
            }}>
              <Text style={{ color: Primary[400], fontSize: 11, fontWeight: '700' }}>
                {isConnected ? 'Live' : 'Offline'}
              </Text>
            </View>
          )}
        </View>

        {/* Dropdown */}
        {showDropdown && searchResults.length > 0 && (
          <View style={{
            backgroundColor: '#0d0d0d', borderRadius: 10,
            borderWidth: 1, borderColor: 'rgba(74,222,128,0.15)',
            maxHeight: 160, overflow: 'hidden', marginTop: 4,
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

      {/* ── Column headers ── */}
      <View style={{
        flexDirection: 'row', paddingHorizontal: MODULE_PADDING,
        paddingBottom: 4,
        borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
      }}>
        <Text style={{ width: 58, fontSize: 10, color: Neutral.gray500, fontWeight: '600', textTransform: 'uppercase' }}>Giá</Text>
        <Text style={{ flex: 1, fontSize: 10, color: Neutral.gray500, fontWeight: '600', textTransform: 'uppercase', textAlign: 'right' }}>KL Chờ</Text>
        <Text style={{ width: 52, fontSize: 10, color: Neutral.gray500, fontWeight: '600', textTransform: 'uppercase', textAlign: 'right' }}>+/-</Text>
        <Text style={{ width: 52, fontSize: 10, color: Neutral.gray500, fontWeight: '600', textTransform: 'uppercase', textAlign: 'right' }}>%</Text>
      </View>

      {/* ── Price rows ── */}
      <View style={{ paddingHorizontal: MODULE_PADDING, paddingTop: 2, paddingBottom: 4 }}>
        {levels.length === 0 ? (
          <View style={{ paddingVertical: 24, alignItems: 'center' }}>
            <Text style={{ color: Neutral.gray500, fontSize: 12 }}>
              {isConnected ? `Chờ dữ liệu ${ticker}…` : 'Đang kết nối…'}
            </Text>
          </View>
        ) : levels.map((lv, idx) => {
          if (!lv.price && !lv.vol) return null;

          const isSep = idx === 3; // separator before bid rows
          const pct   = ref > 0 ? ((lv.price - ref) / ref * 100) : 0;
          const chg   = ref > 0 ? ((lv.price - ref) / 1000)      : 0;
          const color = getPriceColor(lv.price, ref, ceiling, floor);
          const chgColor = pct >= 0 ? Stock.increase : Stock.decrease;

          return (
            <React.Fragment key={idx}>
              {isSep && (
                <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginVertical: 2 }} />
              )}
              <View style={{
                flexDirection: 'row', alignItems: 'center',
                paddingVertical: 5,
                borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)',
              }}>
                <Text style={{ width: 58, fontSize: 13, fontWeight: '700', color, fontVariant: ['tabular-nums'] }}>
                  {fmtPrice(lv.price)}
                </Text>
                <Text style={{ flex: 1, fontSize: 12, color: '#e5e7eb', textAlign: 'right', fontVariant: ['tabular-nums'] }}>
                  {fmtVol(lv.vol)}
                </Text>
                <Text style={{ width: 52, fontSize: 11, color: chgColor, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
                  {ref > 0 ? `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}` : ''}
                </Text>
                <Text style={{ width: 52, fontSize: 11, fontWeight: '600', color: chgColor, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
                  {ref > 0 ? `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%` : ''}
                </Text>
              </View>
            </React.Fragment>
          );
        })}
      </View>

      {/* ── Footer ── */}
      <View style={{
        borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
        paddingHorizontal: MODULE_PADDING, paddingTop: 10, paddingBottom: 14,
        gap: 8,
      }}>
        {/* Tổng KL */}
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: Neutral.gray500, fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5 }}>Tổng KL</Text>
          <Text style={{ color: '#e5e7eb', fontSize: 13, fontWeight: '700', marginTop: 1 }}>
            {fmtVol(totalVol)}
          </Text>
        </View>

        {/* NN Mua / NN Bán pill */}
        <View style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          backgroundColor: 'rgba(255,255,255,0.06)',
          borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7,
          borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
        }}>
          <Text style={{ fontSize: 12 }}>
            <Text style={{ color: Neutral.gray500 }}>NN Mua </Text>
            <Text style={{ color: Stock.increase, fontWeight: '700' }}>{fBuyPct}%</Text>
          </Text>
          <Text style={{ color: Neutral.gray500, fontSize: 11, fontWeight: '500' }}>Ngoại</Text>
          <Text style={{ fontSize: 12 }}>
            <Text style={{ color: Stock.decrease, fontWeight: '700' }}>{fSellPct}%</Text>
            <Text style={{ color: Neutral.gray500 }}> NN Bán</Text>
          </Text>
        </View>
      </View>
    </View>
  );
};
