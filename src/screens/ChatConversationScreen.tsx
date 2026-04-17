/**
 * ChatConversationScreen — Xem và gửi tin nhắn trong một session
 * Hỗ trợ: Direct (sessionType=2, read+write) và System (sessionType=0, read-only)
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderInsets } from '@/hooks/useHeaderInsets';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RootStackParamList } from '@/types';
import { useAuth } from '@/context/AuthContext';
import * as chatService from '@/services/chatService';
import notificationHubService from '@/services/notificationHubService';
import type { ChatMessageSimpleDto } from '@/types/chat';
import { Primary, Neutral, Accent, Semantic } from '@/constants';
import { useTheme } from '@/context/ThemeContext';

type RouteProps = RouteProp<RootStackParamList, 'ChatConversation'>;
type NavProp = StackNavigationProp<RootStackParamList, 'ChatConversation'>;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#7c3aed', '#db2777', '#dc2626', '#d97706', '#059669', '#0891b2', '#2563eb'];

function getAvatarColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

// ─── Message Item (memoized) ──────────────────────────────────────────────────

interface MsgItemProps {
  msg: ChatMessageSimpleDto;
  isMe: boolean;
  otherName: string;
  otherAvatarColor: string;
}

const MessageItem = React.memo(({ msg, isMe, otherName, otherAvatarColor }: MsgItemProps) => {
  const isSystem = msg.senderId === null;
  const time = formatTime(msg.createdAt);
  const { colors } = useTheme();

  if (isMe) {
    return (
      <View style={{ paddingHorizontal: 14, paddingVertical: 4, alignItems: 'flex-end' }}>
        <LinearGradient
          colors={[Accent[700], '#ec4899']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 18,
            borderBottomRightRadius: 4,
            maxWidth: '78%',
            paddingHorizontal: 14,
            paddingVertical: 10,
          }}
        >
          <Text style={{ color: '#fff', fontSize: 14.5, lineHeight: 21 }}>{msg.content}</Text>
        </LinearGradient>
        <Text style={{ color: colors.textDisabled, fontSize: 11, marginTop: 3 }}>{time}</Text>
      </View>
    );
  }

  if (isSystem) {
    return (
      <View style={{ paddingHorizontal: 14, paddingVertical: 4, flexDirection: 'row', alignItems: 'flex-end' }}>
        {/* System avatar icon */}
        <View style={{
          width: 32, height: 32, borderRadius: 16,
          backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: '#a855f740',
          alignItems: 'center', justifyContent: 'center',
          marginRight: 10, flexShrink: 0, marginBottom: 20,
        }}>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Path
              d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
              fill={Accent[500]}
            />
          </Svg>
        </View>
        <View style={{ maxWidth: '78%' }}>
          <View style={{
            backgroundColor: colors.bgElevated, borderRadius: 18, borderTopLeftRadius: 4,
            paddingHorizontal: 14, paddingVertical: 10,
            borderWidth: 1, borderColor: 'rgba(168,85,247,0.2)',
          }}>
            <Text style={{ color: colors.textSecondary, fontSize: 14.5, lineHeight: 21 }}>{msg.content}</Text>
          </View>
          <Text style={{ color: colors.textDisabled, fontSize: 11, marginTop: 3, marginLeft: 2 }}>{time}</Text>
        </View>
      </View>
    );
  }

  // Other participant in direct chat
  const initial = otherName.trim().charAt(0).toUpperCase();
  return (
    <View style={{ paddingHorizontal: 14, paddingVertical: 4, flexDirection: 'row', alignItems: 'flex-end' }}>
      <View style={{
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: otherAvatarColor,
        alignItems: 'center', justifyContent: 'center',
        marginRight: 10, flexShrink: 0, marginBottom: 20,
      }}>
        <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{initial}</Text>
      </View>
      <View style={{ maxWidth: '78%' }}>
        <View style={{
          backgroundColor: colors.bgElevated, borderRadius: 18, borderTopLeftRadius: 4,
          paddingHorizontal: 14, paddingVertical: 10,
          borderWidth: 1, borderColor: colors.borderFaint,
        }}>
          <Text style={{ color: colors.textSecondary, fontSize: 14.5, lineHeight: 21 }}>{msg.content}</Text>
        </View>
        <Text style={{ color: colors.textDisabled, fontSize: 11, marginTop: 3, marginLeft: 2 }}>{time}</Text>
      </View>
    </View>
  );
});

// ─── Main Screen ──────────────────────────────────────────────────────────────

export const ChatConversationScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const insets = useSafeAreaInsets();
  const headerTop = useHeaderInsets();
  const { user } = useAuth();

  const { sessionId, sessionType, title, otherParticipant } = route.params;
  const isDirect = sessionType === 2;

  const otherName = otherParticipant?.username ?? title;
  const avatarColor = getAvatarColor(otherName);
  const avatarInitial = otherName.trim().charAt(0).toUpperCase();

  const [messages, setMessages] = useState<ChatMessageSimpleDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  const loadMessages = useCallback(async () => {
    try {
      setError(null);
      const detail = await chatService.getSessionDetailFull(sessionId);
      if (detail) {
        // Reverse for inverted FlatList (newest first at index 0 = bottom of screen)
        setMessages([...detail.messages].reverse());
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải tin nhắn');
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useFocusEffect(
    useCallback(() => {
      loadMessages();
      chatService.markSessionAsRead(sessionId).catch(() => undefined);
    }, [loadMessages, sessionId]),
  );

  // Real-time: prepend incoming direct messages for this session.
  // Only fires for messages sent by the OTHER participant (our own sends use optimistic update).
  useEffect(() => {
    if (!isDirect) return;
    const unsub = notificationHubService.onDirectMessage((payload) => {
      if (payload.sessionId !== sessionId) return;
      const newMsg: ChatMessageSimpleDto = {
        id: payload.messageId,
        role: 'assistant',
        senderId: payload.senderId,
        senderName: payload.senderName,
        content: payload.content,
        createdAt: payload.createdAt,
        isUnreadForCurrentUser: true,
      };
      setMessages(prev => [newMsg, ...prev]);
      chatService.markSessionAsRead(sessionId).catch(() => undefined);
    });
    return unsub;
  }, [sessionId, isDirect]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isSending) return;
    setInput('');
    setIsSending(true);

    // Optimistic insert at front of inverted list = bottom of screen
    const optimistic: ChatMessageSimpleDto = {
      id: Date.now(),
      role: 'user',
      senderId: user?.id ?? 'me',
      senderName: user?.fullName ?? 'Tôi',
      content: text,
      createdAt: new Date().toISOString(),
      isUnreadForCurrentUser: false,
    };
    setMessages(prev => [optimistic, ...prev]);

    try {
      const sent = await chatService.sendDirectMessage(sessionId, text);
      if (sent) {
        const real: ChatMessageSimpleDto = {
          id: sent.id,
          role: 'user',
          senderId: sent.senderId,
          senderName: sent.senderName,
          content: sent.content,
          createdAt: sent.createdAt,
          isUnreadForCurrentUser: false,
        };
        setMessages(prev => [real, ...prev.slice(1)]);
      }
    } catch {
      // Rollback optimistic on failure
      setMessages(prev => prev.slice(1));
      setInput(text);
    } finally {
      setIsSending(false);
    }
  }, [input, isSending, sessionId, user]);

  const renderMessage = useCallback(({ item }: { item: ChatMessageSimpleDto }) => {
    const isMe = item.senderId !== null && item.senderId === user?.id;
    return (
      <MessageItem
        msg={item}
        isMe={isMe}
        otherName={otherName}
        otherAvatarColor={avatarColor}
      />
    );
  }, [user?.id, otherName, avatarColor]);

  const sessionSubtitle =
    sessionType === 0 ? 'Thông báo hệ thống' :
    sessionType === 2 ? 'Tin nhắn trực tiếp' : 'Chat';

  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgScreen }}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.statusBarBg} />

      {/* Header */}
      <LinearGradient
        colors={colors.gradientHeader}
        style={{
          paddingTop: headerTop,
          paddingBottom: 12,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          borderBottomWidth: 1,
          borderBottomColor: colors.borderFaint,
        }}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{ padding: 6, marginRight: 6 }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path
              d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"
              fill={colors.iconMuted}
            />
          </Svg>
        </TouchableOpacity>

        {/* Avatar */}
        {sessionType === 0 ? (
          <View style={{
            width: 40, height: 40, borderRadius: 20,
            backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: '#a855f740',
            alignItems: 'center', justifyContent: 'center', marginRight: 12,
          }}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
                fill={Accent[500]}
              />
            </Svg>
          </View>
        ) : (
          <View style={{
            width: 40, height: 40, borderRadius: 20,
            backgroundColor: avatarColor,
            alignItems: 'center', justifyContent: 'center', marginRight: 12,
          }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>{avatarInitial}</Text>
          </View>
        )}

        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: 1 }} numberOfLines={1}>
            {title}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{sessionSubtitle}</Text>
        </View>
      </LinearGradient>

      {/* Content + Input */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        keyboardVerticalOffset={insets.top + 64}
      >
        {isLoading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={Primary[500]} />
          </View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
            <Text style={{ color: Semantic.danger, fontSize: 14, textAlign: 'center', marginBottom: 14 }}>{error}</Text>
            <TouchableOpacity
              onPress={loadMessages}
              style={{
                backgroundColor: colors.bgElevated, borderRadius: 10,
                paddingHorizontal: 20, paddingVertical: 10,
                borderWidth: 1, borderColor: 'rgba(124,58,237,0.3)',
              }}
            >
              <Text style={{ color: '#a78bfa', fontWeight: '600' }}>Thử lại</Text>
            </TouchableOpacity>
          </View>
        ) : messages.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
            <View style={{
              width: 68, height: 68, borderRadius: 34,
              backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center', marginBottom: 14,
            }}>
              <Svg width={30} height={30} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"
                  fill={Neutral.gray600}
                />
              </Svg>
            </View>
            <Text style={{ color: colors.textSecondary, fontSize: 16, fontWeight: '600', marginBottom: 6 }}>
              Chưa có tin nhắn
            </Text>
            {isDirect && (
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                Hãy bắt đầu cuộc trò chuyện!
              </Text>
            )}
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={item => String(item.id)}
            inverted
            contentContainerStyle={{ paddingVertical: 12 }}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews
            initialNumToRender={20}
            maxToRenderPerBatch={15}
            windowSize={7}
          />
        )}

        {/* Input bar — Direct only */}
        {isDirect && (
          <View style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            paddingHorizontal: 12,
            paddingTop: 10,
            paddingBottom: insets.bottom + 12,
            backgroundColor: colors.bgCard,
            borderTopWidth: 1,
            borderTopColor: colors.borderFaint,
          }}>
            <View style={{
              flex: 1,
              backgroundColor: colors.bgElevated,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: input.trim()
                ? 'rgba(124,58,237,0.3)'
                : colors.borderFaint,
              paddingHorizontal: 16,
              paddingVertical: 10,
              minHeight: 44,
              justifyContent: 'center',
              marginRight: 10,
            }}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Nhắn tin..."
                placeholderTextColor={colors.textPlaceholder}
                style={{ color: colors.textPrimary, fontSize: 15, maxHeight: 120, paddingVertical: 0 }}
                multiline
                returnKeyType="default"
              />
            </View>
            <TouchableOpacity
              onPress={handleSend}
              disabled={!input.trim() || isSending}
              style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden' }}
            >
              <LinearGradient
                colors={input.trim()
                  ? [Accent[700], '#ec4899']
                  : [colors.bgElevated, colors.bgElevated]}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
              >
                {isSending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"
                      fill={input.trim() ? '#fff' : colors.iconMuted}
                    />
                  </Svg>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
};
