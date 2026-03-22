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
  ActivityIndicator,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stock, Neutral, Primary } from '@/constants';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useWatchlist, useMarketData } from '@/context';
import { AddTickerModal } from '@/components/modals/AddTickerModal';

interface StockData {
  id: string;
  symbol: string;
  price: number;
  change: number;
  totalVolume: number;
  changePercent: number;
}

const MOCK_STOCKS: StockData[] = [
  { id: '1', symbol: 'VND', price: 18.50, change: 0.05, totalVolume: 10447600, changePercent: 0.27 },
  { id: '2', symbol: 'CTR', price: 96.70, change: 0.70, totalVolume: 613000, changePercent: 0.73 },
  { id: '3', symbol: 'HAH', price: 56.50, change: 0.30, totalVolume: 1262300, changePercent: 0.53 },
  { id: '4', symbol: 'SSI', price: 31.15, change: 0, totalVolume: 18979800, changePercent: 0 },
  { id: '5', symbol: 'FPT', price: 104.50, change: -1.60, totalVolume: 10833200, changePercent: -1.51 },
  { id: '6', symbol: 'MSN', price: 84.00, change: -0.10, totalVolume: 10777800, changePercent: -0.12 },
  { id: '7', symbol: 'VIC', price: 140.50, change: 0, totalVolume: 6881400, changePercent: 0 },
  { id: '8', symbol: 'HPG', price: 25.80, change: 0.15, totalVolume: 8543200, changePercent: 0.58 },
  { id: '9', symbol: 'VCB', price: 89.50, change: -0.50, totalVolume: 5432100, changePercent: -0.56 },
  { id: '10', symbol: 'TCB', price: 45.20, change: 0.80, totalVolume: 9876500, changePercent: 1.80 },
  
];

const TABS = ['Danh mục', 'Thị trường', 'Phái sinh', 'Chứng quyền', 'ETF'];

export const PriceBoardScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<any>>();
  const { 
    watchlists, 
    isLoading: watchlistLoading, 
    selectedWatchlist,
    fetchWatchlistById,
    createWatchlist,
    deleteWatchlist,
    addTickerToWatchlist,
    removeTickerFromWatchlist,
  } = useWatchlist();

  const { subscribeToSymbols, unsubscribeFromSymbols, getSymbolData } = useMarketData();
  
  const [activeTab, setActiveTab] = useState(0);
  const [selectedWatchlistId, setSelectedWatchlistId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showWatchlistPicker, setShowWatchlistPicker] = useState(false);
  const [showCreateWatchlist, setShowCreateWatchlist] = useState(false);
  const [showAddTickerModal, setShowAddTickerModal] = useState(false);
  const [newWatchlistName, setNewWatchlistName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Load first watchlist when component mounts or watchlists change
  useEffect(() => {
    if (watchlists.length > 0 && !selectedWatchlistId) {
      const firstWatchlistId = watchlists[0].id;
      setSelectedWatchlistId(firstWatchlistId);
      fetchWatchlistById(firstWatchlistId);
    }
  }, [watchlists]);

  // Subscribe to SignalR when selected watchlist tickers change
  useEffect(() => {
    if (!selectedWatchlist?.tickers?.length) return;

    const tickers = selectedWatchlist.tickers.map(t => t.toUpperCase());
    subscribeToSymbols(tickers);

    return () => {
      unsubscribeFromSymbols(tickers);
    };
  }, [selectedWatchlist?.tickers]);

  const handleSelectWatchlist = (id: number) => {
    setSelectedWatchlistId(id);
    fetchWatchlistById(id);
    setShowWatchlistPicker(false);
  };

  const handleCreateWatchlist = async () => {
    if (!newWatchlistName.trim()) return;
    
    setIsCreating(true);
    const success = await createWatchlist({
      name: newWatchlistName.trim(),
      tickers: [],
    });
    setIsCreating(false);
    
    if (success) {
      setNewWatchlistName('');
      setShowCreateWatchlist(false);
    }
  };

  const handleDeleteWatchlist = async (id: number) => {
    await deleteWatchlist(id);
    if (selectedWatchlistId === id) {
      setSelectedWatchlistId(null);
    }
  };

  const handleAddTickerToWatchlist = async (ticker: string): Promise<boolean> => {
    if (!selectedWatchlistId) {
      console.error('No watchlist selected');
      return false;
    }

    const success = await addTickerToWatchlist(selectedWatchlistId, ticker);
    if (success) {
      // Refresh the selected watchlist to show new ticker
      await fetchWatchlistById(selectedWatchlistId);
    }
    return success;
  };

  const handleRemoveTickerFromWatchlist = async (ticker: string) => {
    if (!selectedWatchlistId) return;

    const success = await removeTickerFromWatchlist(selectedWatchlistId, ticker);
    if (success) {
      // Refresh the selected watchlist
      await fetchWatchlistById(selectedWatchlistId);
    }
  };

  const formatPrice = (num: number) => {
    // Giá VN tính theo đồng, chia 1000 để hiển thị dạng nghìn đồng
    const val = num / 1000;
    return val.toFixed(2);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      const formatted = (num / 1000000).toFixed(2);
      return `${formatted}M`;
    } else if (num >= 1000) {
      const formatted = (num / 1000).toFixed(2);
      return `${parseFloat(formatted).toFixed(2)}K`;
    }
    return num.toFixed(2);
  };

  const formatVolume = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(2).replace(/\.?0+$/, '')} Triệu`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(2).replace(/\.?0+$/, '')} Nghìn`;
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
    const changeDisplay = item.change === 0 ? '-'
      : item.change > 0
        ? `+${(item.change / 1000).toFixed(2)}`
        : `${(item.change / 1000).toFixed(2)}`;
    
    return (
      <TouchableOpacity
        className="flex-row items-center px-4 py-4 border-b border-white/[0.03]"
        onPress={() => navigation.navigate('StockDetail', { ticker: item.symbol })}
        activeOpacity={0.7}
      >
        <Text className="flex-1 text-[15px] font-bold" style={{ color: changeColor }}>{item.symbol}</Text>
        <Text className="flex-1 text-[15px] font-semibold text-right" style={{ color: changeColor }}>{formatPrice(item.price)}</Text>
        <Text className="flex-1 text-[14px] font-semibold text-center" style={{ color: changeColor }}>
          {changeDisplay}
        </Text>
        <Text className="flex-[1.2] text-[13px] font-medium text-right" style={{ color: Neutral.gray400 }}>{formatVolume(item.totalVolume)}</Text>
        
        {/* Delete button - only show in watchlist tab */}
        {activeTab === 0 && selectedWatchlistId && (
          <TouchableOpacity 
            className="w-[30px] items-center justify-center ml-2"
            onPress={(e) => {
              e.stopPropagation();
              handleRemoveTickerFromWatchlist(item.symbol);
            }}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M6 18L18 6M6 6l12 12"
                stroke="#ef4444"
                strokeWidth={2}
                strokeLinecap="round"
              />
            </Svg>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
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

          {/* List Selector and Add Button - Only show for Watchlist tab */}
          {activeTab === 0 && (
            <View className="flex-row items-center justify-between px-4 py-4">
              <TouchableOpacity 
                className="flex-1 flex-row items-center bg-white/[0.05] rounded-lg px-4 py-3 mr-3 border border-white/[0.08]"
                onPress={() => setShowWatchlistPicker(true)}
                disabled={watchlists.length === 0}
              >
                <Text className="flex-1 text-[15px] font-medium text-white">
                  {selectedWatchlistId && watchlists.find(w => w.id === selectedWatchlistId)?.name || 'Chọn danh mục'}
                </Text>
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
              
              {/* Show "Thêm mã" if watchlist is selected, otherwise "Tạo mới" */}
              {selectedWatchlistId ? (
                <TouchableOpacity 
                  className="rounded-lg overflow-hidden"
                  onPress={() => setShowAddTickerModal(true)}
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
              ) : (
                <TouchableOpacity 
                  className="rounded-lg overflow-hidden"
                  onPress={() => setShowCreateWatchlist(true)}
                >
                  <LinearGradient
                    colors={['#16a34a', '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="px-6 py-3"
                  >
                    <Text className="text-[15px] font-semibold text-white">Tạo mới</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Stock Table Header */}
          <View className="flex-row items-center px-4 py-3 bg-white/[0.02] border-b border-white/[0.05]">
            <Text className="flex-1 text-[13px] font-semibold text-gray-400">Mã CK</Text>
            <Text className="flex-1 text-[13px] font-semibold text-gray-400 text-right">Khớp</Text>
            <Text className="flex-1 text-[13px] font-semibold text-gray-400 text-center">+/-</Text>
            <Text className="flex-[1.2] text-[13px] font-semibold text-gray-400 text-right">Tổng KL</Text>
            <View className="w-[30px]" />
          </View>

          {/* Stock List */}
          {activeTab === 0 ? (
            // Watchlist tab content
            watchlistLoading ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator size="large" color={Primary[400]} />
                <Text className="text-gray-400 mt-4">Đang tải...</Text>
              </View>
            ) : watchlists.length === 0 ? (
              <View className="flex-1 items-center justify-center px-6">
                <View className="w-24 h-24 rounded-full bg-white/[0.05] items-center justify-center mb-6">
                  <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M9 11H3v2h6v-2zm0 4H3v2h6v-2zm0-8H3v2h6V7zm0 12H3v2h6v-2zm2-8v6c0 1.1.9 2 2 2h9l-5-5 1.41-1.41L21.18 15H21V5c0-1.1-.9-2-2-2H5.82l2 2H19v10h-6c-1.1 0-2 .9-2 2v2H5V5h.18l2 2z"
                      fill={Neutral.gray400}
                    />
                  </Svg>
                </View>
                <Text className="text-xl font-bold text-white mb-2">Chưa có danh mục</Text>
                <Text className="text-center text-gray-400 mb-6">Tạo danh mục đầu tiên để theo dõi cổ phiếu yêu thích</Text>
                <TouchableOpacity 
                  className="overflow-hidden rounded-xl"
                  onPress={() => setShowCreateWatchlist(true)}
                >
                  <LinearGradient
                    colors={['#16a34a', '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="px-8 py-4"
                  >
                    <Text className="text-[16px] font-semibold text-white">Tạo danh mục mới</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : selectedWatchlist && selectedWatchlist.tickers.length > 0 ? (
              <FlatList
                data={selectedWatchlist.tickers.map((ticker, index) => {
                  const md = getSymbolData(ticker);
                  return {
                    id: `${ticker}-${index}`,
                    symbol: ticker,
                    price: md?.lastPrice ?? 0,
                    change: md?.change ?? 0,
                    totalVolume: md?.totalVol ?? 0,
                    changePercent: md?.ratioChange ?? 0,
                  };
                })}
                renderItem={renderStockItem}
                keyExtractor={item => item.id}
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
              />
            ) : (
              <View className="flex-1 items-center justify-center px-6">
                <View className="w-20 h-20 rounded-full bg-white/[0.05] items-center justify-center mb-4">
                  <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"
                      fill={Neutral.gray400}
                    />
                  </Svg>
                </View>
                <Text className="text-lg font-semibold text-white mb-2">Danh mục trống</Text>
                <Text className="text-center text-gray-400">Thêm mã cổ phiếu vào danh mục này</Text>
              </View>
            )
          ) : (
            // Other tabs (Market, Derivatives, etc.)
            <FlatList
              data={MOCK_STOCKS}
              renderItem={renderStockItem}
              keyExtractor={item => item.id}
              className="flex-1"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 100 }}
            />
          )}
        </LinearGradient>

        {/* Watchlist Picker Modal */}
        <Modal
          visible={showWatchlistPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowWatchlistPicker(false)}
        >
          <TouchableOpacity 
            activeOpacity={1}
            onPress={() => setShowWatchlistPicker(false)}
            className="flex-1 bg-black/70 justify-end"
          >
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
              <View className="bg-[#1a1a1a] rounded-t-3xl pt-2 pb-8">
                {/* Handle bar */}
                <View className="w-12 h-1.5 bg-white/[0.15] rounded-full self-center mb-4" />
                
                <Text className="text-xl font-bold text-white px-6 mb-4">Chọn danh mục</Text>
                
                <ScrollView className="max-h-96">
                  {watchlists.map((watchlist) => (
                    <TouchableOpacity
                      key={watchlist.id}
                      onPress={() => handleSelectWatchlist(watchlist.id)}
                      className={`px-6 py-4 border-b border-white/[0.05] ${selectedWatchlistId === watchlist.id ? 'bg-white/[0.05]' : ''}`}
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="flex-1">
                          <Text className="text-white text-[16px] font-semibold mb-1">{watchlist.name}</Text>
                          <Text className="text-gray-400 text-[13px]">{watchlist.tickerCount} mã</Text>
                        </View>
                        {selectedWatchlistId === watchlist.id && (
                          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                            <Path
                              d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
                              fill={Primary[400]}
                            />
                          </Svg>
                        )}
                      </View>
                    </TouchableOpacity>
                  ))}
                  
                  {/* Create New Watchlist Button */}
                  <TouchableOpacity
                    onPress={() => {
                      setShowWatchlistPicker(false);
                      setShowCreateWatchlist(true);
                    }}
                    className="px-6 py-4 border-t border-white/[0.1] mt-2"
                  >
                    <View className="flex-row items-center">
                      <View className="w-10 h-10 rounded-full bg-white/[0.08] items-center justify-center mr-3">
                        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                          <Path
                            d="M12 5v14m-7-7h14"
                            stroke={Primary[400]}
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </Svg>
                      </View>
                      <Text className="text-[16px] font-semibold" style={{ color: Primary[400] }}>
                        Tạo danh mục mới
                      </Text>
                    </View>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Create Watchlist Modal */}
        <Modal
          visible={showCreateWatchlist}
          transparent
          animationType="fade"
          onRequestClose={() => setShowCreateWatchlist(false)}
        >
          <TouchableOpacity 
            activeOpacity={1}
            onPress={() => setShowCreateWatchlist(false)}
            className="flex-1 bg-black/70 justify-center items-center px-6"
          >
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()} className="w-full">
              <View className="bg-[#1a1a1a] rounded-2xl p-6 border border-white/[0.1]">
                <Text className="text-xl font-bold text-white mb-6">Tạo danh mục mới</Text>
                
                <View className="mb-6">
                  <Text className="text-gray-400 text-[14px] mb-2">Tên danh mục</Text>
                  <View className="bg-white/[0.08] rounded-xl px-4 py-3 border border-white/[0.1]">
                    <TextInput
                      value={newWatchlistName}
                      onChangeText={setNewWatchlistName}
                      placeholder="VD: Danh mục cổ phiếu yêu thích"
                      placeholderTextColor={Neutral.gray500}
                      className="text-white text-[15px]"
                      style={{ color: '#ffffff' }}
                      autoFocus
                    />
                  </View>
                </View>

                <View className="flex-row gap-3">
                  <TouchableOpacity 
                    onPress={() => {
                      setShowCreateWatchlist(false);
                      setNewWatchlistName('');
                    }}
                    className="flex-1 bg-white/[0.08] rounded-xl py-3.5 border border-white/[0.1]"
                    disabled={isCreating}
                  >
                    <Text className="text-white text-center font-semibold text-[15px]">Hủy</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    onPress={handleCreateWatchlist}
                    className="flex-1 overflow-hidden rounded-xl"
                    disabled={!newWatchlistName.trim() || isCreating}
                  >
                    <LinearGradient
                      colors={newWatchlistName.trim() && !isCreating ? ['#16a34a', '#14b8a6'] : ['#374151', '#4b5563']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      className="py-3.5"
                    >
                      {isCreating ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text className="text-white text-center font-semibold text-[15px]">Tạo</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Add Ticker Modal */}
        <AddTickerModal
          visible={showAddTickerModal}
          onClose={() => setShowAddTickerModal(false)}
          onAddTicker={handleAddTickerToWatchlist}
          existingTickers={selectedWatchlist?.tickers || []}
        />
      </SafeAreaView>
    </>
  );
};
