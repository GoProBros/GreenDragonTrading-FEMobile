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
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import * as chatService from '@/services/chatService';
import type { LocalMessage, ChatSessionListItem } from '@/types/chat';
import type { RootStackParamList } from '@/types';
import { useTheme } from '@/context/ThemeContext';

// ─── Typing Indicator ────────────────────────────────────────────────────────

const TypingIndicator: React.FC = () => {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  const { colors } = useTheme();

  useEffect(() => {
    const animations = dots.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 180),
          Animated.timing(anim, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: 350, useNativeDriver: true }),
          Animated.delay((2 - i) * 180),
        ]),
      ),
    );
    animations.forEach(a => a.start());
    return () => animations.forEach(a => a.stop());
  }, []);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 }}>
      <View style={{
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: '#7c3aed44',
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
      }}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="#7c3aed" opacity="0.3" />
          <Path d="M9 9h2v2H9V9zm4 0h2v2h-2V9zm-2 4h2v2h-2v-2z" fill="#a78bfa" />
        </Svg>
      </View>
      <View style={{
        backgroundColor: colors.bgElevated, borderRadius: 16, borderTopLeftRadius: 4,
        paddingHorizontal: 14, paddingVertical: 12,
        borderWidth: 1, borderColor: colors.borderFaint,
        flexDirection: 'row', alignItems: 'center', gap: 5,
      }}>
        {dots.map((anim, i) => (
          <Animated.View key={i} style={{
            width: 7, height: 7, borderRadius: 3.5,
            backgroundColor: '#a78bfa',
            opacity: anim,
            transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
          }} />
        ))}
      </View>
    </View>
  );
};

// ─── Message Bubble ──────────────────────────────────────────────────────────

const MessageBubble: React.FC<{ msg: LocalMessage }> = ({ msg }) => {
  const isUser = msg.role === 'user';
  const time = new Date(msg.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const { colors } = useTheme();

  if (isUser) {
    return (
      <View style={{ paddingHorizontal: 16, paddingVertical: 5, alignItems: 'flex-end' }}>
        <LinearGradient
          colors={['#7c3aed', '#ec4899']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ borderRadius: 18, borderBottomRightRadius: 4, maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10 }}
        >
          <Text style={{ color: '#fff', fontSize: 14.5, lineHeight: 21 }}>{msg.content}</Text>
        </LinearGradient>
        <Text style={{ color: colors.textDisabled, fontSize: 11, marginTop: 4 }}>{time}</Text>
      </View>
    );
  }

  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 5, flexDirection: 'row', alignItems: 'flex-end' }}>
      <View style={{
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: '#7c3aed44',
        alignItems: 'center', justifyContent: 'center', marginRight: 10, flexShrink: 0, marginBottom: 20,
      }}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="#7c3aed" opacity="0.3" />
          <Path d="M9 9h2v2H9V9zm4 0h2v2h-2V9zm-2 4h2v2h-2v-2z" fill="#a78bfa" />
        </Svg>
      </View>
      <View style={{ maxWidth: '78%' }}>
        <View style={{
          backgroundColor: colors.bgElevated, borderRadius: 18, borderTopLeftRadius: 4,
          paddingHorizontal: 14, paddingVertical: 10,
          borderWidth: 1, borderColor: colors.borderFaint,
        }}>
          <Text style={{ color: colors.textSecondary, fontSize: 14.5, lineHeight: 22 }}>{msg.content}</Text>
        </View>
        <Text style={{ color: colors.textDisabled, fontSize: 11, marginTop: 4, marginLeft: 2 }}>{time}</Text>
      </View>
    </View>
  );
};

// ─── Welcome Card ─────────────────────────────────────────────────────────────

const SUGGESTED = [
  'VNI hôm nay như thế nào?',
  'Top cổ phiếu tăng mạnh nhất tuần?',
  'Phân tích HPG giúp tôi',
  'Nên đầu tư vào nhóm nào hiện tại?',
];

const WelcomeCard: React.FC<{ onSelect: (q: string) => void }> = ({ onSelect }) => {
  const { colors } = useTheme();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 32, alignItems: 'center' }}>
      <LinearGradient
        colors={['#7c3aed22', '#ec489911']}
        style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}
      >
        <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="#7c3aed" opacity="0.4" />
          <Path d="M8 10h8M8 14h5" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round" />
        </Svg>
      </LinearGradient>
      <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700', marginBottom: 6 }}>Xin chào!</Text>
      <Text style={{ color: colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 28 }}>
        Tôi là trợ lý AI phân tích chứng khoán. Hãy hỏi tôi bất cứ điều gì về thị trường!
      </Text>
      <View style={{ width: '100%', gap: 10 }}>
        {SUGGESTED.map((q, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => onSelect(q)}
            style={{
              backgroundColor: colors.bgElevated, borderRadius: 12,
              paddingHorizontal: 16, paddingVertical: 12,
              borderWidth: 1, borderColor: 'rgba(124,58,237,0.25)',
              flexDirection: 'row', alignItems: 'center',
            }}
          >
            <Text style={{ color: '#a78bfa', fontSize: 13, marginRight: 8 }}>✦</Text>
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

// ─── Main Screen ──────────────────────────────────────────────────────────────

export const AIScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const composerBottomOffset = 12 + insets.bottom;
  const bottomNavigationOffset = Math.max(
    tabBarHeight,
    (Platform.OS === 'ios' ? 92 : 80) + insets.bottom,
  );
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
        console.error('[AI Chat] init error:', e);
        setErrorMessage(e instanceof Error ? e.message : 'Không thể tải AI Chat. Vui lòng thử lại.');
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
          console.error('[AI Chat] focus sync error:', error);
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
      console.error('[AI Chat] refresh error:', e);
      setErrorMessage(e instanceof Error ? e.message : 'Không thể làm mới hội thoại.');
    } finally {
      setIsRefreshing(false);
    }
  }, [hydrateSessions, isLoading, isRefreshing]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80);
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
          throw new Error('Không thể tạo hội thoại mới.');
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
      console.error('[AI Chat] send error:', e);
      const fallbackAiMsg: LocalMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: 'Xin lỗi, tôi chưa thể trả lời lúc này. Vui lòng thử lại sau.',
        createdAt: new Date().toISOString(),
      };
      setMessages(prev => {
        const without = prev.filter(m => m.id !== tempId);
        return [...without, fallbackAiMsg];
      });
      setErrorMessage(e instanceof Error ? e.message : 'Không thể gửi tin nhắn.');
    } finally {
      setIsSending(false);
    }
  }, [inputText, sessionId, isSending, isPendingNew]);

  const renderItem = useCallback(({ item }: { item: LocalMessage }) => (
    <MessageBubble msg={item} />
  ), []);

  const activeTitle = isPendingNew
    ? 'Đoạn chat mới'
    : sessions.find((s) => s.id === sessionId)?.title || 'AI Assistant';

  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgScreen }}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.statusBarBg} translucent={false} />

      {/* ── Header ── */}
      <LinearGradient
        colors={colors.gradientHeader}
        style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14,
          borderBottomWidth: 1, borderBottomColor: colors.borderFaint,
        }}>
        {/* Left: avatar + title */}
        <TouchableOpacity
          onPress={() => navigation.navigate('AIChatHistory', { activeSessionId: sessionId ?? undefined })}
          style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 }}
        >
          <LinearGradient
            colors={['#7c3aed', '#ec4899']}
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
              {sessions.length > 0 ? `${sessions.length} hội thoại` : 'Trợ lý phân tích chứng khoán'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleNewChat}
          style={{
            backgroundColor: 'rgba(124,58,237,0.15)',
            borderRadius: 10, padding: 9,
            borderWidth: 1, borderColor: 'rgba(124,58,237,0.3)',
          }}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Path d="M12 5v14m-7-7h14" stroke="#a78bfa" strokeWidth="2.2" strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>
      </LinearGradient>

      {/* ── Messages ── */}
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
          <Text style={{ color: '#fecaca', fontSize: 12, flex: 1 }}>{errorMessage}</Text>
          <TouchableOpacity onPress={handleRefreshSessions}>
            <Text style={{ color: '#fca5a5', fontSize: 12, fontWeight: '700' }}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      )}

      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#7c3aed" />
          <Text style={{ color: colors.textMuted, marginTop: 12, fontSize: 14 }}>Đang tải...</Text>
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
        style={{ marginBottom: bottomNavigationOffset }}
      >
        <View style={{
          flexDirection: 'row', alignItems: 'flex-end',
          paddingHorizontal: 12, paddingTop: 10, paddingBottom: composerBottomOffset,
          borderTopWidth: 1, borderTopColor: colors.borderFaint,
          backgroundColor: colors.bgScreen,
          gap: 8,
        }}>
          <View style={{
            flex: 1,
            backgroundColor: colors.bgElevated,
            borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10,
            borderWidth: 1,
            borderColor: inputText.length > 0 ? 'rgba(124,58,237,0.5)' : colors.borderSubtle,
            minHeight: 44, maxHeight: 120,
            justifyContent: 'center',
          }}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Nhập prompt cho AI..."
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
              colors={inputText.trim() && !isSending ? ['#7c3aed', '#ec4899'] : [colors.bgElevated, colors.bgElevated]}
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

    </View>
  );
};

