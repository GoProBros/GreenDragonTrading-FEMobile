/**
 * CanslimModule - Module CANSLIM
 * Hiển thị Action Score và trạng thái 7 chữ cái CANSLIM
 */

import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Brand, Neutral, darkColors } from '@/constants';

export const CanslimModule: React.FC = () => {
  const canslimLetters = ['c', 'a', 'n', 's', 'l', 'i', 'm'];
  const activeIndex = 2; // 'n' is active

  return (
    <View className="rounded-lg overflow-hidden p-4" style={{ backgroundColor: darkColors.bgCardAlt }}>
      {/* Header Section */}
      <View className="mb-6">
        <View className="flex-row justify-between items-start">
          {/* Stock Info */}
          <View className="flex-1">
            <Text className="text-sm text-gray-400">UPCOM</Text>
            <Text className="text-2xl font-bold mt-1" style={{ color: Brand.advisor }}>
              ABR
            </Text>
            <Text className="text-xs text-gray-400 mt-1">
              CTCP Đầu tư Nhãn hiệu Việt
            </Text>
            <Text className="text-xs text-gray-500 mt-1">
              Hàng & Dịch vụ công nghiệp
            </Text>
            <Text className="text-base font-bold mt-2 text-yellow-600">
              Suy yếu
            </Text>
          </View>

          {/* Action Score */}
          <View className="items-center">
            <Text className="text-sm font-semibold text-white mb-2">
              Action Score
            </Text>
            <View 
              className="items-center justify-center rounded-full"
              style={{ 
                width: 64, 
                height: 64,
                backgroundColor: Brand.advisorBgTint
              }}
            >
              <Text className="text-3xl font-bold" style={{ color: Brand.advisor }}>
                73
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Bottom Section */}
      <View className="flex-row justify-between items-end mt-4">
        {/* Target Icon */}
        <View className="items-center justify-center">
          <View 
            className="rounded-full items-center justify-center"
            style={{ 
              width: 48, 
              height: 48,
              borderWidth: 1.5,
              borderColor: Brand.advisor
            }}
          >
            <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
              <Circle cx="12" cy="12" r="10" stroke={Brand.advisor} strokeWidth={2} />
              <Circle cx="12" cy="12" r="6" stroke={Brand.advisor} strokeWidth={2} />
              <Circle cx="12" cy="12" r="2" fill={Brand.advisor} />
            </Svg>
          </View>
        </View>

        {/* CANSLIM Letters */}
        <View className="flex-1 items-end justify-center">
          <View className="flex-row flex-wrap justify-end gap-1.5">
            {canslimLetters.map((letter, index) => (
              <View
                key={index}
                className="items-center justify-center rounded-full"
                style={{
                  width: 36,
                  height: 36,
                  backgroundColor: index === activeIndex ? Brand.advisor : Neutral.gray700
                }}
              >
                <Text 
                  className="text-lg font-bold uppercase"
                  style={{ 
                    color: index === activeIndex ? Neutral.white : Neutral.gray500
                  }}
                >
                  {letter}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};
