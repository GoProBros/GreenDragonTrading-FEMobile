/**
 * WatchlistEmptyStates — Three full-screen states used by the Watchlist tab:
 *  - Loading  (initial fetch)
 *  - Error    (fetch failed and there is no cached data)
 *  - Empty    (user has no watchlists yet)
 *  - EmptyTickers (user has watchlists but the selected one is empty)
 */

import React from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Neutral, Primary, Semantic, Gradients } from '@/constants';
import type { AppColors } from '@/constants';

interface BaseProps {
  paddingBottom: number;
  colors: AppColors;
}

interface LoadingProps extends BaseProps {
  loadingLabel: string;
}

export const WatchlistLoadingState: React.FC<LoadingProps> = ({ paddingBottom, loadingLabel, colors }) => (
  <View className="flex-1 items-center justify-center" style={{ paddingBottom }}>
    <ActivityIndicator size="large" color={Primary[400]} />
    <Text className="mt-4" style={{ color: colors.textMuted }}>{loadingLabel}</Text>
  </View>
);

interface ErrorProps extends BaseProps {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}

export const WatchlistErrorState: React.FC<ErrorProps> = ({
  paddingBottom,
  message,
  retryLabel,
  onRetry,
  colors,
}) => (
  <View className="flex-1 items-center justify-center px-6" style={{ paddingBottom }}>
    <View
      className="w-24 h-24 rounded-full items-center justify-center mb-6"
      style={{ backgroundColor: colors.bgSubtle }}
    >
      <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
          fill={Semantic.danger}
        />
      </Svg>
    </View>
    <Text className="text-xl font-bold mb-2" style={{ color: colors.textPrimary }}>
      Không thể tải danh mục
    </Text>
    <Text className="text-center mb-6" style={{ color: colors.textMuted }}>{message}</Text>
    <TouchableOpacity className="overflow-hidden rounded-xl" onPress={onRetry}>
      <LinearGradient
        colors={[Gradients.dangerDeep[1], Gradients.dangerDeep[0]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        className="px-8 py-4"
      >
        <Text className="text-[16px] font-semibold text-white">{retryLabel}</Text>
      </LinearGradient>
    </TouchableOpacity>
  </View>
);

interface NoWatchlistsProps extends BaseProps {
  title: string;
  subtitle: string;
  ctaLabel: string;
  onCreate: () => void;
}

export const NoWatchlistsState: React.FC<NoWatchlistsProps> = ({
  paddingBottom,
  title,
  subtitle,
  ctaLabel,
  onCreate,
  colors,
}) => (
  <View className="flex-1 items-center justify-center px-6" style={{ paddingBottom }}>
    <View
      className="w-24 h-24 rounded-full items-center justify-center mb-6"
      style={{ backgroundColor: colors.bgSubtle }}
    >
      <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
        <Path
          d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"
          fill={Neutral.gray400}
        />
      </Svg>
    </View>
    <Text className="text-xl font-bold mb-2" style={{ color: colors.textPrimary }}>{title}</Text>
    <Text className="text-center mb-6" style={{ color: colors.textMuted }}>{subtitle}</Text>
    <TouchableOpacity className="overflow-hidden rounded-xl" onPress={onCreate}>
      <LinearGradient
        colors={Gradients.primaryTeal}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        className="px-8 py-4"
      >
        <Text className="text-[16px] font-semibold text-white">{ctaLabel}</Text>
      </LinearGradient>
    </TouchableOpacity>
  </View>
);

interface EmptyTickersProps extends BaseProps {
  title: string;
  subtitle: string;
}

export const EmptyTickersState: React.FC<EmptyTickersProps> = ({
  paddingBottom,
  title,
  subtitle,
  colors,
}) => (
  <View className="flex-1 items-center justify-center px-6" style={{ paddingBottom }}>
    <View
      className="w-20 h-20 rounded-full items-center justify-center mb-4"
      style={{ backgroundColor: colors.bgSubtle }}
    >
      <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
        <Path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill={Neutral.gray400} />
      </Svg>
    </View>
    <Text className="text-lg font-semibold mb-2" style={{ color: colors.textPrimary }}>{title}</Text>
    <Text className="text-center" style={{ color: colors.textMuted }}>{subtitle}</Text>
  </View>
);
