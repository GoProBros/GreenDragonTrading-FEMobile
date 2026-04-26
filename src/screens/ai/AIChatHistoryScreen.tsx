import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StatusBar,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useHeaderInsets } from '@/hooks/shared';
import Svg, { Path } from 'react-native-svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary, Neutral, Semantic } from '@/constants';
import type { RootStackParamList } from '@/types';
import type { ChatSessionListItem } from '@/types/chat';
import * as chatService from '@/services/rest/chatService';
import { useLanguage } from '@/context';

type NavigationType = StackNavigationProp<RootStackParamList, 'AIChatHistory'>;

interface HistoryRouteParams {
  activeSessionId?: number;
}

export const AIChatHistoryScreen: React.FC = () => {
  const navigation = useNavigation<NavigationType>();
  const route = useRoute();
  const params = (route.params as HistoryRouteParams | undefined) ?? undefined;
  const headerTop = useHeaderInsets();
  const { strings } = useLanguage();

  const [sessions, setSessions] = useState<ChatSessionListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeSessionId = params?.activeSessionId ?? null;

  const loadSessions = useCallback(async () => {
    const list = await chatService.getAiSessions();
    setSessions(list);
  }, []);

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        await loadSessions();
      } catch (error) {
        if (__DEV__) console.error('[AI History] load error:', error);
        setErrorMessage(error instanceof Error ? error.message : strings.ai.cannotLoadHistory);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [loadSessions]);

  const handleRefresh = useCallback(async () => {
    if (isRefreshing || isLoading) return;

    setIsRefreshing(true);
    setErrorMessage(null);
    try {
      await loadSessions();
    } catch (error) {
      if (__DEV__) console.error('[AI History] refresh error:', error);
        setErrorMessage(error instanceof Error ? error.message : strings.ai.cannotRefreshHistory);
    } finally {
      setIsRefreshing(false);
    }
  }, [isLoading, isRefreshing, loadSessions]);

  const handleSelectSession = useCallback(async (sessionId: number) => {
    await chatService.setPreferredAiSessionId(sessionId);
    navigation.goBack();
  }, [navigation]);

  const renderItem = useCallback(({ item }: { item: ChatSessionListItem }) => {
    const isActive = item.id === activeSessionId;
    const updatedAt = new Date(item.updatedAt).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    });

    return (
      <TouchableOpacity
        onPress={() => handleSelectSession(item.id)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingVertical: 14,
          borderBottomWidth: 1,
          borderBottomColor: Neutral.dark100,
          backgroundColor: isActive ? Neutral.dark100 : Neutral.black,
        }}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
            backgroundColor: isActive ? Semantic.danger : Neutral.dark100,
            borderWidth: 1,
            borderColor: isActive ? 'rgba(239,68,68,0.7)' : Neutral.dark200,
          }}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Path
              d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"
              fill={isActive ? Semantic.dangerLight : Neutral.gray500}
            />
          </Svg>
        </View>

        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={1}
            style={{
              color: isActive ? Semantic.dangerFaint : Neutral.gray200,
              fontSize: 14,
              fontWeight: isActive ? '700' : '500',
            }}
          >
            {item.title || strings.ai.untitledSession}
          </Text>
          <Text style={{ color: Neutral.gray500, fontSize: 12, marginTop: 2 }}>{updatedAt}</Text>
        </View>

        {isActive ? (
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Path
              d="M5 12l5 5L20 7"
              stroke={Semantic.dangerLight}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        ) : null}
      </TouchableOpacity>
    );
  }, [activeSessionId, handleSelectSession]);

  return (
    <View style={{ flex: 1, backgroundColor: Neutral.black }}>
      <StatusBar barStyle="light-content" backgroundColor={Neutral.black} translucent={false} />

      <LinearGradient
        colors={[Neutral.black, Neutral.dark50]}
        style={{ flex: 1 }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingTop: headerTop,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: Neutral.dark100,
          }}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginRight: 12, paddingVertical: 4, paddingRight: 6 }}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M15 18l-6-6 6-6"
                stroke={Neutral.gray300}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={{ color: Neutral.white, fontSize: 18, fontWeight: '700' }}>{strings.ai.historyTitle}</Text>
            <Text style={{ color: Neutral.gray400, fontSize: 12, marginTop: 2 }}>
              {strings.ai.historySubtitle(sessions.length)}
            </Text>
          </View>
        </View>

        {errorMessage ? (
          <View
            style={{
              marginHorizontal: 16,
              marginTop: 12,
              borderWidth: 1,
              borderColor: Semantic.danger,
              backgroundColor: Neutral.dark100,
              borderRadius: 10,
              paddingHorizontal: 12,
              paddingVertical: 10,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text style={{ color: Neutral.gray200, fontSize: 12, flex: 1 }}>{errorMessage}</Text>
            <TouchableOpacity onPress={handleRefresh}>
              <Text style={{ color: Primary[400], fontSize: 12, fontWeight: '700' }}>{strings.common.retry}</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {isLoading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={Primary[400]} />
            <Text style={{ color: Neutral.gray400, marginTop: 10, fontSize: 14 }}>{strings.ai.historyLoading}</Text>
          </View>
        ) : sessions.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
            <Text style={{ color: Neutral.white, fontSize: 16, fontWeight: '600', marginBottom: 8 }}>{strings.ai.historyEmpty}</Text>
            <Text style={{ color: Neutral.gray400, textAlign: 'center', fontSize: 13 }}>
              {strings.ai.historyEmptySubtitle}
            </Text>
          </View>
        ) : (
          <FlatList
            data={sessions}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 24 }}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={Primary[400]}
              />
            }
          />
        )}
      </LinearGradient>
    </View>
  );
};
