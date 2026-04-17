/**
 * GroupHubScreen — Trung tâm chat: Tin nhắn trực tiếp & Thông báo hệ thống
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StatusBar,
  FlatList,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TextInput,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderInsets } from '@/hooks/useHeaderInsets';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RootStackParamList } from '@/types';
import * as chatService from '@/services/chatService';
import type { DirectSessionListItem, ChatMessageSimpleDto } from '@/types/chat';
import { Primary, Neutral, Accent, Semantic, Stock } from '@/constants';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage, useNotifications } from '@/context';
import { sendLocalNotification } from '@/services/pushNotificationService';
import notificationHubService from '@/services/notificationHubService';

type NavProp = StackNavigationProp<RootStackParamList>;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const AVATAR_GRADIENT_PAIRS: [string, string][] = [
  [Stock.floor, '#14b8a6'],
  ['#db2777', '#ec4899'],
  ['#dc2626', '#f87171'],
  ['#d97706', '#fbbf24'],
  ['#059669', '#34d399'],
  ['#0891b2', '#22d3ee'],
  ['#2563eb', '#60a5fa'],
];

function getAvatarGradient(name: string): [string, string] {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_GRADIENT_PAIRS[Math.abs(h) % AVATAR_GRADIENT_PAIRS.length];
}

function formatRelative(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'Vừa';
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} ngày trước`;
  return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// ─── Direct Session Row ───────────────────────────────────────────────────────

interface DirectRowProps {
  item: DirectSessionListItem;
  onPress: (item: DirectSessionListItem) => void;
}

const DirectSessionRow = React.memo(({ item, onPress }: DirectRowProps) => {
  const name = item.otherParticipant.username;
  const gradient = getAvatarGradient(name);
  const initial = name.trim().charAt(0).toUpperCase();
  const timeStr = formatRelative(item.lastMessageAt ?? item.updatedAt);
  const { colors } = useTheme();
  const { strings } = useLanguage();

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
      {/* Avatar with unread dot */}
      <View style={{ marginRight: 14 }}>
        <View style={{ width: 50, height: 50, borderRadius: 25, overflow: 'hidden' }}>
          <LinearGradient
            colors={gradient}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: '#fff', fontSize: 20, fontWeight: '700' }}>{initial}</Text>
          </LinearGradient>
        </View>
        {item.hasUnread && (
          <View style={{
            position: 'absolute', top: 0, right: 0,
            width: 14, height: 14, borderRadius: 7,
            backgroundColor: Stock.floor,
            borderWidth: 2, borderColor: colors.bgScreen,
          }} />
        )}
      </View>

      {/* Info */}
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

      {/* Time */}
      <Text style={{
        color: item.hasUnread ? Stock.floor : colors.textDisabled,
        fontSize: 12,
        fontWeight: item.hasUnread ? '700' : '400',
      }}>
        {timeStr}
      </Text>
    </TouchableOpacity>
  );
});

// ─── Notification Card (Facebook-style) ──────────────────────────────────────

interface NotifCardProps {
  item: ChatMessageSimpleDto;
  isRead: boolean;
  onPress: (msg: ChatMessageSimpleDto) => void;
}

const NotificationCard = React.memo(({ item, isRead, onPress }: NotifCardProps) => {
  const timeStr = formatRelative(item.createdAt);
  const { colors } = useTheme();
  const { strings } = useLanguage();
  // First line as bold "title" (up to ~60 chars), rest as body
  const lines = item.content.split('\n').filter(l => l.trim().length > 0);
  const headline = lines[0] ?? '';
  const body = lines.slice(1).join('\n').trim();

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
      {/* Bell icon container */}
      <View style={{
        width: 48, height: 48, borderRadius: 24,
        borderWidth: 1,
        borderColor: isRead ? 'rgba(6,182,212,0.15)' : 'rgba(6,182,212,0.5)',
        overflow: 'hidden',
        marginRight: 14, flexShrink: 0,
      }}>
        {isRead ? (
          <View style={{ flex: 1, backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
                fill="#0e7490"
              />
            </Svg>
          </View>
        ) : (
          <LinearGradient
            colors={['#0c4a6e', '#0e7490']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
                fill={Accent[300] ?? '#67e8f9'}
              />
            </Svg>
          </LinearGradient>
        )}
      </View>

      {/* Text content */}
      <View style={{ flex: 1 }}>
        {/* Label */}
        <Text style={{
          color: isRead ? colors.textDisabled : Stock.floor,
          fontSize: 11,
          fontWeight: '600',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          marginBottom: 4,
        }}>
          {strings.groupHub.systemNotification}
        </Text>

        {/* Headline */}
        <Text
          style={{
            color: isRead ? colors.textMuted : colors.textPrimary,
            fontSize: 14,
            fontWeight: isRead ? '500' : '700',
            lineHeight: 20,
            marginBottom: body.length > 0 ? 4 : 0,
          }}
          numberOfLines={2}
        >
          {headline}
        </Text>

        {/* Body preview */}
        {body.length > 0 && (
          <Text
            style={{ color: colors.textMuted, fontSize: 13, lineHeight: 19 }}
            numberOfLines={2}
          >
            {body}
          </Text>
        )}

        {/* Timestamp */}
        <Text style={{
          color: isRead ? colors.textDisabled : Stock.floor,
          fontSize: 12,
          marginTop: 6,
          fontWeight: isRead ? '400' : '600',
        }}>
          {timeStr}
        </Text>
      </View>

      {/* Unread dot */}
      {!isRead && (
        <View style={{
          width: 10, height: 10, borderRadius: 5,
          backgroundColor: Stock.floor,
          marginLeft: 10, marginTop: 4, flexShrink: 0,
        }} />
      )}
    </TouchableOpacity>
  );
});

// ─── Notification Detail Modal ────────────────────────────────────────────────

interface NotifDetailProps {
  msg: ChatMessageSimpleDto | null;
  onClose: () => void;
}

const NotificationDetailModal: React.FC<NotifDetailProps> = ({ msg, onClose }) => {
  if (!msg) return null;
  const { colors } = useTheme();
  const { strings } = useLanguage();
  const timeStr = new Date(msg.createdAt).toLocaleString('vi-VN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' }}>
        <View style={{
          backgroundColor: colors.bgCard,
          borderTopLeftRadius: 24, borderTopRightRadius: 24,
          paddingTop: 16, paddingBottom: 40,
          borderTopWidth: 1, borderTopColor: colors.borderSubtle,
          maxHeight: '90%',
          flex: 1,
        }}>
          {/* Handle */}
          <View style={{
            width: 40, height: 4, borderRadius: 2,
            backgroundColor: colors.handleBar, alignSelf: 'center', marginBottom: 16,
          }} />

          {/* Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: 20, paddingBottom: 14,
            borderBottomWidth: 1, borderBottomColor: colors.borderFaint,
          }}>
            <View style={{
              width: 40, height: 40, borderRadius: 20,
              backgroundColor: '#0c2333', borderWidth: 1, borderColor: 'rgba(6,182,212,0.4)',
              alignItems: 'center', justifyContent: 'center', marginRight: 12,
            }}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
                  fill={Stock.floor}
                />
              </Svg>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
                {strings.groupHub.systemNotification}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 1 }}>
                {timeStr}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={{ padding: 6 }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                <Path d="M6 18L18 6M6 6l12 12" stroke={colors.iconMuted} strokeWidth="2" strokeLinecap="round" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* Full content */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
          >
            <Text style={{
              color: colors.textSecondary,
              fontSize: 15,
              lineHeight: 24,
            }}>
              {msg.content}
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// ─── Empty States ─────────────────────────────────────────────────────────────

const EmptyDirect: React.FC = () => {
  const { colors } = useTheme();
  const { strings } = useLanguage();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 80 }}>
      <View style={{
        width: 88, height: 88, borderRadius: 44,
        backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: 'rgba(6,182,212,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 18,
      }}>
        <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
          <Path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" fill={Neutral.gray700} />
        </Svg>
      </View>
      <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '700', marginBottom: 8 }}>{strings.groupHub.emptyMessages}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 20 }}>
        {strings.groupHub.emptyMessagesSubtitle}
      </Text>
    </View>
  );
};

const EmptyNotifications: React.FC = () => {
  const { colors } = useTheme();
  const { strings } = useLanguage();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 80 }}>
      <View style={{
        width: 88, height: 88, borderRadius: 44,
        backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: 'rgba(6,182,212,0.2)',
        alignItems: 'center', justifyContent: 'center', marginBottom: 18,
      }}>
        <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
            fill={Neutral.gray700}
          />
        </Svg>
      </View>
      <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '700', marginBottom: 8 }}>{strings.groupHub.emptyNotifications}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 20 }}>
        {strings.groupHub.emptyNotificationsSubtitle}
      </Text>
    </View>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────

export const GroupHubScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const [activeTab, setActiveTab] = useState<0 | 1>(0);
  const { setUnreadCount } = useNotifications();

  // Direct chat
  const [directSessions, setDirectSessions] = useState<DirectSessionListItem[]>([]);

  // System notifications (flat message list)
  const [notifications, setNotifications] = useState<ChatMessageSimpleDto[]>([]);
  const [systemSessionId, setSystemSessionId] = useState<number | null>(null);
  // Track which message IDs have been "read" locally (opened detail modal)
  const [readIds, setReadIds] = useState<Set<number>>(new Set());
  // Track IDs seen in previous fetch to detect truly new notifications
  const seenIdsRef = useRef<Set<number>>(new Set());
  // Detail modal
  const [selectedNotif, setSelectedNotif] = useState<ChatMessageSimpleDto | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New direct chat modal
  const [modalVisible, setModalVisible] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const loadAll = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      const [direct, systemResult] = await Promise.all([
        chatService.getDirectSessions().catch(() => [] as DirectSessionListItem[]),
        chatService.getSystemNotifications().catch(() => ({ messages: [], sessionId: null })),
      ]);
      setDirectSessions(direct);

      const msgs: ChatMessageSimpleDto[] = systemResult.messages;
      setNotifications(msgs);
      setSystemSessionId(systemResult.sessionId);

      // Calculate unread count and update badge
      const unread = msgs.filter(m => m.isUnreadForCurrentUser);
      setUnreadCount(unread.length);

      // Fire local push notification for brand-new unread messages
      const newUnread = unread.filter(m => !seenIdsRef.current.has(m.id));
      if (newUnread.length > 0 && seenIdsRef.current.size > 0) {
        // Only fire if we already had a previous fetch (not on first load)
        const first = newUnread[0];
        const firstLine = first.content.split('\n')[0] ?? '';
        await sendLocalNotification(
          'Thông báo hệ thống',
          newUnread.length === 1 ? firstLine : `${newUnread.length} thông báo mới`,
        );
      }

      // Record all fetched IDs as seen
      msgs.forEach(m => seenIdsRef.current.add(m.id));
    } catch {
      setError('Không thể tải dữ liệu');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [setUnreadCount]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  // Real-time: when a new system notification arrives via SignalR while this screen is mounted,
  // prepend it to the list immediately — no need to switch tabs to see it.
  useEffect(() => {
    const unsub = notificationHubService.onSystemMessage((payload) => {
      const newMsg: ChatMessageSimpleDto = {
        id: payload.messageId,
        role: 'assistant',
        senderId: null,
        senderName: null,
        content: payload.content,
        createdAt: payload.createdAt,
        isUnreadForCurrentUser: true,
      };
      setNotifications(prev => [newMsg, ...prev]);
    });
    return unsub;
  }, []);

  // Real-time: when a direct message arrives, update the session row preview immediately.
  useEffect(() => {
    const unsub = notificationHubService.onDirectMessage((payload) => {
      setDirectSessions(prev =>
        prev.map(s =>
          s.sessionId === payload.sessionId
            ? {
                ...s,
                lastMessageContent: payload.content,
                lastMessageAt: payload.createdAt,
                hasUnread: true,
              }
            : s,
        ),
      );
    });
    return unsub;
  }, []);

  const handleDirectPress = useCallback((item: DirectSessionListItem) => {
    navigation.getParent()?.navigate('ChatConversation' as never, {
      sessionId: item.sessionId,
      sessionType: 2,
      title: item.otherParticipant.username,
      otherParticipant: item.otherParticipant,
    } as never);
  }, [navigation]);

  const handleNotifPress = useCallback((msg: ChatMessageSimpleDto) => {
    setSelectedNotif(msg);
    // Mark as locally read
    setReadIds(prev => {
      const next = new Set(prev);
      next.add(msg.id);
      return next;
    });
    // Fire-and-forget mark session as read
    if (systemSessionId !== null) {
      chatService.markSessionAsRead(systemSessionId).catch(() => undefined);
    }
  }, [systemSessionId]);

  const closeDetail = useCallback(() => setSelectedNotif(null), []);

  const handleFindUser = useCallback(async () => {
    const q = searchInput.trim();
    if (!q) return;
    Keyboard.dismiss();
    setIsSearching(true);
    setSearchError(null);
    try {
      const session = await chatService.getOrCreateDirectSession(q);
      if (session) {
        setModalVisible(false);
        setSearchInput('');
        navigation.getParent()?.navigate('ChatConversation' as never, {
          sessionId: session.sessionId,
          sessionType: 2,
          title: session.otherParticipant.username,
          otherParticipant: session.otherParticipant,
        } as never);
      }
    } catch (e) {
      setSearchError(e instanceof Error ? e.message : 'Không tìm thấy người dùng');
    } finally {
      setIsSearching(false);
    }
  }, [searchInput, navigation]);

  const openModal = useCallback(() => {
    setSearchInput('');
    setSearchError(null);
    setModalVisible(true);
  }, []);

  const closeModal = useCallback(() => setModalVisible(false), []);

  const renderDirectItem = useCallback(({ item }: { item: DirectSessionListItem }) => (
    <DirectSessionRow item={item} onPress={handleDirectPress} />
  ), [handleDirectPress]);

  const renderNotifItem = useCallback(({ item }: { item: ChatMessageSimpleDto }) => (
    <NotificationCard
      item={item}
      isRead={item.isUnreadForCurrentUser === false || readIds.has(item.id)}
      onPress={handleNotifPress}
    />
  ), [readIds, handleNotifPress]);

  const unreadNotifCount = notifications.filter(
    n => n.isUnreadForCurrentUser && !readIds.has(n.id)
  ).length;

  const refreshControl = (
    <RefreshControl
      refreshing={isRefreshing}
      onRefresh={() => loadAll(true)}
      tintColor={Stock.floor}
    />
  );

  const { colors } = useTheme();
  const { strings } = useLanguage();
  const insets = useSafeAreaInsets();
  const headerTop = useHeaderInsets();

  const TABS = [strings.groupHub.messages, strings.groupHub.notifications];

  return (
    <>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.statusBarBg} translucent={false} />
      <View style={{ flex: 1, backgroundColor: colors.bgScreen }}>

        {/* Header */}
        <LinearGradient
          colors={colors.gradientHeader}
          style={{
            paddingTop: headerTop,
            paddingBottom: 0,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderFaint,
          }}
        >
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 20,
            marginBottom: 8,
          }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 }}>
                {activeTab === 0 ? strings.groupHub.messages : strings.groupHub.notifications}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 1 }}>
                {activeTab === 0 ? strings.groupHub.messagesSubtitle : strings.groupHub.notificationsSubtitle}
              </Text>
            </View>

            {/* New chat button — only on Direct tab */}
            {activeTab === 0 && (
              <TouchableOpacity
                onPress={openModal}
                style={{
                  width: 42, height: 42, borderRadius: 21,
                  backgroundColor: 'rgba(6,182,212,0.15)',
                  borderWidth: 1, borderColor: 'rgba(6,182,212,0.3)',
                  alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"
                    fill={Stock.floor}
                  />
                </Svg>
              </TouchableOpacity>
            )}
          </View>

          {/* Sub-tabs */}
          <View style={{ flexDirection: 'row', paddingHorizontal: 20 }}>
            {TABS.map((tab, i) => (
              <TouchableOpacity
                key={tab}
                onPress={() => {
                  setActiveTab(i as 0 | 1);
                  // Clear badge when user opens notifications tab
                  if (i === 1) {
                    setUnreadCount(0);
                  }
                }}
                style={{
                  marginRight: 24,
                  paddingTop: 10,
                  paddingBottom: 0,
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{
                    color: activeTab === i ? '#67e8f9' : Neutral.gray500,
                    fontSize: 14,
                    fontWeight: activeTab === i ? '700' : '500',
                  }}>
                    {tab}
                  </Text>
                  {/* unread badge on Thông báo tab */}
                  {i === 1 && unreadNotifCount > 0 && (
                    <LinearGradient
                      colors={[Stock.floor, '#14b8a6']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={{
                        marginLeft: 6,
                        minWidth: 18, height: 18, borderRadius: 9,
                        alignItems: 'center', justifyContent: 'center',
                        paddingHorizontal: 4,
                      }}
                    >
                      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>
                        {unreadNotifCount > 99 ? '99+' : unreadNotifCount}
                      </Text>
                    </LinearGradient>
                  )}
                </View>
                {activeTab === i ? (
                  <LinearGradient
                    colors={[Stock.floor, '#14b8a6']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={{ height: 2.5, width: '100%', borderRadius: 2 }}
                  />
                ) : (
                  <View style={{ height: 2.5 }} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </LinearGradient>

        {/* Content area */}
        {isLoading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={Stock.floor} />
          </View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
            <Text style={{ color: Semantic.danger, fontSize: 14, textAlign: 'center', marginBottom: 14 }}>{error}</Text>
            <TouchableOpacity
              onPress={() => loadAll()}
              style={{ backgroundColor: colors.bgElevated, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 }}
            >
              <Text style={{ color: Primary[400], fontWeight: '600' }}>{strings.common.retry}</Text>
            </TouchableOpacity>
          </View>
        ) : activeTab === 0 ? (
          directSessions.length === 0 ? <EmptyDirect /> : (
            <FlatList
              data={directSessions}
              renderItem={renderDirectItem}
              keyExtractor={item => String(item.sessionId)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 130 }}
              refreshControl={refreshControl}
              removeClippedSubviews
              initialNumToRender={15}
              maxToRenderPerBatch={10}
            />
          )
        ) : (
          notifications.length === 0 ? <EmptyNotifications /> : (
            <FlatList
              data={notifications}
              renderItem={renderNotifItem}
              keyExtractor={item => String(item.id)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 130 }}
              refreshControl={refreshControl}
              removeClippedSubviews
              initialNumToRender={20}
              maxToRenderPerBatch={10}
              extraData={readIds}
            />
          )
        )}

        {/* ─── Notification Detail Modal ──────────────────────────────────── */}
        <NotificationDetailModal msg={selectedNotif} onClose={closeDetail} />

        {/* ─── New Direct Chat Modal ───────────────────────────────────────── */}
        <Modal
          visible={modalVisible}
          transparent
          animationType="slide"
          onRequestClose={closeModal}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' }}>
            <View style={{
              backgroundColor: colors.bgCard,
              borderTopLeftRadius: 24, borderTopRightRadius: 24,
              padding: 24, paddingBottom: 40,
              borderTopWidth: 1, borderTopColor: colors.borderSubtle,
            }}>
              <View style={{
                width: 40, height: 4, borderRadius: 2,
                backgroundColor: colors.handleBar, alignSelf: 'center', marginBottom: 22,
              }} />

              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ flex: 1, color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>
                  {strings.groupHub.newChatTitle}
                </Text>
                <TouchableOpacity onPress={closeModal} style={{ padding: 6 }}>
                  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                    <Path d="M6 18L18 6M6 6l12 12" stroke={Neutral.gray400} strokeWidth="2" strokeLinecap="round" />
                  </Svg>
                </TouchableOpacity>
              </View>

              <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 18, lineHeight: 19 }}>
                {strings.groupHub.newChatDescription}
              </Text>

              <View style={{
                backgroundColor: colors.bgElevated, borderRadius: 14,
                borderWidth: 1,
                borderColor: searchInput.trim() ? 'rgba(6,182,212,0.4)' : colors.borderFaint,
                paddingHorizontal: 16, paddingVertical: 14,
                marginBottom: 8,
              }}>
                <TextInput
                  value={searchInput}
                  onChangeText={text => { setSearchInput(text); setSearchError(null); }}
                  placeholder={strings.groupHub.newChatModalPlaceholder}
                  placeholderTextColor={colors.textPlaceholder}
                  style={{ color: colors.textPrimary, fontSize: 15 }}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="done"
                  onSubmitEditing={handleFindUser}
                  autoFocus
                />
              </View>

              {searchError !== null && (
                <Text style={{ color: Semantic.danger, fontSize: 13, marginBottom: 10 }}>{searchError}</Text>
              )}

              <TouchableOpacity
                onPress={handleFindUser}
                disabled={!searchInput.trim() || isSearching}
                style={{ borderRadius: 14, overflow: 'hidden', marginTop: 10 }}
              >
                <LinearGradient
                  colors={searchInput.trim() ? [Stock.floor, '#14b8a6'] : [colors.bgElevated, colors.bgElevated]}
                  style={{ paddingVertical: 14, alignItems: 'center', justifyContent: 'center' }}
                >
                  {isSearching ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={{
                      color: searchInput.trim() ? '#fff' : colors.textMuted,
                      fontSize: 15, fontWeight: '700',
                    }}>
                      Bắt đầu trò chuyện
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

      </View>
    </>
  );
};
