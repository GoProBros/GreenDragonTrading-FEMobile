/**
 * WelcomeCard — initial card with suggestion buttons shown when chat history is empty.
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/context';
import { Semantic } from '@/constants';

interface Props {
  onSelect: (q: string) => void;
}

export const WelcomeCard: React.FC<Props> = ({ onSelect }) => {
  const { colors } = useTheme();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 32, alignItems: 'center' }}>
      <LinearGradient
        colors={['rgba(239,68,68,0.13)', 'rgba(220,38,38,0.07)']}
        style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}
      >
        <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill={Semantic.danger} opacity="0.4" />
          <Path d="M8 10h8M8 14h5" stroke={Semantic.dangerLight} strokeWidth="1.5" strokeLinecap="round" />
        </Svg>
      </LinearGradient>
      <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700', marginBottom: 6 }}>{'Xin chào! Tôi là KF AI'}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 28 }}>
        {'Hỏi tôi bất cứ điều gì về thị trường chứng khoán Việt Nam'}
      </Text>
      <View style={{ width: '100%', gap: 10 }}>
        {(['Phân tích cổ phiếu VCB hôm nay', 'VN-INDEX đang ở vùng hỗ trợ nào?', 'Cổ phiếu nào đáng mua tuần này?'] as string[]).map((q, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => onSelect(q)}
            style={{
              backgroundColor: colors.bgElevated, borderRadius: 12,
              paddingHorizontal: 16, paddingVertical: 12,
              borderWidth: 1, borderColor: 'rgba(239,68,68,0.25)',
              flexDirection: 'row', alignItems: 'center',
            }}
          >
            <Text style={{ color: Semantic.dangerMid, fontSize: 13, marginRight: 8 }}>✶</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 14, flex: 1 }}>{q}</Text>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
              <Path d="M9 18l6-6-6-6" stroke={colors.iconMuted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};
