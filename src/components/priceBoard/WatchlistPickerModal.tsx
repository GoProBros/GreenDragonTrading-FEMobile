/**
 * WatchlistPickerModal — Bottom-sheet modal for choosing the active watchlist.
 * Includes a top "Create new watchlist" CTA that switches to the create modal.
 */

import React from 'react';
import { View, Text, ScrollView, Modal, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Neutral, Primary, Gradients } from '@/constants';
import type { AppColors } from '@/constants';
import type { WatchListListItemDto } from '@/types/watchlist';

interface WatchlistPickerModalProps {
  visible: boolean;
  watchlists: WatchListListItemDto[];
  selectedId: number | null;
  title: string;
  createLabel: string;
  tickerCountLabel: (count: number) => string;
  onSelect: (id: number) => void;
  onCreatePress: () => void;
  onClose: () => void;
  colors: AppColors;
}

export const WatchlistPickerModal: React.FC<WatchlistPickerModalProps> = ({
  visible,
  watchlists,
  selectedId,
  title,
  createLabel,
  tickerCountLabel,
  onSelect,
  onCreatePress,
  onClose,
  colors,
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <TouchableOpacity activeOpacity={1} onPress={onClose} className="flex-1 bg-black/70 justify-end">
      <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
        <View className="rounded-t-3xl pt-2 pb-8" style={{ backgroundColor: colors.bgCard }}>
          <View
            className="w-12 h-1.5 rounded-full self-center mb-4"
            style={{ backgroundColor: colors.handleBar }}
          />
          <Text className="text-xl font-bold px-6 mb-3" style={{ color: colors.textPrimary }}>{title}</Text>

          <TouchableOpacity onPress={onCreatePress} className="mx-4 mb-3 rounded-xl overflow-hidden">
            <LinearGradient
              colors={Gradients.primaryTeal}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="flex-row items-center px-4 py-3"
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
                <Path
                  d="M12 5v14m-7-7h14"
                  stroke={Neutral.white}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </Svg>
              <Text className="text-[15px] font-semibold text-white">{createLabel}</Text>
            </LinearGradient>
          </TouchableOpacity>

          {watchlists.length > 0 && (
            <View className="mx-4 mb-1 border-t" style={{ borderTopColor: colors.borderSubtle }} />
          )}

          <ScrollView className="max-h-80">
            {watchlists.map((watchlist) => {
              const isSelected = selectedId === watchlist.id;
              return (
                <TouchableOpacity
                  key={watchlist.id}
                  onPress={() => onSelect(watchlist.id)}
                  className="px-6 py-4"
                  style={{
                    borderBottomWidth: 1,
                    borderBottomColor: colors.borderFaint,
                    backgroundColor: isSelected ? colors.bgSubtle : 'transparent',
                  }}
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1">
                      <Text className="text-[16px] font-semibold mb-1" style={{ color: colors.textPrimary }}>
                        {watchlist.name}
                      </Text>
                      <Text className="text-[13px]" style={{ color: colors.textMuted }}>
                        {tickerCountLabel(watchlist.tickerCount)}
                      </Text>
                    </View>
                    {isSelected && (
                      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                        <Path
                          d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
                          fill={Primary[400]}
                        />
                      </Svg>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </TouchableOpacity>
  </Modal>
);
