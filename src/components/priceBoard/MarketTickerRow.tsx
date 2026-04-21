/**
 * MarketTickerRow — single row in the market price board.
 * Subscribes to per-ticker realtime updates and animates flash on price change.
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { useTheme } from '@/context';
import { Stock } from '@/constants';
import marketDataService from '@/services/marketData';
import type { MarketSymbolDto } from '@/types/marketData';
import {
  calcPriceColor,
  formatPrice,
  formatPriceChange,
  formatVolume,
} from '@/utils/priceBoard';

interface Props {
  ticker: string;
  onPress: (ticker: string) => void;
}

export const MarketTickerRow = React.memo(({ ticker, onPress }: Props) => {
  const { colors } = useTheme();
  const [data, setData] = useState<MarketSymbolDto | undefined>(
    () => marketDataService.getSymbolSnapshot(ticker),
  );
  const flashUpAnim = useRef(new Animated.Value(0)).current;
  const flashDownAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setData(marketDataService.getSymbolSnapshot(ticker));
    let prev: number | undefined;
    return marketDataService.onTickerData(ticker, (next) => {
      setData(next);
      if (prev !== undefined && next?.lastPrice !== undefined) {
        const targetAnim = next.lastPrice > prev ? flashUpAnim : flashDownAnim;
        Animated.sequence([
          Animated.timing(targetAnim, { toValue: 0.25, duration: 60, useNativeDriver: true }),
          Animated.timing(targetAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]).start();
      }
      prev = next?.lastPrice;
    });
  }, [ticker, flashUpAnim, flashDownAnim]);

  const priceColor = calcPriceColor(data);
  const priceText = formatPrice(data?.lastPrice);
  const changeText = data ? formatPriceChange(data.change) : '--';
  const volText = formatVolume(data?.totalVol ?? 0);

  return (
    <TouchableOpacity
      style={{ borderBottomWidth: 1, borderBottomColor: colors.borderFaint, overflow: 'hidden' }}
      onPress={() => onPress(ticker)}
      activeOpacity={0.7}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: Stock.increase,
          opacity: flashUpAnim,
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: Stock.decrease,
          opacity: flashDownAnim,
        }}
      />
      <View className="flex-row items-center px-4 py-3.5">
        <Text className="flex-1 text-[14px] font-bold" style={{ color: priceColor }}>{ticker}</Text>
        <Text className="flex-1 text-[14px] font-semibold text-right" style={{ color: priceColor }}>{priceText}</Text>
        <Text className="flex-1 text-[13px] font-semibold text-center" style={{ color: priceColor }}>{changeText}</Text>
        <Text className="flex-[1.2] text-[13px] text-right" style={{ color: colors.textMuted }}>{volText}</Text>
      </View>
    </TouchableOpacity>
  );
});

MarketTickerRow.displayName = 'MarketTickerRow';
