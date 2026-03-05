/**
 * StockDetailScreen - Màn hình chi tiết mã chứng khoán
 * Hiển thị thông tin giá, sổ lệnh của một mã cụ thể
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StatusBar,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stock, Neutral, Primary } from '@/constants';
import Svg, { Path, Circle } from 'react-native-svg';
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
  const [searchQuery, setSearchQuery] = useState('');

  // Subscribe to this ticker for real-time data
  useEffect(() => {
    if (ticker) {
      subscribeToSymbols([ticker]);
    }
  }, [ticker]);

  const data = getSymbolData(ticker);

  const lastPrice = data?.lastPrice ?? 0;
  const change = data?.change ?? 0;
  const ratioChange = data?.ratioChange ?? 0;
  const referencePrice = data?.referencePrice ?? 0;

  const getPriceColor = (price: number) => {
    if (price > referencePrice) return Stock.increase;
    if (price < referencePrice) return Stock.decrease;
    return Stock.reference;
  };

  const priceColor = getPriceColor(lastPrice);

  const formatPrice = (val: number) => (val / 1000).toFixed(2);
  const formatChange = (val: number) => (val / 1000).toFixed(2);
  const formatVolume = (vol: number) => {
    if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}M`;
    if (vol >= 1_000) return `${(vol / 1_000).toFixed(2)}K`;
    return vol > 0 ? vol.toString() : '-';
  };

  const orderBook = [
    {
      bidVol: data?.bidVol1 ?? 0,
      bidPrice: data?.bidPrice1 ?? 0,
      askPrice: data?.askPrice1 ?? 0,
      askVol: data?.askVol1 ?? 0,
    },
    {
      bidVol: data?.bidVol2 ?? 0,
      bidPrice: data?.bidPrice2 ?? 0,
      askPrice: data?.askPrice2 ?? 0,
      askVol: data?.askVol2 ?? 0,
    },
    {
      bidVol: data?.bidVol3 ?? 0,
      bidPrice: data?.bidPrice3 ?? 0,
      askPrice: data?.askPrice3 ?? 0,
      askVol: data?.askVol3 ?? 0,
    },
  ];

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0d0d0d" translucent={false} />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0d0d0d' }}>
        <LinearGradient colors={['#0d0d0d', '#1a1a1a']} style={{ flex: 1 }}>

          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginRight: 12 }}>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path d="M15 18l-6-6 6-6" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </TouchableOpacity>

            {/* Search Bar */}
            <View style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: 'rgba(255,255,255,0.08)',
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.1)',
              marginRight: 12,
            }}>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Tìm kiếm"
                placeholderTextColor={Neutral.gray500}
                style={{ flex: 1, color: '#ffffff', fontSize: 15 }}
              />
            </View>

            <TouchableOpacity>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path d="M18 8A6 6 0 1 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke={Neutral.gray400} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M13.73 21a2 2 0 0 1-3.46 0" stroke={Neutral.gray400} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1 }}>


            {/* Ticker Header */}
            <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ color: '#FFA500', fontSize: 22, fontWeight: 'bold', marginRight: 8 }}>{ticker}</Text>
                  <Text style={{ color: Neutral.gray400, fontSize: 14 }}>(HOSE)</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                  <TouchableOpacity>
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                      <Path d="M3 3v18h18" stroke="#FFA500" strokeWidth="2" strokeLinecap="round" />
                      <Path d="M7 14l4-4 4 4 5-5" stroke="#FFA500" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </TouchableOpacity>
                  <TouchableOpacity>
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                      <Circle cx="12" cy="12" r="10" stroke="#FFA500" strokeWidth="2" />
                      <Path d="M12 8v4l3 3" stroke="#FFA500" strokeWidth="2" strokeLinecap="round" />
                    </Svg>
                  </TouchableOpacity>
                  <TouchableOpacity>
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                      <Path d="M18 8A6 6 0 1 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke="#FFA500" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Price Card */}
            <View style={{
              marginHorizontal: 16,
              marginBottom: 12,
              backgroundColor: 'rgba(255,255,255,0.05)',
              borderRadius: 12,
              padding: 16,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.08)',
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: Neutral.gray400, fontSize: 13, marginBottom: 4 }}>
                    {ticker}
                  </Text>
                  <Text style={{ fontSize: 30, fontWeight: 'bold', color: priceColor, marginBottom: 4 }}>
                    {formatPrice(lastPrice)}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: priceColor, marginRight: 10 }}>
                      {change >= 0 ? '+' : ''}{formatChange(change)}
                    </Text>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: priceColor }}>
                      {ratioChange >= 0 ? '+' : ''}{ratioChange.toFixed(2)}%
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: Neutral.gray400, fontSize: 13, marginBottom: 6 }}>Tổng KL</Text>
                  <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '600' }}>
                    {formatVolume(data?.totalVol ?? 0)}
                  </Text>
                </View>
              </View>

              {/* Price Grid: Sàn / TC / Trần - Thấp / TB / Cao */}
              <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 12 }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={{ color: Stock.floor, fontSize: 13 }}>Sàn</Text>
                    <Text style={{ color: Stock.floor, fontSize: 14, fontWeight: '600' }}>{formatPrice(data?.floorPrice ?? 0)}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: Stock.decrease, fontSize: 13 }}>Thấp</Text>
                    <Text style={{ color: Stock.decrease, fontSize: 14, fontWeight: '600' }}>{formatPrice(data?.lowest ?? 0)}</Text>
                  </View>
                </View>

                <View style={{ flex: 1, paddingHorizontal: 16 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={{ color: Stock.reference, fontSize: 13 }}>TC</Text>
                    <Text style={{ color: Stock.reference, fontSize: 14, fontWeight: '600' }}>{formatPrice(referencePrice)}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: Stock.increase, fontSize: 13 }}>TB</Text>
                    <Text style={{ color: Stock.increase, fontSize: 14, fontWeight: '600' }}>{formatPrice(data?.avgPrice ?? 0)}</Text>
                  </View>
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={{ color: Stock.ceiling, fontSize: 13 }}>Trần</Text>
                    <Text style={{ color: Stock.ceiling, fontSize: 14, fontWeight: '600' }}>{formatPrice(data?.ceilingPrice ?? 0)}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: Stock.increase, fontSize: 13 }}>Cao</Text>
                    <Text style={{ color: Stock.increase, fontSize: 14, fontWeight: '600' }}>{formatPrice(data?.highest ?? 0)}</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Foreign Trade Card */}
            <View style={{
              marginHorizontal: 16,
              marginBottom: 12,
              backgroundColor: 'rgba(255,255,255,0.05)',
              borderRadius: 12,
              padding: 14,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.08)',
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                {[
                  { label: 'Dư mua', value: '-' },
                  { label: 'Dư bán', value: '-' },
                  { label: 'NN mua', value: formatVolume(data?.fBuyVol ?? 0) },
                  { label: 'NN bán', value: formatVolume(data?.fSellVol ?? 0) },
                ].map((item, idx) => (
                  <View key={idx} style={{ flex: 1, alignItems: idx > 1 ? 'flex-end' : 'flex-start' }}>
                    <Text style={{ color: Neutral.gray400, fontSize: 12, marginBottom: 4 }}>{item.label}</Text>
                    <Text style={{ color: '#ffffff', fontSize: 14 }}>{item.value}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Tabs */}
            <View style={{ borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)', marginBottom: 8 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {TABS.map((tab, index) => (
                  <TouchableOpacity
                    key={index}
                    style={{ paddingHorizontal: 18, paddingBottom: 12, position: 'relative' }}
                    onPress={() => setActiveTab(index)}
                  >
                    <Text style={{
                      fontSize: 14,
                      fontWeight: activeTab === index ? '600' : '500',
                      color: activeTab === index ? '#FFA500' : Neutral.gray400,
                    }}>
                      {tab}
                    </Text>
                    {activeTab === index && (
                      <View style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: 3,
                        backgroundColor: '#FFA500',
                        borderTopLeftRadius: 2,
                        borderTopRightRadius: 2,
                      }} />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Order Book */}
            <View style={{ marginHorizontal: 16 }}>
              {/* Header */}
              <View style={{
                flexDirection: 'row',
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(255,255,255,0.06)',
                backgroundColor: 'rgba(255,255,255,0.02)',
              }}>
                <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: Neutral.gray400, textAlign: 'right' }}>KL mua</Text>
                <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: Neutral.gray400, textAlign: 'center' }}>Giá mua</Text>
                <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: Neutral.gray400, textAlign: 'center' }}>Giá bán</Text>
                <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: Neutral.gray400 }}>KL bán</Text>
              </View>

              {/* Order Rows */}
              {orderBook.map((order, index) => (
                <View key={index} style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,0.03)',
                }}>
                  <Text style={{ flex: 1, fontSize: 14, color: '#ffffff', textAlign: 'right' }}>
                    {order.bidVol > 0 ? formatVolume(order.bidVol) : '-'}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: Stock.increase, textAlign: 'center' }}>
                    {order.bidPrice > 0 ? formatPrice(order.bidPrice) : '-'}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: Stock.decrease, textAlign: 'center' }}>
                    {order.askPrice > 0 ? formatPrice(order.askPrice) : '-'}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 14, color: '#ffffff' }}>
                    {order.askVol > 0 ? formatVolume(order.askVol) : '-'}
                  </Text>
                </View>
              ))}

              {/* Empty rows to fill like the design */}
              {Array.from({ length: 7 }).map((_, index) => (
                <View key={`empty-${index}`} style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,0.03)',
                }}>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.gray500, textAlign: 'right' }}>-</Text>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.gray500, textAlign: 'center' }}>-</Text>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.gray500, textAlign: 'center' }}>-</Text>
                  <Text style={{ flex: 1, fontSize: 14, color: Neutral.gray500 }}>-</Text>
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
