/**
 * StockDetailScreen - Màn hình chi tiết mã chứng khoán
 * Gam màu xanh thương hiệu KafiStock
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StatusBar,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stock, Neutral, Primary } from '@/constants';
import Svg, { Path } from 'react-native-svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useMarketData } from '@/context';

const TABS = ['Bước giá', 'Lịch sử khớp lệnh', 'Chỉ số cơ bản', 'Góc nhìn kỹ thuật'];

export const StockDetailScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<any>>();
  const route = useRoute();
  const { ticker } = (route.params as { ticker: string }) || { ticker: 'VIC' };
  const { getSymbolData, subscribeToSymbols } = useMarketData();

  const [activeTab, setActiveTab] = useState(0);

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
    if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}M`;
    if (vol >= 1_000) return `${(vol / 1_000).toFixed(2)}K`;
    return vol > 0 ? vol.toString() : '-';
  };

  const orderBook = [
    { bidVol: data?.bidVol1 ?? 0, bidPrice: data?.bidPrice1 ?? 0, askPrice: data?.askPrice1 ?? 0, askVol: data?.askVol1 ?? 0 },
    { bidVol: data?.bidVol2 ?? 0, bidPrice: data?.bidPrice2 ?? 0, askPrice: data?.askPrice2 ?? 0, askVol: data?.askVol2 ?? 0 },
    { bidVol: data?.bidVol3 ?? 0, bidPrice: data?.bidPrice3 ?? 0, askPrice: data?.askPrice3 ?? 0, askVol: data?.askVol3 ?? 0 },
  ];

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0a0f1a" translucent={false} />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0a0f1a' }}>
        <LinearGradient
          colors={['#0a0f1a', '#0d1520', '#0a1628']}
          style={{ flex: 1 }}
        >
          {/* ─── Header ─── */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(74,222,128,0.1)',
          }}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{
                width: 36, height: 36,
                borderRadius: 10,
                backgroundColor: 'rgba(74,222,128,0.1)',
                alignItems: 'center', justifyContent: 'center',
                marginRight: 12,
                borderWidth: 1,
                borderColor: 'rgba(74,222,128,0.2)',
              }}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path d="M15 18l-6-6 6-6" stroke={Primary[400]} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: '#ffffff', fontSize: 20, fontWeight: 'bold', marginRight: 8 }}>
                  {ticker}
                </Text>
                <View style={{
                  backgroundColor: 'rgba(74,222,128,0.12)',
                  borderRadius: 6,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderWidth: 1,
                  borderColor: 'rgba(74,222,128,0.25)',
                }}>
                  <Text style={{ color: Primary[400], fontSize: 12, fontWeight: '600' }}>HOSE</Text>
                </View>
              </View>
            </View>

            {/* Action icons */}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={{
                width: 36, height: 36, borderRadius: 10,
                backgroundColor: 'rgba(74,222,128,0.08)',
                alignItems: 'center', justifyContent: 'center',
                borderWidth: 1, borderColor: 'rgba(74,222,128,0.12)',
              }}>
                <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                  <Path d="M3 3v18h18" stroke={Primary[400]} strokeWidth="2" strokeLinecap="round" />
                  <Path d="M7 14l4-4 4 4 5-5" stroke={Primary[400]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </TouchableOpacity>
              <TouchableOpacity style={{
                width: 36, height: 36, borderRadius: 10,
                backgroundColor: 'rgba(74,222,128,0.08)',
                alignItems: 'center', justifyContent: 'center',
                borderWidth: 1, borderColor: 'rgba(74,222,128,0.12)',
              }}>
                <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                  <Path d="M18 8A6 6 0 1 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke={Primary[400]} strokeWidth="1.8" strokeLinecap="round" />
                  <Path d="M13.73 21a2 2 0 0 1-3.46 0" stroke={Primary[400]} strokeWidth="1.8" strokeLinecap="round" />
                </Svg>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>

            {/* ─── Price Hero Card ─── */}
            <View style={{ margin: 16 }}>
              <LinearGradient
                colors={['rgba(74,222,128,0.09)', 'rgba(74,222,128,0.03)', 'transparent']}
                style={{
                  borderRadius: 16,
                  padding: 18,
                  borderWidth: 1,
                  borderColor: 'rgba(74,222,128,0.15)',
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
                    <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '600' }}>
                      {formatVolume(data?.totalVol ?? 0)}
                    </Text>
                    <Text style={{ color: Neutral.gray500, fontSize: 12, marginTop: 10, marginBottom: 4 }}>Tổng GT</Text>
                    <Text style={{ color: Neutral.gray300, fontSize: 13 }}>
                      {formatVolume(data?.totalVal ?? 0)}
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
              </LinearGradient>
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
                    <Text style={{ color: item.color ?? '#ffffff', fontSize: 14, fontWeight: '500' }}>
                      {item.value}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* ─── Tabs ─── */}
            <View style={{
              borderBottomWidth: 1,
              borderBottomColor: 'rgba(74,222,128,0.1)',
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

            {/* ─── Order Book ─── */}
            <View style={{ marginHorizontal: 16, marginTop: 8 }}>
              {/* Header */}
              <View style={{
                flexDirection: 'row',
                paddingVertical: 10, paddingHorizontal: 8,
                backgroundColor: 'rgba(74,222,128,0.05)',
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
                  <Text style={{ flex: 1, fontSize: 14, color: '#ffffff', textAlign: 'right' }}>
                    {order.bidVol > 0 ? formatVolume(order.bidVol) : '-'}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: Stock.bidText, textAlign: 'center' }}>
                    {order.bidPrice > 0 ? formatPrice(order.bidPrice) : '-'}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: Stock.askText, textAlign: 'center' }}>
                    {order.askPrice > 0 ? formatPrice(order.askPrice) : '-'}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 14, color: '#ffffff' }}>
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

            <View style={{ height: 80 }} />
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    </>
  );
};
