/**
 * AIScreen - Màn hình AI Assistant
 * Chat với AI trợ lý phân tích chứng khoán
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StatusBar,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderInsets } from '@/hooks/shared';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import * as chatService from '@/services/rest/chatService';
import type { LocalMessage, ChatSessionListItem } from '@/types/chat';
import type { RootStackParamList, MainTabParamList } from '@/types';
import { useTheme } from '@/context';
import { useLanguage } from '@/context';
import { Semantic, Gradients, SCROLL_TO_END_DELAY_MS } from '@/constants';

import { TypingIndicator, MessageBubble, WelcomeCard } from '@/components/ai';

// ─── Main Screen ───────────────────────────────────────────────────────────────────

type AINavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'AI'>,
  StackNavigationProp<RootStackParamList>
>;

export const AIScreen: React.FC = () => {
  const navigation = useNavigation<AINavProp>();
  const insets = useSafeAreaInsets();
  const headerTop = useHeaderInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { colors } = useTheme();
  const { strings } = useLanguage();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [sessions, setSessions] = useState<ChatSessionListItem[]>([]);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isPendingNew, setIsPendingNew] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const hasHydratedOnceRef = useRef(false);

  const loadSession = async (sid: number) => {
    const msgs = await chatService.getSessionDetail(sid);
    setSessionId(sid);
    setIsPendingNew(false);
    setMessages(msgs);
    await chatService.setPreferredAiSessionId(sid);
  };

  const hydrateSessions = useCallback(async () => {
    const list = await chatService.getAiSessions();
    setSessions(list);

    if (list.length > 0) {
      const preferredSessionId = await chatService.getPreferredAiSessionId();
      const preferredSession = preferredSessionId
        ? list.find((session) => session.id === preferredSessionId)
        : null;
      const latestSession = [...list].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )[0];

      const nextSessionId = preferredSession?.id ?? latestSession.id;
      await loadSession(nextSessionId);
      return;
    }

    // Match web behavior: pending new chat and create session lazily on first send.
    setSessionId(null);
    setIsPendingNew(true);
    setMessages([]);
    await chatService.setPreferredAiSessionId(null);
  }, []);

  // Load sessions on mount
  useEffect(() => {
    (async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        await hydrateSessions();
      } catch (e) {
        if (__DEV__) console.error('[AI Chat] init error:', e);
        setErrorMessage(e instanceof Error ? e.message : strings.ai.cannotLoad);
      } finally {
        hasHydratedOnceRef.current = true;
        setIsLoading(false);
      }
    })();
  }, [hydrateSessions]);

  useFocusEffect(
    useCallback(() => {
      if (!hasHydratedOnceRef.current) return undefined;

      let isActive = true;

      const syncSessionAfterHistorySelection = async () => {
        const preferredSessionId = await chatService.getPreferredAiSessionId();
        if (!isActive || !preferredSessionId || preferredSessionId === sessionId) return;

        setIsLoading(true);
        setErrorMessage(null);
        try {
          await hydrateSessions();
        } catch (error) {
          if (__DEV__) console.error('[AI Chat] focus sync error:', error);
          setErrorMessage(error instanceof Error ? error.message : 'Không thể đồng bộ lịch sử hội thoại.');
        } finally {
          if (isActive) {
            setIsLoading(false);
          }
        }
      };

      void syncSessionAfterHistorySelection();

      return () => {
        isActive = false;
      };
    }, [hydrateSessions, sessionId])
  );

  const handleRefreshSessions = useCallback(async () => {
    if (isRefreshing || isLoading) return;

    setIsRefreshing(true);
    setErrorMessage(null);
    try {
      await hydrateSessions();
    } catch (e) {
      if (__DEV__) console.error('[AI Chat] refresh error:', e);
      setErrorMessage(e instanceof Error ? e.message : 'Không thể làm mới hội thoại.');
    } finally {
      setIsRefreshing(false);
    }
  }, [hydrateSessions, isLoading, isRefreshing]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), SCROLL_TO_END_DELAY_MS);
    }
  }, [messages, isSending]);

  const handleNewChat = async () => {
    setSessionId(null);
    setMessages([]);
    setIsPendingNew(true);
    setErrorMessage(null);
    await chatService.setPreferredAiSessionId(null);
  };

  const handleSend = useCallback(async (text?: string) => {
    const msg = (text ?? inputText).trim();
    if (!msg || isSending) return;
    if (!sessionId && !isPendingNew) return;

    setInputText('');
    const tempId = Date.now();
    const tempUserMsg: LocalMessage = { id: tempId, role: 'user', content: msg, createdAt: new Date().toISOString() };
    setMessages(prev => [...prev, tempUserMsg]);
    setIsSending(true);

    try {
      let currentSessionId = sessionId;

      if (isPendingNew) {
        const sessionTitle = msg.length > 45 ? `${msg.slice(0, 45)}…` : msg;
        const createdSession = await chatService.createSession(sessionTitle);
        if (!createdSession) {
          throw new Error(strings.ai.cannotCreate);
        }

        const newSession: ChatSessionListItem = {
          id: createdSession.id,
          title: sessionTitle,
          sessionType: createdSession.sessionType,
          participantCount: 1,
          creatorName: null,
          createdBy: createdSession.createdBy,
          createdAt: createdSession.createdAt,
          updatedAt: createdSession.updatedAt,
        };

        setSessions((prev) => [newSession, ...prev]);
        setSessionId(createdSession.id);
        setIsPendingNew(false);
        await chatService.setPreferredAiSessionId(createdSession.id);
        currentSessionId = createdSession.id;
      }

      if (!currentSessionId) {
        throw new Error('Không tìm thấy hội thoại để gửi tin nhắn.');
      }

      const result = await chatService.sendMessage(currentSessionId, msg);
      if (result) {
        setMessages(prev => {
          const without = prev.filter(m => m.id !== tempId);
          return [...without, result.userMsg, result.aiMsg];
        });
      }
    } catch (e) {
      if (__DEV__) console.error('[AI Chat] send error:', e);
      const fallbackAiMsg: LocalMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: strings.ai.cannotAnswer,
        createdAt: new Date().toISOString(),
      };
      setMessages(prev => {
        const without = prev.filter(m => m.id !== tempId);
        return [...without, fallbackAiMsg];
      });
    } finally {
      setIsSending(false);
    }
  }, [inputText, sessionId, isSending, isPendingNew]);

  const renderItem = useCallback(({ item }: { item: LocalMessage }) => (
    <MessageBubble msg={item} />
  ), []);

  const activeTitle = isPendingNew
    ? strings.ai.newChat
    : sessions.find((s) => s.id === sessionId)?.title || 'AI Assistant';

  // useBottomTabBarHeight() returns the full rendered height of the custom tab bar,
  // which already includes its own paddingBottom (insets.bottom + 8). Do NOT add
  // insets.bottom again — that would push the input bar up by ~24dp on gesture-nav devices.
  const safeTabOffset = tabBarHeight;

  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setIsKeyboardOpen(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setIsKeyboardOpen(false));
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgScreen }}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.statusBarBg} translucent={false} />

      {/* ── Header ── */}
      <LinearGradient
        colors={colors.gradientHeader}
        style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: 20, paddingTop: headerTop, paddingBottom: 14,
          borderBottomWidth: 1, borderBottomColor: colors.borderFaint,
        }}>
        {/* Left: avatar + title */}
        <TouchableOpacity
          onPress={() => navigation.navigate('AIChatHistory', { activeSessionId: sessionId ?? undefined })}
          style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 }}
        >
          <LinearGradient
            colors={Gradients.dangerDeep}
            style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="white" opacity="0.3" />
              <Path d="M8 10h8M8 14h5" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
            </Svg>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '700', marginRight: 4 }} numberOfLines={1}>
                {activeTitle}
              </Text>
              <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
                <Path d="M6 9l6 6 6-6" stroke={colors.iconMuted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>
              {sessions.length > 0 ? strings.ai.sessionCount(sessions.length) : strings.ai.assistantSubtitle}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleNewChat}
          style={{
            backgroundColor: 'rgba(239,68,68,0.15)',
            borderRadius: 10, padding: 9,
            borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)',
          }}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Path d="M12 5v14m-7-7h14" stroke={Semantic.dangerMid} strokeWidth="2.2" strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>
      </LinearGradient>

      {/* ── Messages + Input (wrapped together so KAV pushes both up) ── */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        {errorMessage && (
          <View style={{
            marginHorizontal: 12,
            marginTop: 10,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: 'rgba(239,68,68,0.35)',
            backgroundColor: 'rgba(127,29,29,0.2)',
            paddingHorizontal: 12,
            paddingVertical: 10,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}>
            <Text style={{ color: Semantic.dangerFaint, fontSize: 12, flex: 1 }}>{errorMessage}</Text>
            <TouchableOpacity onPress={handleRefreshSessions}>
              <Text style={{ color: Semantic.dangerLight, fontSize: 12, fontWeight: '700' }}>{strings.common.retry}</Text>
            </TouchableOpacity>
          </View>
        )}

        {isLoading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={Semantic.danger} />
            <Text style={{ color: colors.textMuted, marginTop: 12, fontSize: 14 }}>{strings.common.loading}</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            style={{ flex: 1 }}
            data={messages}
            keyExtractor={item => String(item.id)}
            renderItem={renderItem}
            contentContainerStyle={{ paddingTop: 12, paddingBottom: 8, flexGrow: 1 }}
            ListEmptyComponent={<WelcomeCard onSelect={q => handleSend(q)} />}
            ListFooterComponent={isSending ? <TypingIndicator /> : null}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
            onRefresh={handleRefreshSessions}
            refreshing={isRefreshing}
          />
        )}

        {/* ── Input Bar ── */}
        <View style={{
          flexDirection: 'row', alignItems: 'flex-end',
          paddingHorizontal: 12, paddingTop: 10,
          paddingBottom: 12,
          borderTopWidth: 1, borderTopColor: colors.borderFaint,
          backgroundColor: colors.bgScreen,
          gap: 8,
        }}>
          <View style={{
            flex: 1,
            backgroundColor: colors.bgElevated,
            borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10,
            borderWidth: 1,
            borderColor: inputText.length > 0 ? 'rgba(239,68,68,0.5)' : colors.borderSubtle,
            minHeight: 44, maxHeight: 120,
            justifyContent: 'center',
          }}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder={strings.ai.inputPlaceholder}
              placeholderTextColor={colors.textPlaceholder}
              style={{ color: colors.textPrimary, fontSize: 15, lineHeight: 22, padding: 0 }}
              multiline
              editable={!isSending && !isLoading}
              returnKeyType="send"
              onSubmitEditing={() => handleSend()}
              blurOnSubmit={false}
            />
          </View>
          <TouchableOpacity
            onPress={() => handleSend()}
            disabled={!inputText.trim() || isSending || isLoading || (!sessionId && !isPendingNew)}
            style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden' }}
          >
            <LinearGradient
              colors={inputText.trim() && !isSending ? Gradients.dangerDeep : [colors.bgElevated, colors.bgElevated]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                  stroke={inputText.trim() && !isSending ? 'white' : colors.iconMuted}
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Spacer to offset the absolute-positioned tab bar — only visible when keyboard is closed */}
      <View style={{ height: isKeyboardOpen ? 0 : safeTabOffset, backgroundColor: colors.bgScreen }} />

    </View>
  );
};

