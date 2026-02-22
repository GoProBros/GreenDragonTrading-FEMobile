/**
 * PriceBoardScreen - Trang Bảng Giá
 * Hiển thị danh sách cổ phiếu với giá và biến động
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StatusBar,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  FlatList,
  TextInput,
  Animated,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stock, Neutral, Primary } from '@/constants';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useWatchlist } from '@/context';
import { useMarketData } from '@/context';
import { AddTickerModal } from '@/components/modals/AddTickerModal';
import { CreateWatchlistModal } from '@/components/modals/CreateWatchlistModal';

interface StockData {
  id: string;
  symbol: string;
  price: number;
  change: number;
  totalVolume: number;
  changePercent: number;
}

const MOCK_STOCKS: StockData[] = [
  { id: '1', symbol: 'VND', price: 18500, change: 50, totalVolume: 10447600, changePercent: 0.27 },
  { id: '2', symbol: 'CTR', price: 96700, change: 700, totalVolume: 613000, changePercent: 0.73 },
  { id: '3', symbol: 'HAH', price: 56500, change: 300, totalVolume: 1262300, changePercent: 0.53 },
  { id: '4', symbol: 'SSI', price: 31150, change: 0, totalVolume: 18979800, changePercent: 0 },
  { id: '5', symbol: 'FPT', price: 104500, change: -1600, totalVolume: 10833200, changePercent: -1.51 },
  { id: '6', symbol: 'MSN', price: 84000, change: -100, totalVolume: 10777800, changePercent: -0.12 },
  { id: '7', symbol: 'VIC', price: 140500, change: 0, totalVolume: 6881400, changePercent: 0 },
  { id: '8', symbol: 'HPG', price: 25800, change: 150, totalVolume: 8543200, changePercent: 0.58 },
  { id: '9', symbol: 'VCB', price: 89500, change: -500, totalVolume: 5432100, changePercent: -0.56 },
  { id: '10', symbol: 'TCB', price: 45200, change: 800, totalVolume: 9876500, changePercent: 1.80 },
  
];

const TABS = ['Danh mục', 'Thị trường', 'Phái sinh', 'Chứng quyền', 'ETF'];

export const PriceBoardScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<any>>();
  const { watchlists, isLoading, fetchWatchlists, selectedWatchlist, fetchWatchlistById } = useWatchlist();
  const { getSymbolData, subscribeToSymbols } = useMarketData();
  
  const [activeTab, setActiveTab] = useState(0);
  const [selectedWatchlistId, setSelectedWatchlistId] = useState<number | null>(null);
  const [showWatchlistPicker, setShowWatchlistPicker] = useState(false);
  const [showAddTickerModal, setShowAddTickerModal] = useState(false);
  const [showCreateWatchlistModal, setShowCreateWatchlistModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Load watchlists on mount
  useEffect(() => {
    fetchWatchlists();
  }, []);

  // Auto-select first watchlist
  useEffect(() => {
    if (watchlists.length > 0 && !selectedWatchlistId) {
      const firstId = watchlists[0].id;
      setSelectedWatchlistId(firstId);
      fetchWatchlistById(firstId);
    }
  }, [watchlists]);

  // Subscribe to market data for tickers in selected watchlist
  useEffect(() => {
    if (selectedWatchlist?.tickers && selectedWatchlist.tickers.length > 0) {
      subscribeToSymbols(selectedWatchlist.tickers);
    }
  }, [selectedWatchlist]);

  // Get current watchlist name
  const selectedWatchlistName = watchlists.find(w => w.id === selectedWatchlistId)?.name || 'Chọn danh mục';

  // Handlers
  const { createWatchlist, addTickerToWatchlist } = useWatchlist();

  const handleCreateWatchlist = async (name: string): Promise<boolean> => {
    const success = await createWatchlist({ name, tickers: [] });
    if (success) {
      // Auto-select the newly created watchlist
      await fetchWatchlists();
    }
    return success;
  };

  const handleAddTicker = async (ticker: string): Promise<boolean> => {
    if (!selectedWatchlistId) {
      return false;
    }
    return await addTickerToWatchlist(selectedWatchlistId, ticker);
  };

  // Build stock data from watchlist + market data
  const stockData: StockData[] = (selectedWatchlist?.tickers || []).map(ticker => {
    const data = getSymbolData(ticker);
    return {
      id: ticker,
      symbol: ticker,
      price: data?.lastPrice || 0,
      change: data?.change || 0,
      totalVolume: data?.totalVol || 0,
      changePercent: data?.ratioChange || 0,
    };
  });

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      const formatted = (num / 1000000).toFixed(2);
      return `${formatted}M`;
    } else if (num >= 1000) {
      const formatted = (num / 1000).toFixed(2);
      // Remove trailing zeros
      return `${parseFloat(formatted).toFixed(2)}K`;
    }
    return num.toFixed(2);
  };

  const formatVolume = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(2).replace(/\.00$/, '')}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(2).replace(/\.?0+$/, '')}K`;
    }
    return num.toString();
  };

  const getChangeColor = (change: number) => {
    if (change > 0) return Stock.increase;
    if (change < 0) return Stock.decrease;
    return Stock.reference;
  };

  const renderStockItem = ({ item }: { item: StockData }) => {
    const changeColor = getChangeColor(item.change);
    
    // Format price: divide by 1000 (e.g., 97800 → 97.80)
    const formattedPrice = (item.price / 1000).toFixed(2);
    
    // Format change: divide by 1000 (e.g., 2500 → 2.50)
    const formattedChange = item.change === 0 
      ? '-' 
      : item.change > 0 
        ? `+${(item.change / 1000).toFixed(2)}` 
        : (item.change / 1000).toFixed(2);
    
    return (
      <View className="flex-row items-center px-4 py-4 border-b border-white/[0.03]">
        <Text className="flex-1 text-[15px] font-bold" style={{ color: changeColor }}>{item.symbol}</Text>
        <Text className="flex-1 text-[15px] font-normal text-right" style={{ color: changeColor }}>{formattedPrice}</Text>
        <Text className="flex-1 text-[14px] font-normal text-center" style={{ color: changeColor }}>
          {formattedChange}
        </Text>
        <Text className="flex-[1.2] text-[13px] font-normal text-right" style={{ color: Neutral.gray400 }}>{formatVolume(item.totalVolume)}</Text>
        <TouchableOpacity className="w-[30px] items-center justify-center ml-2">
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M6 18L18 6M6 6l12 12"
              stroke={Neutral.gray400}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0d0d0d" translucent={false} />
      <SafeAreaView className="flex-1 bg-[#0d0d0d]">
        <LinearGradient
          colors={['#0d0d0d', '#1a1a1a']}
          className="flex-1"
        >
          {/* Top Action Bar with Search */}
          <View className="px-4 pt-3 pb-2">
            {/* Search Bar */}
            <View className={`flex-row items-center bg-white/[0.08] rounded-xl px-4 py-2.5 mb-3 ${searchFocused ? 'border-2 border-primary-500' : 'border border-white/[0.1]'}`}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={{ marginRight: 10 }}>
                <Circle cx="11" cy="11" r="8" stroke={searchFocused ? Primary[400] : Neutral.gray400} strokeWidth="2" />
                <Path
                  d="M21 21l-4.35-4.35"
                  stroke={searchFocused ? Primary[400] : Neutral.gray400}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </Svg>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Tìm mã chứng khoán..."
                placeholderTextColor={Neutral.gray500}
                className="flex-1 text-white text-[15px]"
                style={{ color: '#ffffff', fontSize: 15 }}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} className="ml-2">
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M18 6L6 18M6 6l12 12"
                      stroke={Neutral.gray400}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </Svg>
                </TouchableOpacity>
              )}
            </View>

            {/* Action Icons Row */}
            <View className="flex-row justify-between items-center">
              <TouchableOpacity className="w-10 h-10 items-center justify-center">
                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"
                    fill="#4ade80"
                  />
                </Svg>
              </TouchableOpacity>
              
              <View className="flex-row items-center gap-3">
                <TouchableOpacity className="w-10 h-10 items-center justify-center">
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                    <Circle cx="12" cy="12" r="9" stroke={Neutral.gray400} strokeWidth="1.5" />
                    <Path
                      d="M12 7v5l3.5 2"
                      stroke={Neutral.gray400}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </TouchableOpacity>
                <TouchableOpacity className="w-10 h-10 items-center justify-center">
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
                      stroke={Neutral.gray400}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <Circle cx="12" cy="9" r="2.5" stroke={Neutral.gray400} strokeWidth="1.5" />
                  </Svg>
                </TouchableOpacity>
                <TouchableOpacity 
                  className="w-10 h-10 items-center justify-center"
                  onPress={() => navigation.navigate('Notification')}
                >
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M18 8A6 6 0 1 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
                      stroke={Neutral.gray400}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <Path
                      d="M13.73 21a2 2 0 0 1-3.46 0"
                      stroke={Neutral.gray400}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                  <View className="absolute top-1 right-2 bg-red-500 rounded-lg min-w-[14px] h-[14px] items-center justify-center px-[3px]">
                    <Text className="text-white text-[9px] font-bold">2</Text>
                  </View>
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
            </View>
          </View>

          {/* Header with Market Info */}
          <View className="pt-2 pb-3">
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16 }}
            >
              <View className="bg-white/[0.05] rounded-xl p-3.5 mr-3 min-w-[140px] border border-white/[0.08]">
                <Text className="text-[11px] text-gray-500 mb-0.5">28.92K Tỷ</Text>
                <Text className="text-[13px] font-semibold text-gray-400 mb-1.5">VNI</Text>
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-bold text-white">1,829.04</Text>
                  <View className="flex-row items-center">
                    <Svg width={10} height={10} viewBox="0 0 10 10" style={{ marginRight: 2 }}>
                      <Path d="M5 0L9 8H1L5 0Z" fill={Stock.increase} />
                    </Svg>
                    <Text className="text-xs font-semibold" style={{ color: Stock.increase }}>0.77%</Text>
                  </View>
                </View>
              </View>
              <View className="bg-white/[0.05] rounded-xl p-3.5 mr-3 min-w-[140px] border border-white/[0.08]">
                <Text className="text-[11px] text-gray-500 mb-0.5">17.69K Tỷ</Text>
                <Text className="text-[13px] font-semibold text-gray-400 mb-1.5">VN30</Text>
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-bold text-white">2,029.81</Text>
                  <View className="flex-row items-center">
                    <Svg width={10} height={10} viewBox="0 0 10 10" style={{ marginRight: 2 }}>
                      <Path d="M5 0L9 8H1L5 0Z" fill={Stock.increase} />
                    </Svg>
                    <Text className="text-xs font-semibold" style={{ color: Stock.increase }}>0.54%</Text>
                  </View>
                </View>
              </View>
              <View className="bg-white/[0.05] rounded-xl p-3.5 mr-3 min-w-[140px] border border-white/[0.08]">
                <Text className="text-[11px] text-gray-500 mb-0.5">2.29K Tỷ</Text>
                <Text className="text-[13px] font-semibold text-gray-400 mb-1.5">HNX</Text>
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-bold text-white">256.13</Text>
                  <View className="flex-row items-center">
                    <Svg width={10} height={10} viewBox="0 0 10 10" style={{ marginRight: 2 }}>
                      <Path d="M5 0L9 8H1L5 0Z" fill={Stock.increase} />
                    </Svg>
                    <Text className="text-xs font-semibold" style={{ color: Stock.increase }}>1.35%</Text>
                  </View>
                </View>
              </View>
              <View className="bg-white/[0.05] rounded-xl p-3.5 mr-3 min-w-[140px] border border-white/[0.08]">
                <Text className="text-[11px] text-gray-500 mb-0.5">1.45K Tỷ</Text>
                <Text className="text-[13px] font-semibold text-gray-400 mb-1.5">HNX30</Text>
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-bold text-white">425.80</Text>
                  <View className="flex-row items-center">
                    <Svg width={10} height={10} viewBox="0 0 10 10" style={{ marginRight: 2 }}>
                      <Path d="M5 0L9 8H1L5 0Z" fill={Stock.increase} />
                    </Svg>
                    <Text className="text-xs font-semibold" style={{ color: Stock.increase }}>0.92%</Text>
                  </View>
                </View>
              </View>
              <View className="bg-white/[0.05] rounded-xl p-3.5 mr-3 min-w-[140px] border border-white/[0.08]">
                <Text className="text-[11px] text-gray-500 mb-0.5">856.3 Tỷ</Text>
                <Text className="text-[13px] font-semibold text-gray-400 mb-1.5">UPCOM</Text>
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-bold text-white">89.45</Text>
                  <View className="flex-row items-center">
                    <Svg width={10} height={10} viewBox="0 0 10 10" style={{ marginRight: 2 }}>
                      <Path d="M5 2L9 10H1L5 2Z" fill={Stock.decrease} transform="rotate(180 5 6)" />
                    </Svg>
                    <Text className="text-xs font-semibold" style={{ color: Stock.decrease }}>0.22%</Text>
                  </View>
                </View>
              </View>
            </ScrollView>
          </View>

          {/* Tabs */}
          <View className="pt-4 border-b border-white/[0.05]">
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {TABS.map((tab, index) => (
                <TouchableOpacity
                  key={index}
                  className="px-5 pb-3 relative"
                  onPress={() => setActiveTab(index)}
                >
                  <Text className={`text-[15px] font-medium ${activeTab === index ? 'text-white font-semibold' : 'text-gray-400'}`}>
                    {tab}
                  </Text>
                  {activeTab === index && (
                    <LinearGradient
                      colors={['#16a34a', '#14b8a6']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      className="absolute -bottom-px left-0 right-0 h-[3px] rounded-t"
                    />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* List Selector and Add Button */}
          <View className="flex-row items-center justify-between px-4 py-4">
            <TouchableOpacity 
              className="flex-1 flex-row items-center bg-white/[0.05] rounded-lg px-4 py-3 mr-3 border border-white/[0.08]"
              onPress={() => setShowWatchlistPicker(true)}
            >
              <Text className="flex-1 text-[15px] font-medium text-white">{selectedWatchlistName}</Text>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M6 9l6 6 6-6"
                  stroke={Neutral.gray300}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
            <TouchableOpacity 
              className="rounded-lg overflow-hidden"
              onPress={() => setShowAddTickerModal(true)}
              disabled={!selectedWatchlistId}
            >
              <LinearGradient
                colors={['#16a34a', '#14b8a6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                className="px-6 py-3"
              >
                <Text className="text-[15px] font-semibold text-white">Thêm mã</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Stock Table Header */}
          <View className="flex-row items-center px-4 py-3 bg-white/[0.02] border-b border-white/[0.05]">
            <Text className="flex-1 text-[13px] font-semibold text-gray-400">Mã CK</Text>
            <Text className="flex-1 text-[13px] font-semibold text-gray-400 text-right">Khớp</Text>
            <Text className="flex-1 text-[13px] font-semibold text-gray-400 text-center">+/-</Text>
            <Text className="flex-[1.2] text-[13px] font-semibold text-gray-400 text-right">Tổng KL</Text>
            <View className="w-[30px]" />
          </View>

          {/* Stock List */}
          {isLoading ? (
            <View className="flex-1 items-center justify-center py-20">
              <ActivityIndicator size="large" color={Primary[500]} />
              <Text className="text-gray-400 mt-4">Đang tải danh mục...</Text>
            </View>
          ) : stockData.length === 0 ? (
            <View className="flex-1 items-center justify-center py-20">
              <Svg width={60} height={60} viewBox="0 0 24 24" fill="none">
                <Circle cx="12" cy="12" r="10" stroke={Neutral.gray600} strokeWidth="2" />
                <Path d="M8 12h8M12 8v8" stroke={Neutral.gray600} strokeWidth="2" strokeLinecap="round" />
              </Svg>
              <Text className="text-gray-300 text-[16px] font-semibold mt-4">Danh mục trống</Text>
              <Text className="text-gray-500 text-[14px] mt-2">Bấm "Thêm mã" để thêm cổ phiếu</Text>
            </View>
          ) : (
            <FlatList
              data={stockData}
              renderItem={renderStockItem}
              keyExtractor={item => item.id}
              className="flex-1"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 100 }}
            />
          )}

          {/* Watchlist Picker Modal */}
          <Modal
            visible={showWatchlistPicker}
            transparent
            animationType="slide"
            onRequestClose={() => setShowWatchlistPicker(false)}
          >
            <TouchableOpacity 
              className="flex-1 bg-black/50"
              activeOpacity={1}
              onPress={() => setShowWatchlistPicker(false)}
            >
              <View className="flex-1 justify-end">
                <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
                  <View className="bg-[#1a1a1a] rounded-t-3xl border-t border-white/[0.1]">
                    {/* Header */}
                    <View className="flex-row items-center justify-between px-6 py-4 border-b border-white/[0.05]">
                      <Text className="text-white text-[18px] font-bold">Chọn danh mục</Text>
                      <TouchableOpacity onPress={() => setShowWatchlistPicker(false)}>
                        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                          <Path
                            d="M18 6L6 18M6 6l12 12"
                            stroke={Neutral.gray400}
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </Svg>
                      </TouchableOpacity>
                    </View>
                    
                    {/* Create New Watchlist Button */}
                    <TouchableOpacity
                      className="mx-6 mt-4 mb-2 overflow-hidden rounded-xl"
                      onPress={() => {
                        setShowWatchlistPicker(false);
                        setShowCreateWatchlistModal(true);
                      }}
                    >
                      <LinearGradient
                        colors={['#16a34a', '#14b8a6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        className="px-4 py-3.5 flex-row items-center justify-center"
                      >
                        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
                          <Path
                            d="M12 5v14m-7-7h14"
                            stroke="#ffffff"
                            strokeWidth={2}
                            strokeLinecap="round"
                          />
                        </Svg>
                        <Text className="text-white text-[15px] font-semibold">Tạo danh mục mới</Text>
                      </LinearGradient>
                    </TouchableOpacity>

                    {/* Watchlist Items */}
                    <ScrollView className="max-h-[400px]">
                      {watchlists.map((watchlist) => (
                        <TouchableOpacity
                          key={watchlist.id}
                          className="px-6 py-4 border-b border-white/[0.03]"
                          onPress={() => {
                            setSelectedWatchlistId(watchlist.id);
                            fetchWatchlistById(watchlist.id);
                            setShowWatchlistPicker(false);
                          }}
                        >
                          <View className="flex-row items-center justify-between">
                            <View className="flex-1">
                              <Text className="text-white text-[16px] font-semibold mb-1">
                                {watchlist.name}
                              </Text>
                              <Text className="text-gray-400 text-[13px]">
                                {watchlist.tickerCount} mã
                              </Text>
                            </View>
                            {selectedWatchlistId === watchlist.id && (
                              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                                <Path
                                  d="M20 6L9 17l-5-5"
                                  stroke={Primary[500]}
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </Svg>
                            )}
                          </View>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Modal>

          {/* Add Ticker Modal */}
          <AddTickerModal
            visible={showAddTickerModal}
            onClose={() => setShowAddTickerModal(false)}
            onAddTicker={handleAddTicker}
            existingTickers={selectedWatchlist?.tickers || []}
          />

          {/* Create Watchlist Modal */}
          <CreateWatchlistModal
            visible={showCreateWatchlistModal}
            onClose={() => setShowCreateWatchlistModal(false)}
            onCreate={handleCreateWatchlist}
          />
        </LinearGradient>
      </SafeAreaView>
    </>
  );
};
