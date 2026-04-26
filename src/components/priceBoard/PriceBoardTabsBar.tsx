/**
 * PriceBoardTabsBar — Top horizontal tab strip (Watchlist / Market / Overview / Chart / News).
 */

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary, Gradients } from '@/constants';
import type { AppColors } from '@/constants';

interface PriceBoardTabsBarProps {
  tabs: readonly string[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  colors: AppColors;
}

export const PriceBoardTabsBar: React.FC<PriceBoardTabsBarProps> = ({
  tabs,
  activeIndex,
  onChangeIndex,
  colors,
}) => (
  <View className="pt-4 border-b" style={{ borderBottomColor: colors.borderFaint }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {tabs.map((tab, index) => {
        const isActive = activeIndex === index;
        return (
          <TouchableOpacity
            key={tab}
            className="px-5 pb-3 relative"
            onPress={() => onChangeIndex(index)}
          >
            <Text
              className="text-[15px] font-medium"
              style={{
                color: isActive ? colors.textPrimary : colors.textMuted,
                fontWeight: isActive ? '600' : '500',
              }}
            >
              {tab}
            </Text>
            {isActive && (
              <LinearGradient
                colors={Gradients.primaryTeal}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                className="absolute -bottom-px left-0 right-0 h-[3px] rounded-t"
              />
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
);
