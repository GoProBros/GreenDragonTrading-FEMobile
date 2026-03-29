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
  Modal,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import * as chatService from '@/services/chatService';
import type { LocalMessage, ChatSessionListItem } from '@/types/chat';

// ─── Typing Indicator ────────────────────────────────────────────────────────

const TypingIndicator: React.FC = () => {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];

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
        backgroundColor: '#1e1e2e', borderWidth: 1, borderColor: '#7c3aed44',
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
      }}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="#7c3aed" opacity="0.3" />
          <Path d="M9 9h2v2H9V9zm4 0h2v2h-2V9zm-2 4h2v2h-2v-2z" fill="#a78bfa" />
        </Svg>
      </View>
      <View style={{
        backgroundColor: '#1e1e2e', borderRadius: 16, borderTopLeftRadius: 4,
        paddingHorizontal: 14, paddingVertical: 12,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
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
        <Text style={{ color: '#4b5563', fontSize: 11, marginTop: 4 }}>{time}</Text>
      </View>
    );
  }

  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 5, flexDirection: 'row', alignItems: 'flex-end' }}>
      <View style={{
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: '#1e1e2e', borderWidth: 1, borderColor: '#7c3aed44',
        alignItems: 'center', justifyContent: 'center', marginRight: 10, flexShrink: 0, marginBottom: 20,
      }}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="#7c3aed" opacity="0.3" />
          <Path d="M9 9h2v2H9V9zm4 0h2v2h-2V9zm-2 4h2v2h-2v-2z" fill="#a78bfa" />
        </Svg>
      </View>
      <View style={{ maxWidth: '78%' }}>
        <View style={{
          backgroundColor: '#1e1e2e', borderRadius: 18, borderTopLeftRadius: 4,
          paddingHorizontal: 14, paddingVertical: 10,
          borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
        }}>
          <Text style={{ color: '#e5e7eb', fontSize: 14.5, lineHeight: 22 }}>{msg.content}</Text>
        </View>
        <Text style={{ color: '#4b5563', fontSize: 11, marginTop: 4, marginLeft: 2 }}>{time}</Text>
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

const WelcomeCard: React.FC<{ onSelect: (q: string) => void }> = ({ onSelect }) => (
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
    <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 6 }}>Xin chào!</Text>
    <Text style={{ color: '#9ca3af', fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 28 }}>
      Tôi là trợ lý AI phân tích chứng khoán. Hãy hỏi tôi bất cứ điều gì về thị trường!
    </Text>
    <View style={{ width: '100%', gap: 10 }}>
      {SUGGESTED.map((q, i) => (
        <TouchableOpacity
          key={i}
          onPress={() => onSelect(q)}
          style={{
            backgroundColor: '#1e1e2e', borderRadius: 12,
            paddingHorizontal: 16, paddingVertical: 12,
            borderWidth: 1, borderColor: 'rgba(124,58,237,0.25)',
            flexDirection: 'row', alignItems: 'center',
          }}
        >
          <Text style={{ color: '#a78bfa', fontSize: 13, marginRight: 8 }}>✦</Text>
          <Text style={{ color: '#d1d5db', fontSize: 14, flex: 1 }}>{q}</Text>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Path d="M9 18l6-6-6-6" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

// ─── Sessions History Modal ───────────────────────────────────────────────────

const SessionsModal: React.FC<{
  visible: boolean;
  sessions: ChatSessionListItem[];
  activeId: number | null;
  onSelect: (id: number) => void;
  onClose: () => void;
}> = ({ visible, sessions, activeId, onSelect, onClose }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <TouchableOpacity
      activeOpacity={1}
      onPress={onClose}
      style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }}
    >
      <TouchableOpacity activeOpacity={1} onPress={() => {}}>
        <View style={{
          backgroundColor: '#141420', borderTopLeftRadius: 24, borderTopRightRadius: 24,
          paddingTop: 12, paddingBottom: 32, maxHeight: 480,
        }}>
          {/* Handle bar */}
          <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: '#ffffff22', alignSelf: 'center', marginBottom: 16 }} />
          <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700', paddingHorizontal: 20, marginBottom: 12 }}>
            Lịch sử hội thoại
          </Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {sessions.length === 0 ? (
              <Text style={{ color: '#6b7280', textAlign: 'center', paddingVertical: 24, fontSize: 14 }}>
                Chưa có hội thoại nào
              </Text>
            ) : (
              sessions.map(s => {
                const isActive = s.id === activeId;
                const updatedAt = new Date(s.updatedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: '2-digit' });
                return (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => onSelect(s.id)}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      paddingHorizontal: 20, paddingVertical: 14,
                      backgroundColor: isActive ? 'rgba(124,58,237,0.12)' : 'transparent',
                      borderLeftWidth: isActive ? 3 : 0,
                      borderLeftColor: '#7c3aed',
                    }}
                  >
                    <View style={{
                      width: 36, height: 36, borderRadius: 18,
                      backgroundColor: isActive ? '#7c3aed33' : '#1e1e2e',
                      borderWidth: 1, borderColor: isActive ? '#7c3aed55' : '#ffffff11',
                      alignItems: 'center', justifyContent: 'center', marginRight: 12,
                    }}>
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                        <Path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"
                          fill={isActive ? '#a78bfa' : '#4b5563'} />
                      </Svg>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        numberOfLines={1}
                        style={{ color: isActive ? '#e9d5ff' : '#d1d5db', fontSize: 14, fontWeight: isActive ? '600' : '400' }}
                      >
                        {s.title || 'Hội thoại AI'}
                      </Text>
                      <Text style={{ color: '#4b5563', fontSize: 11, marginTop: 2 }}>{updatedAt}</Text>
                    </View>
                    {isActive && (
                      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                        <Path d="M5 12l5 5L20 7" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      </Svg>
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </TouchableOpacity>
  </Modal>
);

// ─── Main Screen ──────────────────────────────────────────────────────────────

export const AIScreen: React.FC = () => {
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [sessions, setSessions] = useState<ChatSessionListItem[]>([]);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const loadSession = async (sid: number) => {
    const msgs = await chatService.getSessionDetail(sid);
    setSessionId(sid);
    setMessages(msgs);
  };

  // Load sessions on mount
  useEffect(() => {
    (async () => {
      setIsLoading(true);
      try {
        const list = await chatService.getAiSessions();
        setSessions(list);
        if (list.length > 0) {
          await loadSession(list[0].id);
        } else {
          const session = await chatService.createSession();
          if (session) {
            setSessionId(session.id);
            setSessions([{ id: session.id, title: session.title, sessionType: 0, participantCount: 1, creatorName: null, createdBy: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }]);
          }
        }
      } catch (e) {
        console.error('[AI Chat] init error:', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [messages, isSending]);

  const handleNewChat = async () => {
    setIsLoading(true);
    try {
      const session = await chatService.createSession();
      if (session) {
        const newItem: ChatSessionListItem = {
          id: session.id, title: session.title, sessionType: 0,
          participantCount: 1, creatorName: null, createdBy: null,
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        };
        setSessions(prev => [newItem, ...prev]);
        setSessionId(session.id);
        setMessages([]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSession = async (sid: number) => {
    setShowHistory(false);
    if (sid === sessionId) return;
    setIsLoading(true);
    try {
      await loadSession(sid);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = useCallback(async (text?: string) => {
    const msg = (text ?? inputText).trim();
    if (!msg || !sessionId || isSending) return;

    setInputText('');
    const tempId = Date.now();
    const tempUserMsg: LocalMessage = { id: tempId, role: 'user', content: msg, createdAt: new Date().toISOString() };
    setMessages(prev => [...prev, tempUserMsg]);
    setIsSending(true);

    try {
      const result = await chatService.sendMessage(sessionId, msg);
      if (result) {
        setMessages(prev => {
          const without = prev.filter(m => m.id !== tempId);
          return [...without, result.userMsg, result.aiMsg];
        });
      }
    } catch (e) {
      console.error('[AI Chat] send error:', e);
      setMessages(prev => prev.filter(m => m.id !== tempId));
    } finally {
      setIsSending(false);
    }
  }, [inputText, sessionId, isSending]);

  const renderItem = useCallback(({ item }: { item: LocalMessage }) => (
    <MessageBubble msg={item} />
  ), []);

  const activeTitle = sessions.find(s => s.id === sessionId)?.title || 'AI Assistant';

  return (
    <View style={{ flex: 1, backgroundColor: '#0d0d0d' }}>
      <StatusBar barStyle="light-content" backgroundColor="#0d0d0d" translucent={false} />

      {/* ── Header ── */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12,
        borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
        backgroundColor: '#0d0d0d',
      }}>
        {/* Left: avatar + title */}
        <TouchableOpacity
          onPress={() => setShowHistory(true)}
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
              <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700', marginRight: 4 }} numberOfLines={1}>
                {activeTitle}
              </Text>
              <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
                <Path d="M6 9l6 6 6-6" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
            <Text style={{ color: '#6b7280', fontSize: 11 }}>
              {sessions.length > 0 ? `${sessions.length} hội thoại` : 'Trợ lý phân tích chứng khoán'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* New Chat button */}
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
      </View>

      {/* ── Messages ── */}
      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#7c3aed" />
          <Text style={{ color: '#6b7280', marginTop: 12, fontSize: 14 }}>Đang tải...</Text>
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
        />
      )}

      {/* ── Input Bar ── */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <View style={{
          flexDirection: 'row', alignItems: 'flex-end',
          paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12,
          borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)',
          backgroundColor: '#0d0d0d',
          gap: 8,
        }}>
          <View style={{
            flex: 1,
            backgroundColor: '#1a1a2a',
            borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10,
            borderWidth: 1,
            borderColor: inputText.length > 0 ? 'rgba(124,58,237,0.5)' : 'rgba(255,255,255,0.08)',
            minHeight: 44, maxHeight: 120,
            justifyContent: 'center',
          }}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Hỏi về thị trường chứng khoán..."
              placeholderTextColor="#4b5563"
              style={{ color: '#f9fafb', fontSize: 15, lineHeight: 22, padding: 0 }}
              multiline
              editable={!isSending && !isLoading}
              returnKeyType="send"
              onSubmitEditing={() => handleSend()}
              blurOnSubmit={false}
            />
          </View>
          <TouchableOpacity
            onPress={() => handleSend()}
            disabled={!inputText.trim() || isSending || isLoading || !sessionId}
            style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden' }}
          >
            <LinearGradient
              colors={inputText.trim() && !isSending ? ['#7c3aed', '#ec4899'] : ['#2a2a3a', '#2a2a3a']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                  stroke={inputText.trim() && !isSending ? 'white' : '#4b5563'}
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* ── Sessions History Modal ── */}
      <SessionsModal
        visible={showHistory}
        sessions={sessions}
        activeId={sessionId}
        onSelect={handleSelectSession}
        onClose={() => setShowHistory(false)}
      />
    </View>
  );
};

