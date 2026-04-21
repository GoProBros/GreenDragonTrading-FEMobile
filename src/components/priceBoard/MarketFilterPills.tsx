/**
 * MarketFilterPills — Pill-style sub-filter bar for the Market tab (HOSE / VN30 / HNX / HNX30 / UPCOM).
 */

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Neutral, Gradients } from '@/constants';
import type { AppColors } from '@/constants';
import type { MarketFilter } from '@/hooks/priceBoard';

interface MarketFilterPillsProps {
  filter: MarketFilter;
  onChangeFilter: (filter: MarketFilter) => void;
  colors: AppColors;
}

const FILTERS: ReadonlyArray<{ key: MarketFilter; label: string }> = [
  { key: 'HOSE', label: 'HOSE' },
  { key: 'VN30', label: 'VN30' },
  { key: 'HNX', label: 'HNX' },
  { key: 'HNX30', label: 'HNX30' },
  { key: 'UPCOM', label: 'UPCOM' },
];

export const MarketFilterPills: React.FC<MarketFilterPillsProps> = ({ filter, onChangeFilter, colors }) => (
  <View style={{ height: 52 }}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, alignItems: 'center', gap: 8, height: 52 }}
    >
      {FILTERS.map(({ key, label }) => {
        const isActive = filter === key;
        return (
          <TouchableOpacity
            key={key}
            onPress={() => onChangeFilter(key)}
            style={{ borderRadius: 20, overflow: 'hidden', alignSelf: 'center' }}
          >
            {isActive ? (
              <LinearGradient
                colors={Gradients.primaryTeal}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ paddingHorizontal: 16, paddingVertical: 7 }}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: Neutral.white }}>
                  {label}
                </Text>
              </LinearGradient>
            ) : (
              <View style={{ paddingHorizontal: 16, paddingVertical: 7, backgroundColor: colors.bgSubtle }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textMuted }}>
                  {label}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
);
