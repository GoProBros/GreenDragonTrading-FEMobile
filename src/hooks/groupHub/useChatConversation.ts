/**
 * useChatConversation — message state, real-time subscription, and send logic.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { Animated, Keyboard, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '@/context';
import * as chatService from '@/services/rest/chatService';
import notificationHubService from '@/services/notification';
import type { ChatMessageSimpleDto } from '@/types/chat';

interface UseChatConversationParams {
  sessionId: number;
  sessionType: number;
}

export interface UseChatConversationReturn {
  messages: ChatMessageSimpleDto[];
  isLoading: boolean;
  input: string;
  isSending: boolean;
  error: string | null;
  keyboardAnim: Animated.Value;
  setInput: (text: string) => void;
  loadMessages: () => Promise<void>;
  handleSend: () => Promise<void>;
}

export function useChatConversation({ sessionId, sessionType }: UseChatConversationParams): UseChatConversationReturn {
  const { user } = useAuth();
  const isDirect = sessionType === 2;

  const [messages, setMessages] = useState<ChatMessageSimpleDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyboardAnim = useRef(new Animated.Value(0)).current;

  // Android keyboard animation
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      Animated.timing(keyboardAnim, {
        toValue: e.endCoordinates.height,
        duration: 150,
        useNativeDriver: false,
      }).start();
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      Animated.timing(keyboardAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: false,
      }).start();
    });
    return () => { showSub.remove(); hideSub.remove(); };
  }, [keyboardAnim]);

  const loadMessages = useCallback(async () => {
    try {
      setError(null);
      const detail = await chatService.getSessionDetailFull(sessionId);
      if (detail) {
        // Reverse for inverted FlatList (newest first at index 0 = bottom)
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

  // Real-time incoming messages for direct sessions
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

  return {
    messages,
    isLoading,
    input,
    isSending,
    error,
    keyboardAnim,
    setInput,
    loadMessages,
    handleSend,
  };
}
