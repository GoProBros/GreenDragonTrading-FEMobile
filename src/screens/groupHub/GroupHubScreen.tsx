/**
 * GroupHubScreen — Direct messages + system notifications hub.
 *
 * Thin orchestrator: composes `useGroupHubData` and presentational sub-components.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  RefreshControl,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { StackNavigationProp } from '@react-navigation/stack';

import { Neutral, Primary, Semantic, Stock, Gradients } from '@/constants';
import { useTheme } from '@/context';
import { useNotifications } from '@/context';
import { useHeaderInsets } from '@/hooks/shared';
import { useGroupHubData } from '@/hooks/groupHub';
import * as chatService from '@/services/rest/chatService';
import type { MainTabParamList, RootStackParamList } from '@/types';
import type { ChatMessageSimpleDto, DirectSessionListItem } from '@/types/chat';
import {
  DirectSessionRow,
  EmptyDirect,
  EmptyNotifications,
  NewDirectChatModal,
  NotificationCard,
  NotificationDetailModal,
} from '@/components/groupHub';

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'GroupHub'>,
  StackNavigationProp<RootStackParamList>
>;

const DIRECT_SESSION_TYPE = 2;

export const GroupHubScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const data = useGroupHubData();
  const { setUnreadCount, setUnreadDirectCount } = useNotifications();
  const { colors } = useTheme();
  const headerTop = useHeaderInsets();

  const [activeTab, setActiveTab] = useState<0 | 1>(0);
  const [selectedNotif, setSelectedNotif] = useState<ChatMessageSimpleDto | null>(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleDirectPress = useCallback(
    (item: DirectSessionListItem) => {
      // Mark session as read and update global direct unread count
      data.setDirectSessions((prev) => {
        const updated = prev.map((s) =>
          s.sessionId === item.sessionId ? { ...s, hasUnread: false } : s,
        );
        setUnreadDirectCount(updated.filter((s) => s.hasUnread).length);
        return updated;
      });
      navigation.navigate('ChatConversation', {
        sessionId: item.sessionId,
        sessionType: DIRECT_SESSION_TYPE,
        title: item.otherParticipant.username,
        otherParticipant: item.otherParticipant,
      });
    },
    [navigation, data, setUnreadDirectCount],
  );

  const handleNotifPress = useCallback(
    (msg: ChatMessageSimpleDto) => {
      setSelectedNotif(msg);
      data.markRead(msg.id);
    },
    [data],
  );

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
        navigation.navigate('ChatConversation', {
          sessionId: session.sessionId,
          sessionType: DIRECT_SESSION_TYPE,
          title: session.otherParticipant.username,
          otherParticipant: session.otherParticipant,
        });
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

  const handleSearchChange = useCallback((text: string) => {
    setSearchInput(text);
    setSearchError(null);
  }, []);

  const renderDirectItem = useCallback(
    ({ item }: { item: DirectSessionListItem }) => (
      <DirectSessionRow item={item} onPress={handleDirectPress} />
    ),
    [handleDirectPress],
  );

  const renderNotifItem = useCallback(
    ({ item }: { item: ChatMessageSimpleDto }) => (
      <NotificationCard
        item={item}
        isRead={item.isUnreadForCurrentUser === false || data.readIds.has(item.id)}
        onPress={handleNotifPress}
      />
    ),
    [data.readIds, handleNotifPress],
  );

  const unreadNotifCount = data.notifications.filter(
    (n) => n.isUnreadForCurrentUser && !data.readIds.has(n.id),
  ).length;
  const unreadDirectCount = data.directSessions.filter((s) => s.hasUnread).length;

  const refreshControl = (
    <RefreshControl
      refreshing={data.isRefreshing}
      onRefresh={() => void data.refresh()}
      tintColor={Stock.floor}
    />
  );

  const TABS = ['Tin nhắn', 'Thông báo'];

  return (
    <>
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor={colors.statusBarBg}
        translucent={false}
      />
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
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 20,
              marginBottom: 8,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: colors.textPrimary,
                  fontSize: 20,
                  fontWeight: '800',
                  letterSpacing: -0.3,
                }}
              >
                {activeTab === 0 ? 'Tin nhắn' : 'Thông báo'}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 1 }}>
                {activeTab === 0
                  ? 'Kết nối & trò chuyện'
                  : 'Cập nhật từ hệ thống'}
              </Text>
            </View>

            {activeTab === 0 && (
              <TouchableOpacity
                onPress={openModal}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: 'rgba(6,182,212,0.15)',
                  borderWidth: 1,
                  borderColor: 'rgba(6,182,212,0.3)',
                  alignItems: 'center',
                  justifyContent: 'center',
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
            {activeTab === 1 && (
              <TouchableOpacity
                onPress={() => data.markAllRead()}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: 'rgba(6,182,212,0.12)',
                  borderWidth: 1,
                  borderColor: 'rgba(6,182,212,0.25)',
                }}
              >
                <Text style={{ color: Stock.floor, fontSize: 13, fontWeight: '600' }}>Đọc tất cả</Text>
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
                  if (i === 1) setUnreadCount(0);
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
                  <Text
                    style={{
                      color: activeTab === i ? '#67e8f9' : Neutral.gray500,
                      fontSize: 14,
                      fontWeight: activeTab === i ? '700' : '500',
                    }}
                  >
                    {tab}
                  </Text>
                  {i === 1 && unreadNotifCount > 0 && (
                    <LinearGradient
                      colors={Gradients.cyanTeal}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{
                        marginLeft: 6,
                        minWidth: 18,
                        height: 18,
                        borderRadius: 9,
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingHorizontal: 4,
                      }}
                    >
                      <Text style={{ color: 'white', fontSize: 10, fontWeight: '700' }}>
                        {unreadNotifCount > 99 ? '99+' : unreadNotifCount}
                      </Text>
                    </LinearGradient>
                  )}
                  {i === 0 && unreadDirectCount > 0 && (
                    <LinearGradient
                      colors={Gradients.cyanTeal}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{
                        marginLeft: 6,
                        minWidth: 18,
                        height: 18,
                        borderRadius: 9,
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingHorizontal: 4,
                      }}
                    >
                      <Text style={{ color: 'white', fontSize: 10, fontWeight: '700' }}>
                        {unreadDirectCount > 99 ? '99+' : unreadDirectCount}
                      </Text>
                    </LinearGradient>
                  )}
                </View>
                {activeTab === i ? (
                  <LinearGradient
                    colors={Gradients.cyanTeal}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ height: 2.5, width: '100%', borderRadius: 2 }}
                  />
                ) : (
                  <View style={{ height: 2.5 }} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </LinearGradient>

        {/* Content */}
        {data.isLoading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={Stock.floor} />
          </View>
        ) : data.error ? (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 24,
            }}
          >
            <Text
              style={{
                color: Semantic.danger,
                fontSize: 14,
                textAlign: 'center',
                marginBottom: 14,
              }}
            >
              {data.error}
            </Text>
            <TouchableOpacity
              onPress={() => void data.reload()}
              style={{
                backgroundColor: colors.bgElevated,
                borderRadius: 10,
                paddingHorizontal: 20,
                paddingVertical: 10,
              }}
            >
              <Text style={{ color: Primary[400], fontWeight: '600' }}>{'Thử lại'}</Text>
            </TouchableOpacity>
          </View>
        ) : activeTab === 0 ? (
          data.directSessions.length === 0 ? (
            <EmptyDirect />
          ) : (
            <FlatList
              data={data.directSessions}
              renderItem={renderDirectItem}
              keyExtractor={(item) => String(item.sessionId)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 130 }}
              refreshControl={refreshControl}
              removeClippedSubviews
              initialNumToRender={15}
              maxToRenderPerBatch={10}
            />
          )
        ) : data.notifications.length === 0 ? (
          <EmptyNotifications />
        ) : (
          <FlatList
            data={data.notifications}
            renderItem={renderNotifItem}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 130 }}
            refreshControl={refreshControl}
            removeClippedSubviews
            initialNumToRender={20}
            maxToRenderPerBatch={10}
            extraData={data.readIds}
          />
        )}

        <NotificationDetailModal msg={selectedNotif} onClose={closeDetail} />

        <NewDirectChatModal
          visible={modalVisible}
          searchInput={searchInput}
          searchError={searchError}
          isSearching={isSearching}
          onChangeSearch={handleSearchChange}
          onSubmit={() => void handleFindUser()}
          onClose={closeModal}
        />
      </View>
    </>
  );
};
