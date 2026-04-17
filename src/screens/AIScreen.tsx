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
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderInsets } from '@/hooks/useHeaderInsets';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import * as chatService from '@/services/chatService';
import type { LocalMessage, ChatSessionListItem } from '@/types/chat';
import type { RootStackParamList } from '@/types';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context';
import { Semantic } from '@/constants';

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
        backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: '#ef444433',
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
      }}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill={Semantic.danger} opacity="0.3" />
          <Path d="M9 9h2v2H9V9zm4 0h2v2h-2V9zm-2 4h2v2h-2v-2z" fill="#fca5a5" />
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
            backgroundColor: '#f87171',
            opacity: anim,
            transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
          }} />
        ))}
      </View>
    </View>
  );
};

// ─── HTML Renderer ───────────────────────────────────────────────────────────

/**
 * Lightweight HTML-to-RN renderer for AI responses.
 * Handles: h2, h3, h4, p, strong, em, ul, ol, li, br, and strips unknown tags.
 */
const RenderHtml: React.FC<{ html: string; textColor: string }> = ({ html, textColor }) => {
  // Split HTML into block-level segments separated by block tags
  const blocks = React.useMemo(() => {
    // Normalise line breaks
    let src = html.replace(/\r\n/g, '\n').replace(/<br\s*\/?>/gi, '\n');

    // Extract block-level elements in order
    const result: Array<{ type: string; content: string }> = [];
    // Split on block-level open tags while keeping the delimiter
    const blockRe = /<(h[1-6]|p|ul|ol|li)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = blockRe.exec(src)) !== null) {
      // Text before this block
      const before = src.slice(lastIndex, match.index).replace(/<[^>]+>/g, '').trim();
      if (before) result.push({ type: 'p', content: before });

      result.push({ type: match[1].toLowerCase(), content: match[3] });
      lastIndex = match.index + match[0].length;
    }

    // Remaining inline text
    const after = src.slice(lastIndex).replace(/<[^>]+>/g, '').trim();
    if (after) result.push({ type: 'p', content: after });

    // If nothing matched (plain text response), treat as single paragraph
    if (result.length === 0) {
      result.push({ type: 'p', content: src.replace(/<[^>]+>/g, '') });
    }

    return result;
  }, [html]);

  /** Render inline formatting: <strong>, <em> inside a text block */
  const renderInline = (raw: string, baseColor: string, baseFontSize = 14.5): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    // Match <strong>…</strong> or <em>…</em>
    const inlineRe = /<(strong|em|b|i)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
    let cursor = 0;
    let m: RegExpExecArray | null;

    while ((m = inlineRe.exec(raw)) !== null) {
      if (m.index > cursor) {
        const plain = raw.slice(cursor, m.index).replace(/<[^>]+>/g, '');
        if (plain) parts.push(<Text key={cursor} style={{ color: baseColor, fontSize: baseFontSize }}>{plain}</Text>);
      }
      const tag = m[1].toLowerCase();
      const innerText = m[3].replace(/<[^>]+>/g, '');
      parts.push(
        <Text key={m.index} style={{
          color: baseColor,
          fontSize: baseFontSize,
          fontWeight: (tag === 'strong' || tag === 'b') ? '700' : '400',
          fontStyle: (tag === 'em' || tag === 'i') ? 'italic' : 'normal',
        }}>{innerText}</Text>
      );
      cursor = m.index + m[0].length;
    }

    const tail = raw.slice(cursor).replace(/<[^>]+>/g, '');
    if (tail) parts.push(<Text key={cursor + 1} style={{ color: baseColor, fontSize: baseFontSize }}>{tail}</Text>);

    return parts;
  };

  return (
    <View style={{ gap: 4 }}>
      {blocks.map((block, idx) => {
        const tag = block.type;
        const inner = block.content.trim();

        if (tag === 'h2') {
          return (
            <Text key={idx} style={{ color: textColor, fontSize: 16, fontWeight: '700', marginTop: idx > 0 ? 8 : 0, lineHeight: 24 }}>
              {inner.replace(/<[^>]+>/g, '')}
            </Text>
          );
        }
        if (tag === 'h3') {
          return (
            <Text key={idx} style={{ color: textColor, fontSize: 15, fontWeight: '700', marginTop: idx > 0 ? 6 : 0, lineHeight: 22 }}>
              {inner.replace(/<[^>]+>/g, '')}
            </Text>
          );
        }
        if (tag === 'h4') {
          return (
            <Text key={idx} style={{ color: textColor, fontSize: 14, fontWeight: '700', marginTop: idx > 0 ? 4 : 0, lineHeight: 20 }}>
              {inner.replace(/<[^>]+>/g, '')}
            </Text>
          );
        }
        if (tag === 'li') {
          return (
            <View key={idx} style={{ flexDirection: 'row', marginTop: 2 }}>
              <Text style={{ color: '#f87171', fontSize: 14.5, marginRight: 6, lineHeight: 22 }}>•</Text>
              <Text style={{ color: textColor, fontSize: 14.5, lineHeight: 22, flex: 1 }}>
                {renderInline(inner, textColor)}
              </Text>
            </View>
          );
        }
        if (tag === 'ul' || tag === 'ol') {
          // Parse inner <li> items
          const liRe = /<li(\s[^>]*)?>([\s\S]*?)<\/li>/gi;
          const items: React.ReactNode[] = [];
          let liMatch: RegExpExecArray | null;
          let liIdx = 0;
          while ((liMatch = liRe.exec(inner)) !== null) {
            const liContent = liMatch[2].trim();
            items.push(
              <View key={liIdx++} style={{ flexDirection: 'row', marginTop: 2 }}>
                <Text style={{ color: '#f87171', fontSize: 14.5, marginRight: 6, lineHeight: 22 }}>
                  {tag === 'ol' ? `${liIdx}.` : '•'}
                </Text>
                <Text style={{ color: textColor, fontSize: 14.5, lineHeight: 22, flex: 1 }}>
                  {renderInline(liContent, textColor)}
                </Text>
              </View>
            );
          }
          return <View key={idx} style={{ marginTop: 4, gap: 2 }}>{items}</View>;
        }
        // Default: paragraph
        if (!inner) return null;
        return (
          <Text key={idx} style={{ color: textColor, fontSize: 14.5, lineHeight: 22 }}>
            {renderInline(inner, textColor)}
          </Text>
        );
      })}
    </View>
  );
};

// ─── Message Bubble ──────────────────────────────────────────────────────────

/** Detect if a string contains HTML tags */
const containsHtml = (s: string) => /<[a-z][\s\S]*>/i.test(s);

const MessageBubble: React.FC<{ msg: LocalMessage }> = ({ msg }) => {
  const isUser = msg.role === 'user';
  const time = new Date(msg.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const { colors } = useTheme();

  if (isUser) {
    return (
      <View style={{ paddingHorizontal: 16, paddingVertical: 5, alignItems: 'flex-end' }}>
        <LinearGradient
          colors={[Semantic.danger, '#dc2626']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ borderRadius: 18, borderBottomRightRadius: 4, maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10 }}
        >
          <Text style={{ color: '#fff', fontSize: 14.5, lineHeight: 21 }}>{msg.content}</Text>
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
          <Path d="M9 9h2v2H9V9zm4 0h2v2h-2V9zm-2 4h2v2h-2v-2z" fill="#fca5a5" />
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
};

// ─── Welcome Card ─────────────────────────────────────────────────────────────

const WelcomeCard: React.FC<{ onSelect: (q: string) => void }> = ({ onSelect }) => {
  const { colors } = useTheme();
  const { strings } = useLanguage();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 32, alignItems: 'center' }}>
      <LinearGradient
        colors={['rgba(239,68,68,0.13)', 'rgba(220,38,38,0.07)']}
        style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}
      >
        <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill={Semantic.danger} opacity="0.4" />
          <Path d="M8 10h8M8 14h5" stroke="#fca5a5" strokeWidth="1.5" strokeLinecap="round" />
        </Svg>
      </LinearGradient>
      <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700', marginBottom: 6 }}>{strings.ai.welcomeTitle}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 28 }}>
        {strings.ai.welcomeSubtitle}
      </Text>
      <View style={{ width: '100%', gap: 10 }}>
        {strings.ai.suggestions.map((q, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => onSelect(q)}
            style={{
              backgroundColor: colors.bgElevated, borderRadius: 12,
              paddingHorizontal: 16, paddingVertical: 12,
              borderWidth: 1, borderColor: 'rgba(239,68,68,0.25)',
              flexDirection: 'row', alignItems: 'center',
            }}
          >
            <Text style={{ color: '#f87171', fontSize: 13, marginRight: 8 }}>✦</Text>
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
        console.error('[AI Chat] init error:', e);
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
      console.error('[AI Chat] send error:', e);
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
          onPress={() => navigation.getParent()?.navigate('AIChatHistory' as never, { activeSessionId: sessionId ?? undefined } as never)}
          style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 }}
        >
          <LinearGradient
          colors={[Semantic.danger, '#dc2626']}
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
            <Path d="M12 5v14m-7-7h14" stroke="#f87171" strokeWidth="2.2" strokeLinecap="round" />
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
            <Text style={{ color: '#fecaca', fontSize: 12, flex: 1 }}>{errorMessage}</Text>
            <TouchableOpacity onPress={handleRefreshSessions}>
              <Text style={{ color: '#fca5a5', fontSize: 12, fontWeight: '700' }}>{strings.common.retry}</Text>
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
              colors={inputText.trim() && !isSending ? [Semantic.danger, '#dc2626'] : [colors.bgElevated, colors.bgElevated]}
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

