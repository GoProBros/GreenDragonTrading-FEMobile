/**
 * WatchlistTickerRow — single row in the user watchlist.
 * Same as MarketTickerRow but with a remove button.
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/context';
import { Stock, Semantic } from '@/constants';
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
  onRemove: (ticker: string) => void;
}

export const WatchlistTickerRow = React.memo(({ ticker, onPress, onRemove }: Props) => {
  const { colors } = useTheme();
  const [data, setData] = useState<MarketSymbolDto | undefined>(
    () => marketDataService.getSymbolSnapshot(ticker),
  );
  const flashUpAnim = useRef(new Animated.Value(0)).current;
  const flashDownAnim = useRef(new Animated.Value(0)).current;
  const prevPriceRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const snapshot = marketDataService.getSymbolSnapshot(ticker);
    setData(snapshot);
    prevPriceRef.current = snapshot?.lastPrice;

    return marketDataService.onTickerData(ticker, (newData) => {
      const prev = prevPriceRef.current;
      const next = newData.lastPrice;
      if (prev !== undefined && next !== prev) {
        const targetAnim = next > prev ? flashUpAnim : flashDownAnim;
        Animated.sequence([
          Animated.timing(targetAnim, { toValue: 0.25, duration: 60, useNativeDriver: true }),
          Animated.timing(targetAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]).start();
      }
      prevPriceRef.current = next;
      setData(newData);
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
        <TouchableOpacity
          className="w-[30px] items-center justify-center ml-2"
          onPress={(e) => { e.stopPropagation(); onRemove(ticker); }}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path d="M6 18L18 6M6 6l12 12" stroke={Semantic.danger} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
});

WatchlistTickerRow.displayName = 'WatchlistTickerRow';
