/**
 * DirectSessionRow — Single direct chat session row with avatar, name, last message, time.
 */

import React, { useState } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stock } from '@/constants';
import { useTheme } from '@/context';
import { useLanguage } from '@/context';
import type { DirectSessionListItem } from '@/types/chat';
import { formatRelative, getAvatarGradient } from './utils';
import { EXPO_PUBLIC_API_URL } from '@env';

const API_ORIGIN = EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro';

function buildAvatarUri(userId: string): string {
  return `${API_ORIGIN}/api/v1/files/download?category=3&entityId=${userId}&t=1`;
}

interface DirectSessionRowProps {
  item: DirectSessionListItem;
  onPress: (item: DirectSessionListItem) => void;
}

export const DirectSessionRow = React.memo<DirectSessionRowProps>(({ item, onPress }) => {
  const name = item.otherParticipant.username;
  const gradient = getAvatarGradient(name);
  const initial = name.trim().charAt(0).toUpperCase();
  const timeStr = formatRelative(item.lastMessageAt ?? item.updatedAt);
  const { colors } = useTheme();
  const { strings } = useLanguage();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const avatarUri = buildAvatarUri(item.otherParticipant.userId);

  return (
    <TouchableOpacity
      onPress={() => onPress(item)}
      activeOpacity={0.7}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderFaint,
      }}
    >
      <View style={{ marginRight: 14 }}>
        <View style={{ width: 50, height: 50, borderRadius: 25, overflow: 'hidden' }}>
          {!avatarFailed ? (
            <Image
              source={{ uri: avatarUri }}
              style={{ width: 50, height: 50, borderRadius: 25 }}
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <LinearGradient
              colors={gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: 'white', fontSize: 20, fontWeight: '700' }}>{initial}</Text>
            </LinearGradient>
          )}
        </View>
        {item.hasUnread && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: Stock.floor,
              borderWidth: 2,
              borderColor: colors.bgScreen,
            }}
          />
        )}
      </View>

      <View style={{ flex: 1, marginRight: 8 }}>
        <Text
          style={{
            color: item.hasUnread ? colors.textPrimary : colors.textSecondary,
            fontSize: 15,
            fontWeight: item.hasUnread ? '700' : '600',
            marginBottom: 4,
          }}
          numberOfLines={1}
        >
          {name}
        </Text>
        <Text
          style={{
            color: item.hasUnread ? colors.textSecondary : colors.textMuted,
            fontSize: 13,
            fontWeight: item.hasUnread ? '500' : '400',
          }}
          numberOfLines={1}
        >
          {item.lastMessageContent ?? strings.groupHub.newChatButton}
        </Text>
      </View>

      <Text
        style={{
          color: item.hasUnread ? Stock.floor : colors.textDisabled,
          fontSize: 12,
          fontWeight: item.hasUnread ? '700' : '400',
        }}
      >
        {timeStr}
      </Text>
    </TouchableOpacity>
  );
});

DirectSessionRow.displayName = 'DirectSessionRow';
