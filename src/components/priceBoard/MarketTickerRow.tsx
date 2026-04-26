/**
 * MarketTickerRow — single row in the market price board.
 * Per-cell flash: price+change cells flash on lastPrice change,
 * vol cell flashes independently on totalVol change.
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { useTheme } from '@/context';
import marketDataService from '@/services/marketData';
import type { MarketSymbolDto } from '@/types/marketData';
import {
  calcPriceColor,
  formatPrice,
  formatPriceChange,
  formatVolume,
  triggerPriceFlash,
  triggerVolFlash,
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

  // Per-cell flash anims
  // priceFlashAnim: +1 = up (green), -1 = down (red), fades to 0
  const priceFlashAnim = useRef(new Animated.Value(0)).current;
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
        triggerPriceFlash(priceFlashAnim, nextPrice > prevPrice);
      }
      if (prevVol !== undefined && nextVol !== undefined && nextVol !== prevVol) {
        triggerVolFlash(volFlashAnim);
      }

      prevPriceRef.current = nextPrice;
      prevVolRef.current = nextVol;
      setData(next);
    });
  }, [ticker, priceFlashAnim, volFlashAnim]);

  // Interpolate cell background colors (JS thread — reliable on Android, no overflow clipping needed)
  const priceCellBg = useMemo(
    () => priceFlashAnim.interpolate({
      inputRange: [-1, 0, 1],
      outputRange: ['rgba(239,68,68,0.35)', 'rgba(0,0,0,0)', 'rgba(34,197,94,0.35)'],
      extrapolate: 'clamp',
    }),
    [priceFlashAnim],
  );

  const volCellBg = useMemo(
    () => volFlashAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['rgba(0,0,0,0)', 'rgba(245,158,11,0.35)'],
      extrapolate: 'clamp',
    }),
    [volFlashAnim],
  );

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
        <Animated.View style={[styles.priceCell, { backgroundColor: priceCellBg }]}>
          <Text style={[styles.priceText, { color: priceColor }]}>{priceText}</Text>
        </Animated.View>

        {/* +/- */}
        <Animated.View style={[styles.changeCell, { backgroundColor: priceCellBg }]}>
          <Text style={[styles.changeText, { color: priceColor }]}>{changeText}</Text>
        </Animated.View>

        {/* Tổng KL */}
        <Animated.View style={[styles.volCell, { backgroundColor: volCellBg }]}>
          <Text style={[styles.volText, { color: colors.textSecondary }]}>{volText}</Text>
        </Animated.View>
      </View>
    </TouchableOpacity>
  );
});

MarketTickerRow.displayName = 'MarketTickerRow';

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  tickerCell: { flex: 1, justifyContent: 'center', paddingVertical: 14, paddingLeft: 16 },
  tickerText: { fontSize: 14, fontWeight: '700' },
  priceCell: { flex: 1, alignItems: 'flex-end', justifyContent: 'center', paddingVertical: 14 },
  changeCell: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 14 },
  volCell: { flex: 1.2, alignItems: 'flex-end', justifyContent: 'center', paddingVertical: 14, paddingRight: 16 },
  priceText: { fontSize: 14, fontWeight: '600' },
  changeText: { fontSize: 13, fontWeight: '600' },
  volText: { fontSize: 13, fontWeight: '600' },
});
