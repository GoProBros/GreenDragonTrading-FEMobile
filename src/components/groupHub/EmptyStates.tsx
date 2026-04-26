/**
 * Empty state placeholders for GroupHub direct/notifications tabs.
 */

import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Neutral } from '@/constants';
import { useTheme } from '@/context';
import { useLanguage } from '@/context';

export const EmptyDirect: React.FC = () => {
  const { colors } = useTheme();
  const { strings } = useLanguage();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingBottom: 80,
      }}
    >
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: colors.bgElevated,
          borderWidth: 1,
          borderColor: 'rgba(6,182,212,0.15)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
        }}
      >
        <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
          <Path
            d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"
            fill={Neutral.gray700}
          />
        </Svg>
      </View>
      <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '700', marginBottom: 8 }}>
        {strings.groupHub.emptyMessages}
      </Text>
      <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 20 }}>
        {strings.groupHub.emptyMessagesSubtitle}
      </Text>
    </View>
  );
};

export const EmptyNotifications: React.FC = () => {
  const { colors } = useTheme();
  const { strings } = useLanguage();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingBottom: 80,
      }}
    >
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: colors.bgElevated,
          borderWidth: 1,
          borderColor: 'rgba(6,182,212,0.2)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
        }}
      >
        <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
            fill={Neutral.gray700}
          />
        </Svg>
      </View>
      <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '700', marginBottom: 8 }}>
        {strings.groupHub.emptyNotifications}
      </Text>
      <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 20 }}>
        {strings.groupHub.emptyNotificationsSubtitle}
      </Text>
    </View>
  );
};
