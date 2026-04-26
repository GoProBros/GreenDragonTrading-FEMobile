/**
 * WatchlistSelectorBar — Watchlist picker dropdown + contextual action button
 * (either "Add ticker" when a watchlist is selected, or "Create new" when none is).
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Neutral, Primary, Gradients } from '@/constants';
import type { AppColors } from '@/constants';

interface WatchlistSelectorBarProps {
  selectedName: string | null;
  hasWatchlists: boolean;
  isWatchlistSelected: boolean;
  placeholder: string;
  addTickerLabel: string;
  createLabel: string;
  onPickerPress: () => void;
  onAddTickerPress: () => void;
  onCreatePress: () => void;
  colors: AppColors;
}

export const WatchlistSelectorBar: React.FC<WatchlistSelectorBarProps> = ({
  selectedName,
  hasWatchlists,
  isWatchlistSelected,
  placeholder,
  addTickerLabel,
  createLabel,
  onPickerPress,
  onAddTickerPress,
  onCreatePress,
  colors,
}) => (
  <View className="flex-row items-center justify-between px-4 py-4">
    <TouchableOpacity
      className="flex-1 flex-row items-center rounded-lg px-4 py-3 mr-3 border"
      style={{ backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle }}
      onPress={onPickerPress}
      disabled={!hasWatchlists}
    >
      <Text className="flex-1 text-[15px] font-medium" style={{ color: colors.textPrimary }}>
        {selectedName ?? placeholder}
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

    {isWatchlistSelected ? (
      <TouchableOpacity className="rounded-lg overflow-hidden" onPress={onAddTickerPress}>
        <LinearGradient
          colors={Gradients.primaryTeal}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          className="px-6 py-3"
        >
          <Text className="text-[15px] font-semibold text-white">{addTickerLabel}</Text>
        </LinearGradient>
      </TouchableOpacity>
    ) : (
      <TouchableOpacity className="rounded-lg overflow-hidden" onPress={onCreatePress}>
        <LinearGradient
          colors={Gradients.primaryTeal}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          className="px-6 py-3"
        >
          <Text className="text-[15px] font-semibold text-white">{createLabel}</Text>
        </LinearGradient>
      </TouchableOpacity>
    )}
  </View>
);
