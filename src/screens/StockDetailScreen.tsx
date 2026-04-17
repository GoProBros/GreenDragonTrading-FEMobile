/**
 * StockDetailScreen - Màn hình chi tiết mã chứng khoán
 * Gam màu xanh thương hiệu KF Stock
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Stock, Neutral, Primary } from '@/constants';
import Svg, { Path } from 'react-native-svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useMarketData } from '@/context';
import { VNStockChartModule } from '@/components/modules/VNStockChartModule';
import marketDataService from '@/services/marketDataService';
import type { RecentTradeDto } from '@/types/marketData';
import { useHeaderInsets } from '@/hooks/useHeaderInsets';

const TABS = ['Bước giá', 'Lịch sử khớp lệnh', 'Biểu đồ', 'Chỉ số cơ bản', 'Góc nhìn kỹ thuật'];
const CHART_TAB_INDEX = 2;

export const StockDetailScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<any>>();
  const route = useRoute();
  const { ticker } = (route.params as { ticker: string }) || { ticker: 'VIC' };
  const { getSymbolData, subscribeToSymbols } = useMarketData();
  const scrollViewRef = useRef<ScrollView>(null);
  const headerTop = useHeaderInsets();

  const [activeTab, setActiveTab] = useState(0);
  const [recentTrades, setRecentTrades] = useState<RecentTradeDto[]>([]);
  const tradeSubscribedRef = useRef(false);

  // Subscribe to real-time trade updates when on Lịch sử tab
  useEffect(() => {
    if (activeTab !== 1) return;
    let cancelled = false;

    marketDataService.subscribeToTradeUpdates(ticker).catch(() => {});
    tradeSubscribedRef.current = true;

    const unsubBatch = marketDataService.onRecentTradesReceived((trades) => {
      if (!cancelled) setRecentTrades(trades);
    });
    const unsubSingle = marketDataService.onTradeDataReceived((trade) => {
      if (!cancelled && trade.ticker?.toUpperCase() === ticker.toUpperCase()) {
        setRecentTrades((prev) => [trade, ...prev].slice(0, 50));
      }
    });

    return () => {
      cancelled = true;
      unsubBatch();
      unsubSingle();
      marketDataService.unsubscribeFromTradeUpdates(ticker).catch(() => {});
      tradeSubscribedRef.current = false;
      setRecentTrades([]);
    };
  }, [activeTab, ticker]);

  const getSideLabel = (side: string) => {
    if (!side) return { label: 'KN', color: Stock.reference };
    const s = side.toUpperCase();
    if (s.startsWith('B')) return { label: 'Mua', color: Stock.increase };
    if (s.startsWith('S') || s.startsWith('M')) return { label: 'Bán', color: Stock.decrease };
    return { label: 'KN', color: Stock.reference };
  };

  const renderTradeRow = useCallback(({ item, index }: { item: RecentTradeDto; index: number }) => {
    const { label, color } = getSideLabel(item.side);
    const timeStr = item.time ? item.time.slice(0, 8) : '--';
    return (
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 11, paddingHorizontal: 8,
        borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
      }}>
        <Text style={{ flex: 1.2, fontSize: 13, color: Neutral.gray400 }}>{timeStr}</Text>
        <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color, textAlign: 'center' }}>{formatPrice(item.price)}</Text>
        <Text style={{ flex: 1, fontSize: 13, color: Neutral.white, textAlign: 'right' }}>{formatVolume(item.volume)}</Text>
        <Text style={{ width: 44, fontSize: 13, fontWeight: '600', color, textAlign: 'right' }}>{label}</Text>
      </View>
    );
  }, [referencePrice]);

  useEffect(() => {
    if (ticker) subscribeToSymbols([ticker]);
  }, [ticker]);

  const data = getSymbolData(ticker);

  const lastPrice = data?.lastPrice ?? 0;
  const change = data?.change ?? 0;
  const ratioChange = data?.ratioChange ?? 0;
  const referencePrice = data?.referencePrice ?? 0;

  const getPriceColor = (price: number) => {
    if (!referencePrice) return Primary[400];
    if (price > referencePrice) return Stock.increase;
    if (price < referencePrice) return Stock.decrease;
    return Stock.reference;
  };

  const priceColor = getPriceColor(lastPrice);
  const isUp = change >= 0;

  const formatPrice = (val: number) => val > 0 ? (val / 1000).toFixed(2) : '-';
  const formatVolume = (vol: number) => {
    if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}Tr`;
    if (vol >= 1_000) return `${(vol / 1_000).toFixed(0)}N`;
    return vol > 0 ? vol.toString() : '-';
  };

  /** Format Tổng GT (value in VND) → displayed in Tỷ / Tr */
  const formatValue = (val: number) => {
    if (val <= 0) return '-';
    if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(2)} Tỷ`;
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(0)} Tr`;
    return val.toString();
  };

  const orderBook = [
    { bidVol: data?.bidVol1 ?? 0, bidPrice: data?.bidPrice1 ?? 0, askPrice: data?.askPrice1 ?? 0, askVol: data?.askVol1 ?? 0 },
    { bidVol: data?.bidVol2 ?? 0, bidPrice: data?.bidPrice2 ?? 0, askPrice: data?.askPrice2 ?? 0, askVol: data?.askVol2 ?? 0 },
    { bidVol: data?.bidVol3 ?? 0, bidPrice: data?.bidPrice3 ?? 0, askPrice: data?.askPrice3 ?? 0, askVol: data?.askVol3 ?? 0 },
  ];

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={false} />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#000000' }}>
        <LinearGradient
          colors={['#000000', '#0d0d0d', '#111111']}
          style={{ flex: 1 }}
        >
          {/* ─── Header ─── */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingTop: headerTop,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(255,255,255,0.08)',
          }}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{
                width: 36, height: 36,
                borderRadius: 10,
                backgroundColor: 'rgba(255,255,255,0.08)',
                alignItems: 'center', justifyContent: 'center',
                marginRight: 12,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.12)',
              }}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path d="M15 18l-6-6 6-6" stroke={Primary[400]} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: Neutral.white, fontSize: 20, fontWeight: 'bold', marginRight: 8 }}>
                  {ticker}
                </Text>
                <View style={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 6,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.15)',
                }}>
                  <Text style={{ color: Primary[400], fontSize: 12, fontWeight: '600' }}>HOSE</Text>
                </View>
              </View>
            </View>

            {/* Action icons */}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => {
                  setActiveTab(CHART_TAB_INDEX);
                  scrollViewRef.current?.scrollTo({ y: 0, animated: true });
                }}
                style={{
                  width: 36, height: 36, borderRadius: 10,
                  backgroundColor: activeTab === CHART_TAB_INDEX ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)',
                  alignItems: 'center', justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: activeTab === CHART_TAB_INDEX ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.12)',
                }}
              >
                <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                  <Path d="M3 3v18h18" stroke={Primary[400]} strokeWidth="2" strokeLinecap="round" />
                  <Path d="M7 14l4-4 4 4 5-5" stroke={Primary[400]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView ref={scrollViewRef} style={{ flex: 1 }} showsVerticalScrollIndicator={false}>

            {/* ─── Price Hero Card ─── */}
            <View style={{ margin: 16 }}>
              <View
                style={{
                  borderRadius: 16,
                  padding: 18,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.08)',
                  backgroundColor: '#1a1a1a',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
                  <View>
                    <Text style={{ color: Neutral.gray500, fontSize: 12, marginBottom: 6 }}>Giá khớp lệnh</Text>
                    <Text style={{ fontSize: 36, fontWeight: 'bold', color: priceColor, letterSpacing: 0.5 }}>
                      {formatPrice(lastPrice)}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 }}>
                      <View style={{
                        flexDirection: 'row', alignItems: 'center',
                        backgroundColor: isUp ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
                        borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4,
                        borderWidth: 1,
                        borderColor: isUp ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                      }}>
                        <Svg width={11} height={11} viewBox="0 0 24 24" fill="none">
                          <Path
                            d={isUp ? 'M12 19V5M5 12l7-7 7 7' : 'M12 5v14M5 12l7 7 7-7'}
                            stroke={priceColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                          />
                        </Svg>
                        <Text style={{ color: priceColor, fontSize: 13, fontWeight: '700', marginLeft: 4 }}>
                          {change >= 0 ? '+' : ''}{(change / 1000).toFixed(2)}
                        </Text>
                      </View>
                      <View style={{
                        backgroundColor: isUp ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
                        borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4,
                        borderWidth: 1,
                        borderColor: isUp ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                      }}>
                        <Text style={{ color: priceColor, fontSize: 13, fontWeight: '700' }}>
                          {ratioChange >= 0 ? '+' : ''}{ratioChange.toFixed(2)}%
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: Neutral.gray500, fontSize: 12, marginBottom: 4 }}>Tổng KL</Text>
                    <Text style={{ color: Neutral.white, fontSize: 15, fontWeight: '600' }}>
                      {formatVolume(data?.totalVol ?? 0)}
                    </Text>
                    <Text style={{ color: Neutral.gray500, fontSize: 12, marginTop: 10, marginBottom: 4 }}>Tổng GT</Text>
                    <Text style={{ color: Neutral.gray300, fontSize: 13 }}>
                      {formatValue(data?.totalVal ?? 0)}
                    </Text>
                  </View>
                </View>

                {/* Divider */}
                <View style={{ height: 1, backgroundColor: 'rgba(74,222,128,0.1)', marginBottom: 14 }} />

                {/* Price grid row 1: Sàn / TC / Trần */}
                <View style={{ flexDirection: 'row', marginBottom: 12 }}>
                  {[
                    { label: 'Sàn',  val: data?.floorPrice,  color: Stock.floor },
                    { label: 'TC',   val: referencePrice,     color: Stock.reference },
                    { label: 'Trần', val: data?.ceilingPrice, color: Stock.ceiling },
                  ].map((item, i) => (
                    <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                      <Text style={{ color: item.color, fontSize: 12, marginBottom: 4 }}>{item.label}</Text>
                      <Text style={{ color: item.color, fontSize: 15, fontWeight: '700' }}>
                        {formatPrice(item.val ?? 0)}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Thin separator */}
                <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginBottom: 12 }} />

                {/* Price grid row 2: Thấp / TB / Cao */}
                <View style={{ flexDirection: 'row' }}>
                  {[
                    { label: 'Thấp', val: data?.lowest,   color: Stock.decrease },
                    { label: 'TB',   val: data?.avgPrice, color: Neutral.gray300 },
                    { label: 'Cao',  val: data?.highest,  color: Stock.increase },
                  ].map((item, i) => (
                    <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                      <Text style={{ color: Neutral.gray500, fontSize: 12, marginBottom: 4 }}>{item.label}</Text>
                      <Text style={{ color: item.color, fontSize: 15, fontWeight: '700' }}>
                        {formatPrice(item.val ?? 0)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {/* ─── Foreign Trade Card ─── */}
            <View style={{
              marginHorizontal: 16, marginBottom: 14,
              borderRadius: 14, padding: 14,
              borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
              backgroundColor: 'rgba(255,255,255,0.03)',
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                {[
                  { label: 'Dư mua',  value: '-',                                 color: undefined },
                  { label: 'Dư bán',  value: '-',                                 color: undefined },
                  { label: 'NN mua',  value: formatVolume(data?.fBuyVol ?? 0),    color: Stock.increase },
                  { label: 'NN bán',  value: formatVolume(data?.fSellVol ?? 0),   color: Stock.decrease },
                ].map((item, idx) => (
                  <View key={idx} style={{ flex: 1, alignItems: idx >= 2 ? 'flex-end' : 'flex-start' }}>
                    <Text style={{ color: Neutral.gray500, fontSize: 12, marginBottom: 4 }}>{item.label}</Text>
                    <Text style={{ color: item.color ?? Neutral.white, fontSize: 14, fontWeight: '500' }}>
                      {item.value}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* ─── Tabs ─── */}
            <View style={{
              borderBottomWidth: 1,
              borderBottomColor: 'rgba(255,255,255,0.08)',
              marginBottom: 4,
            }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }}>
                {TABS.map((tab, index) => (
                  <TouchableOpacity
                    key={index}
                    style={{ paddingHorizontal: 12, paddingBottom: 12, paddingTop: 4, position: 'relative' }}
                    onPress={() => setActiveTab(index)}
                  >
                    <Text style={{
                      fontSize: 14,
                      fontWeight: activeTab === index ? '700' : '400',
                      color: activeTab === index ? Primary[400] : Neutral.gray500,
                    }}>
                      {tab}
                    </Text>
                    {activeTab === index && (
                      <View style={{
                        position: 'absolute', bottom: 0, left: 12, right: 12,
                        height: 2, backgroundColor: Primary[400],
                        borderTopLeftRadius: 2, borderTopRightRadius: 2,
                      }} />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* ─── Chart Tab ─── */}
            {activeTab === CHART_TAB_INDEX && (
              <View style={{ marginTop: 8 }}>
                <VNStockChartModule initialTicker={ticker} />
              </View>
            )}

            {/* ─── Order Book (Bước giá) ─── */}
            {activeTab === 0 && (
            <View style={{ marginHorizontal: 16, marginTop: 8 }}>
              {/* Header */}
              <View style={{
                flexDirection: 'row',
                paddingVertical: 10, paddingHorizontal: 8,
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: 8, marginBottom: 2,
              }}>
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: Neutral.gray400, textAlign: 'right' }}>KL mua</Text>
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: Stock.bidText, textAlign: 'center' }}>Giá mua</Text>
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: Stock.askText, textAlign: 'center' }}>Giá bán</Text>
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: Neutral.gray400 }}>KL bán</Text>
              </View>

              {/* Real data rows */}
              {orderBook.map((order, index) => (
                <View key={index} style={{
                  flexDirection: 'row', alignItems: 'center',
                  paddingVertical: 14, paddingHorizontal: 8,
                  borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
                }}>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.white, textAlign: 'right' }}>
                    {order.bidVol > 0 ? formatVolume(order.bidVol) : '-'}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: Stock.bidText, textAlign: 'center' }}>
                    {order.bidPrice > 0 ? formatPrice(order.bidPrice) : '-'}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: Stock.askText, textAlign: 'center' }}>
                    {order.askPrice > 0 ? formatPrice(order.askPrice) : '-'}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.white }}>
                    {order.askVol > 0 ? formatVolume(order.askVol) : '-'}
                  </Text>
                </View>
              ))}

              {/* Empty fill rows */}
              {Array.from({ length: 7 }).map((_, index) => (
                <View key={`empty-${index}`} style={{
                  flexDirection: 'row', alignItems: 'center',
                  paddingVertical: 14, paddingHorizontal: 8,
                  borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)',
                }}>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.dark300, textAlign: 'right' }}>-</Text>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.dark300, textAlign: 'center' }}>-</Text>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.dark300, textAlign: 'center' }}>-</Text>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.dark300 }}>-</Text>
                </View>
              ))}
            </View>
            )}

            {/* ─── Lịch sử khớp lệnh (Trade History) ─── */}
            {activeTab === 1 && (
              <View style={{ marginHorizontal: 16, marginTop: 8 }}>
                {/* Header */}
                <View style={{
                  flexDirection: 'row',
                  paddingVertical: 10, paddingHorizontal: 8,
                backgroundColor: 'rgba(255,255,255,0.05)',
                  borderRadius: 8, marginBottom: 2,
                }}>
                  <Text style={{ flex: 1.2, fontSize: 12, fontWeight: '600', color: Neutral.gray400 }}>Thời gian</Text>
                  <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: Neutral.gray400, textAlign: 'center' }}>Giá</Text>
                  <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: Neutral.gray400, textAlign: 'right' }}>KL</Text>
                  <Text style={{ width: 44, fontSize: 12, fontWeight: '600', color: Neutral.gray400, textAlign: 'right' }}>Bên</Text>
                </View>

                {recentTrades.length === 0 ? (
                  <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                    <Text style={{ color: Neutral.gray500, fontSize: 14 }}>Đang chờ dữ liệu khớp lệnh...</Text>
                  </View>
                ) : (
                  <FlatList
                    data={recentTrades}
                    renderItem={renderTradeRow}
                    keyExtractor={(_, i) => String(i)}
                    scrollEnabled={false}
                    initialNumToRender={20}
                  />
                )}
              </View>
            )}

            {/* ─── Chỉ số cơ bản / Góc nhìn kỹ thuật ─── */}
            {(activeTab === 3 || activeTab === 4) && (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
                <Svg width={56} height={56} viewBox="0 0 24 24" fill="none" style={{ marginBottom: 14 }}>
                  <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                    fill="rgba(156,163,175,0.3)" />
                </Svg>
                <Text style={{ color: Neutral.gray300, fontSize: 16, fontWeight: '700', marginBottom: 6 }}>
                  {activeTab === 3 ? 'Chỉ số cơ bản' : 'Góc nhìn kỹ thuật'}
                </Text>
                <Text style={{ color: Neutral.gray500, fontSize: 13 }}>Tính năng đang được phát triển</Text>
              </View>
            )}

            <View style={{ height: 80 }} />
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    </>
  );
};
