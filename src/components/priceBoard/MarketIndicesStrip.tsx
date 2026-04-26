/**
 * MarketIndicesStrip — Horizontal scrolling strip of live market index cards (VNINDEX, VN30, etc.).
 * Renders skeletons while the very first snapshot is loading.
 */

import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Neutral, Stock } from '@/constants';
import type { AppColors } from '@/constants';
import type { MarketIndexInfo } from '@/services/marketData';
import type { LiveIndexData } from '@/types/marketData';
import { formatIndexVal } from '@/utils/priceBoard';

interface MarketIndicesStripProps {
  indexList: MarketIndexInfo[];
  indexData: Map<string, LiveIndexData>;
  isLoading: boolean;
  colors: AppColors;
}

const STRIP_HEIGHT = 106;
const CARD_HEIGHT = 80;
const CARD_WIDTH = 138;

export const MarketIndicesStrip: React.FC<MarketIndicesStripProps> = ({
  indexList,
  indexData,
  isLoading,
  colors,
}) => {
  const showSkeleton = isLoading && indexData.size === 0;

  return (
    <View style={{ height: STRIP_HEIGHT }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 13 }}
      >
        {showSkeleton
          ? [0, 1, 2].map((i) => (
              <View
                key={i}
                style={{
                  width: CARD_WIDTH,
                  height: CARD_HEIGHT,
                  borderRadius: 10,
                  marginRight: 8,
                  backgroundColor: colors.skeletonBase,
                }}
              />
            ))
          : indexList.map(({ code, name }) => {
              const item = indexData.get(code);
              if (!item) return null;
              const isUp = item.change > 0;
              const isDown = item.change < 0;
              const priceColor = isUp ? Stock.increase : isDown ? Stock.decrease : colors.textPrimary;
              const changeColor = isUp ? Stock.increase : isDown ? Stock.decrease : Neutral.gray400;
              const priceText = item.indexValue.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              });
              const changeText = item.change.toFixed(2);
              const ratioText = `${item.ratioChange.toFixed(2)}%`;
              const valText = formatIndexVal(item.totalMatchVal);
              const displayName = name.replace(/^chỉ số\s*/i, '').trim();

              return (
                <View
                  key={code}
                  style={{
                    backgroundColor: colors.bgSubtle,
                    borderRadius: 10,
                    marginRight: 8,
                    minWidth: CARD_WIDTH,
                    height: CARD_HEIGHT,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
                    <Text
                      style={{ fontSize: 12, color: colors.textPrimary, fontWeight: '700', marginRight: 5 }}
                      numberOfLines={1}
                    >
                      {displayName}
                    </Text>
                    <Text
                      style={{ fontSize: 10, color: colors.textSecondary, flexShrink: 1 }}
                      numberOfLines={1}
                    >
                      {valText}
                    </Text>
                  </View>
                  <Text
                    style={{ fontSize: 14, fontWeight: '700', color: priceColor, letterSpacing: -0.2, marginBottom: 4 }}
                  >
                    {priceText}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: changeColor }}>
                    {changeText}
                    {'  '}
                    {ratioText}
                  </Text>
                </View>
              );
            })}
      </ScrollView>
    </View>
  );
};
