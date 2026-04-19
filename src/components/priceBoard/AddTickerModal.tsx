/**
 * AddTickerModal
 * Modal để tìm kiếm và thêm mã chứng khoán vào watchlist
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Neutral, Primary, darkColors, Gradients, SEARCH_DEBOUNCE_MS } from '@/constants';
import { symbolService } from '@/services/rest';
import { SimpleSymbolDto } from '@/types/symbol';
import { useDebounce } from '@/hooks/shared';

interface AddTickerModalProps {
  visible: boolean;
  onClose: () => void;
  onAddTicker: (ticker: string) => Promise<boolean>;
  existingTickers: string[];
}

export const AddTickerModal: React.FC<AddTickerModalProps> = ({
  visible,
  onClose,
  onAddTicker,
  existingTickers,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SimpleSymbolDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);

  const debouncedSearchQuery = useDebounce(searchQuery, SEARCH_DEBOUNCE_MS);

  // Search symbols when debounced query changes
  useEffect(() => {
    if (debouncedSearchQuery.trim().length >= 1) {
      searchSymbols(debouncedSearchQuery);
    } else {
      setSearchResults([]);
    }
  }, [debouncedSearchQuery]);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (visible) {
      setSearchQuery('');
      setSearchResults([]);
      setSelectedTicker(null);
    }
  }, [visible]);

  const searchSymbols = async (query: string) => {
    setIsSearching(true);
    try {
      const response = await symbolService.searchSymbols({
        searchTerm: query,
        isTickerOnly: false,
        pageIndex: 1,
        pageSize: 20,
      });

      if (response.isSuccess && response.data) {
        setSearchResults(response.data.items);
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      if (__DEV__) console.error('Error searching symbols:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddTicker = async (ticker: string) => {
    setIsAdding(true);
    setSelectedTicker(ticker);
    
    const success = await onAddTicker(ticker);
    
    setIsAdding(false);
    setSelectedTicker(null);
    
    if (success) {
      onClose();
    }
  };

  const isTickerInWatchlist = (ticker: string) => {
    return existingTickers.includes(ticker);
  };

  const renderSymbolItem = ({ item }: { item: SimpleSymbolDto }) => {
    const isInWatchlist = isTickerInWatchlist(item.ticker);
    const isAddingThis = isAdding && selectedTicker === item.ticker;

    return (
      <TouchableOpacity
        onPress={() => !isInWatchlist && !isAdding && handleAddTicker(item.ticker)}
        disabled={isInWatchlist || isAdding}
        className={`px-4 py-3.5 border-b border-white/[0.05] ${isInWatchlist ? 'opacity-40' : ''}`}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-white text-[16px] font-bold mb-1">{item.ticker}</Text>
            <Text className="text-gray-400 text-[13px]" numberOfLines={1}>
              {item.viCompanyName || item.enCompanyName || 'N/A'}
            </Text>
          </View>

          {isInWatchlist ? (
            <View className="flex-row items-center bg-white/[0.05] rounded-lg px-3 py-2">
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" style={{ marginRight: 6 }}>
                <Path
                  d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
                  fill={Neutral.gray400}
                />
              </Svg>
              <Text className="text-gray-400 text-[13px] font-medium">Đã có</Text>
            </View>
          ) : isAddingThis ? (
            <ActivityIndicator size="small" color={Primary[400]} />
          ) : (
            <View className="overflow-hidden rounded-lg">
              <LinearGradient
                colors={Gradients.primaryTeal}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                className="px-4 py-2"
              >
                <Text className="text-white text-[13px] font-semibold">Thêm</Text>
              </LinearGradient>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View className="flex-1 bg-black/70">
          <TouchableWithoutFeedback>
            <View className="flex-1 mt-20 rounded-t-3xl" style={{ backgroundColor: darkColors.bgCardAlt }}>
              {/* Header */}
              <View className="px-6 pt-6 pb-4 border-b border-white/[0.05]">
                <View className="flex-row items-center justify-between mb-4">
                  <Text className="text-xl font-bold text-white">Thêm mã chứng khoán</Text>
                  <TouchableOpacity onPress={onClose} className="w-8 h-8 items-center justify-center">
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M18 6L6 18M6 6l12 12"
                        stroke={Neutral.gray300}
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                    </Svg>
                  </TouchableOpacity>
                </View>

                {/* Search Input */}
                <View className="bg-white/[0.08] rounded-xl px-4 py-3 border border-white/[0.1] flex-row items-center">
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={{ marginRight: 10 }}>
                    <Path
                      d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35"
                      stroke={Primary[400]}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  </Svg>
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Tìm theo mã hoặc tên công ty..."
                    placeholderTextColor={Neutral.gray500}
                    className="flex-1 text-white text-[15px]"
                    style={{ color: Neutral.white }}
                    autoFocus
                    autoCapitalize="characters"
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')} className="ml-2">
                      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                        <Path
                          d="M18 6L6 18M6 6l12 12"
                          stroke={Neutral.gray400}
                          strokeWidth={2}
                          strokeLinecap="round"
                        />
                      </Svg>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Search Results */}
              {isSearching ? (
                <View className="flex-1 items-center justify-center">
                  <ActivityIndicator size="large" color={Primary[400]} />
                  <Text className="text-gray-400 mt-4">Đang tìm kiếm...</Text>
                </View>
              ) : searchQuery.trim().length === 0 ? (
                <View className="flex-1 items-center justify-center px-6">
                  <View className="w-20 h-20 rounded-full bg-white/[0.05] items-center justify-center mb-4">
                    <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35"
                        stroke={Neutral.gray400}
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                    </Svg>
                  </View>
                  <Text className="text-gray-400 text-center">
                    Nhập mã hoặc tên công ty để tìm kiếm
                  </Text>
                </View>
              ) : searchResults.length === 0 ? (
                <View className="flex-1 items-center justify-center px-6">
                  <Text className="text-gray-400 text-center">
                    Không tìm thấy kết quả cho "{searchQuery}"
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={searchResults}
                  renderItem={renderSymbolItem}
                  keyExtractor={(item) => item.ticker}
                  className="flex-1"
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                />
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
