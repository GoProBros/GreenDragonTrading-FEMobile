/**
 * NotificationCard — Facebook-style system notification row.
 */

import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Accent, Stock } from '@/constants';
import { useTheme } from '@/context';
import { renderInline } from '@/components/ai/RenderHtml';
import type { ChatMessageSimpleDto } from '@/types/chat';
import { formatRelative } from './utils';

/** Strip block tags but keep inline HTML for renderInline to process. */
function extractInlineContent(html: string): string[] {
  const src = html.replace(/<\/?\s*br\s*\/?>/gi, '\n');
  const stripped = src.replace(/<\/?(h[1-6]|p|div|ul|ol|li|blockquote)(\s[^>]*)?>/gi, ' ');
  return stripped
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

const BELL_PATH =
  'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z';

interface NotificationCardProps {
  item: ChatMessageSimpleDto;
  isRead: boolean;
  onPress: (msg: ChatMessageSimpleDto) => void;
}

export const NotificationCard = React.memo<NotificationCardProps>(({ item, isRead, onPress }) => {
  const timeStr = formatRelative(item.createdAt);
  const { colors } = useTheme();

  const lines = extractInlineContent(item.content);
  const headlineHtml = lines[0] ?? '';
  const bodyHtml = lines.slice(1).join(' ').trim();

  return (
    <TouchableOpacity
      onPress={() => onPress(item)}
      activeOpacity={0.7}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderFaint,
        backgroundColor: isRead ? 'transparent' : 'rgba(6,182,212,0.05)',
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: isRead ? 'rgba(6,182,212,0.15)' : 'rgba(6,182,212,0.5)',
          overflow: 'hidden',
          marginRight: 14,
          flexShrink: 0,
        }}
      >
        {isRead ? (
          <View
            style={{
              flex: 1,
              backgroundColor: colors.bgElevated,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path d={BELL_PATH} fill="#0e7490" />
            </Svg>
          </View>
        ) : (
          <LinearGradient
            colors={['#0c4a6e', '#0e7490']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path d={BELL_PATH} fill={Accent[300] ?? '#67e8f9'} />
            </Svg>
          </LinearGradient>
        )}
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: isRead ? colors.textDisabled : Stock.floor,
            fontSize: 11,
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: 0.5,
            marginBottom: 4,
          }}
        >
          {'Thông báo hệ thống'}
        </Text>

        <Text
          style={{
            color: isRead ? colors.textMuted : colors.textPrimary,
            fontSize: 14,
            fontWeight: isRead ? '500' : '700',
            lineHeight: 20,
            marginBottom: bodyHtml.length > 0 ? 4 : 0,
          }}
          numberOfLines={2}
        >
          {renderInline(headlineHtml, isRead ? colors.textMuted : colors.textPrimary, 14)}
        </Text>

        {bodyHtml.length > 0 && (
          <Text
            style={{ color: colors.textMuted, fontSize: 13, lineHeight: 19 }}
            numberOfLines={2}
          >
            {renderInline(bodyHtml, colors.textMuted, 13)}
          </Text>
        )}

        <Text
          style={{
            color: isRead ? colors.textDisabled : Stock.floor,
            fontSize: 12,
            marginTop: 6,
            fontWeight: isRead ? '400' : '600',
          }}
        >
          {timeStr}
        </Text>
      </View>

      {!isRead && (
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: Stock.floor,
            marginLeft: 10,
            marginTop: 4,
            flexShrink: 0,
          }}
        />
      )}
    </TouchableOpacity>
  );
});

NotificationCard.displayName = 'NotificationCard';
