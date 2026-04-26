/**
 * MessageBubble — chat bubble for AI assistant.
 * User messages render with red gradient; AI messages support HTML.
 */

import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/context';
import { Semantic, Gradients } from '@/constants';
import type { LocalMessage } from '@/types/chat';
import { RenderHtml } from './RenderHtml';

interface Props {
  msg: LocalMessage;
}

/** Detect if a string contains HTML tags (opening or closing, e.g. <br>, </br>, <p>) */
const containsHtml = (s: string): boolean => /<\/?[a-z][\s\S]*>/i.test(s);

export const MessageBubble = React.memo(function MessageBubble({ msg }: Props) {
  const isUser = msg.role === 'user';
  const time = new Date(msg.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const { colors } = useTheme();

  if (isUser) {
    return (
      <View style={{ paddingHorizontal: 16, paddingVertical: 5, alignItems: 'flex-end' }}>
        <LinearGradient
          colors={Gradients.dangerDeep}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ borderRadius: 18, borderBottomRightRadius: 4, maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10 }}
        >
          <Text style={{ color: 'white', fontSize: 14.5, lineHeight: 21 }}>{msg.content}</Text>
        </LinearGradient>
        <Text style={{ color: colors.textDisabled, fontSize: 11, marginTop: 4 }}>{time}</Text>
      </View>
    );
  }

  const isHtml = containsHtml(msg.content);

  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 5, flexDirection: 'row', alignItems: 'flex-end' }}>
      <View style={{
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: '#ef444433',
        alignItems: 'center', justifyContent: 'center', marginRight: 10, flexShrink: 0, marginBottom: 20,
      }}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill={Semantic.danger} opacity="0.3" />
          <Path d="M9 9h2v2H9V9zm4 0h2v2h-2V9zm-2 4h2v2h-2v-2z" fill={Semantic.dangerLight} />
        </Svg>
      </View>
      <View style={{ maxWidth: '84%' }}>
        <View style={{
          backgroundColor: colors.bgElevated, borderRadius: 18, borderTopLeftRadius: 4,
          paddingHorizontal: 14, paddingVertical: 12,
          borderWidth: 1, borderColor: colors.borderFaint,
        }}>
          {isHtml ? (
            <RenderHtml html={msg.content} textColor={colors.textSecondary} />
          ) : (
            <Text style={{ color: colors.textSecondary, fontSize: 14.5, lineHeight: 22 }}>{msg.content}</Text>
          )}
        </View>
        <Text style={{ color: colors.textDisabled, fontSize: 11, marginTop: 4, marginLeft: 2 }}>{time}</Text>
      </View>
    </View>
  );
});
