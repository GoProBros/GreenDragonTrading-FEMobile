/**
 * WatchlistTickerRow — single row in the user watchlist.
 * Per-cell flash: price+change cells flash on lastPrice change,
 * vol cell flashes independently on totalVol change.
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
  triggerFlash,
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

  // Per-cell flash anims
  const priceFlashUpAnim = useRef(new Animated.Value(0)).current;
  const priceFlashDownAnim = useRef(new Animated.Value(0)).current;
  const volFlashAnim = useRef(new Animated.Value(0)).current;

  const prevPriceRef = useRef<number | undefined>(undefined);
  const prevVolRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const snapshot = marketDataService.getSymbolSnapshot(ticker);
    setData(snapshot);
    prevPriceRef.current = snapshot?.lastPrice;
    prevVolRef.current = snapshot?.totalVol;

    return marketDataService.onTickerData(ticker, (next) => {
      const prevPrice = prevPriceRef.current;
      const prevVol = prevVolRef.current;
      const nextPrice = next.lastPrice;
      const nextVol = next.totalVol;

      if (prevPrice !== undefined && nextPrice !== undefined && nextPrice !== prevPrice) {
        triggerFlash(nextPrice > prevPrice ? priceFlashUpAnim : priceFlashDownAnim);
      }
      if (prevVol !== undefined && nextVol !== undefined && nextVol !== prevVol) {
        triggerFlash(volFlashAnim);
      }

      prevPriceRef.current = nextPrice;
      prevVolRef.current = nextVol;
      setData(next);
    });
  }, [ticker, priceFlashUpAnim, priceFlashDownAnim, volFlashAnim]);

  const priceColor = calcPriceColor(data);
  const priceText = formatPrice(data?.lastPrice);
  const changeText = data ? formatPriceChange(data.change) : '--';
  const volText = formatVolume(data?.totalVol ?? 0);

  return (
    <TouchableOpacity
      style={{ borderBottomWidth: 1, borderBottomColor: colors.borderFaint }}
      onPress={() => onPress(ticker)}
      activeOpacity={0.7}
    >
      <View style={styles.row}>
        {/* Ticker — no flash */}
        <View style={styles.tickerCell}>
          <Text style={[styles.tickerText, { color: priceColor }]}>{ticker}</Text>
        </View>

        {/* Giá khớp */}
        <View style={styles.priceCell}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { backgroundColor: Stock.increase, opacity: priceFlashUpAnim }]} />
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { backgroundColor: Stock.decrease, opacity: priceFlashDownAnim }]} />
          <Text style={[styles.priceText, { color: priceColor }]}>{priceText}</Text>
        </View>

        {/* +/- */}
        <View style={styles.changeCell}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { backgroundColor: Stock.increase, opacity: priceFlashUpAnim }]} />
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { backgroundColor: Stock.decrease, opacity: priceFlashDownAnim }]} />
          <Text style={[styles.changeText, { color: priceColor }]}>{changeText}</Text>
        </View>

        {/* Tổng KL */}
        <View style={styles.volCell}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { backgroundColor: Stock.increase, opacity: volFlashAnim }]} />
          <Text style={[styles.volText, { color: colors.textSecondary }]}>{volText}</Text>
        </View>

        {/* Remove button */}
        <TouchableOpacity
          style={styles.removeBtn}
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

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  tickerCell: { flex: 1, justifyContent: 'center', paddingVertical: 14, paddingLeft: 16 },
  tickerText: { fontSize: 14, fontWeight: '700' },
  priceCell: { flex: 1, alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden', paddingVertical: 14 },
  changeCell: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', paddingVertical: 14 },
  volCell: { flex: 1.2, alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden', paddingVertical: 14 },
  priceText: { fontSize: 14, fontWeight: '600' },
  changeText: { fontSize: 13, fontWeight: '600' },
  volText: { fontSize: 13, fontWeight: '600' },
  removeBtn: { width: 30, alignItems: 'center', justifyContent: 'center', marginLeft: 8, paddingRight: 16 },
});
