/**
 * useAIChatSession — Encapsulates all session state and logic for AIScreen.
 *
 * Responsibilities:
 *  - Load sessions on mount + sync on focus (via returned callbacks)
 *  - Manage sessionId, messages, loading/sending states
 *  - handleSend, handleNewChat, handleRefreshSessions
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import * as chatService from '@/services/rest/chatService';
import type { LocalMessage, ChatSessionListItem } from '@/types/chat';
import { useLanguage } from '@/context';

export interface UseAIChatSessionReturn {
  sessionId: number | null;
  sessions: ChatSessionListItem[];
  messages: LocalMessage[];
  inputText: string;
  setInputText: (text: string) => void;
  isLoading: boolean;
  isRefreshing: boolean;
  isSending: boolean;
  isPendingNew: boolean;
  errorMessage: string | null;
  hasHydratedOnce: boolean;
  hydrateSessions: () => Promise<void>;
  syncOnFocus: () => Promise<void>;
  handleRefreshSessions: () => Promise<void>;
  handleNewChat: () => Promise<void>;
  handleSend: (text?: string) => Promise<void>;
}

export function useAIChatSession(): UseAIChatSessionReturn {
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
        ? list.find((s) => s.id === preferredSessionId)
        : null;
      const latestSession = [...list].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )[0];
      const nextSessionId = preferredSession?.id ?? latestSession.id;
      await loadSession(nextSessionId);
      return;
    }

    setSessionId(null);
    setIsPendingNew(true);
    setMessages([]);
    await chatService.setPreferredAiSessionId(null);
  }, []);

  // Load on mount
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        await hydrateSessions();
      } catch (e) {
        if (!mounted) return;
        if (__DEV__) console.error('[AI Chat] init error:', e);
        setErrorMessage(e instanceof Error ? e.message : strings.ai.cannotLoad);
      } finally {
        if (mounted) {
          hasHydratedOnceRef.current = true;
          setIsLoading(false);
        }
      }
    };
    void init();
    return () => { mounted = false; };
  }, [hydrateSessions]);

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

  const syncOnFocus = useCallback(async () => {
    const preferredSessionId = await chatService.getPreferredAiSessionId();
    if (!preferredSessionId || preferredSessionId === sessionId) return;

    setIsLoading(true);
    setErrorMessage(null);
    try {
      await hydrateSessions();
    } catch (error) {
      if (__DEV__) console.error('[AI Chat] focus sync error:', error);
      setErrorMessage(error instanceof Error ? error.message : 'Không thể đồng bộ lịch sử hội thoại.');
    } finally {
      setIsLoading(false);
    }
  }, [hydrateSessions, sessionId]);

  const handleNewChat = useCallback(async () => {
    setSessionId(null);
    setMessages([]);
    setIsPendingNew(true);
    setErrorMessage(null);
    await chatService.setPreferredAiSessionId(null);
  }, []);

  const handleSend = useCallback(async (text?: string) => {
    const msg = (text ?? inputText).trim();
    if (!msg || isSending) return;
    if (!sessionId && !isPendingNew) return;

    setInputText('');
    const tempId = Date.now();
    const tempUserMsg: LocalMessage = {
      id: tempId,
      role: 'user',
      content: msg,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setIsSending(true);

    try {
      let currentSessionId = sessionId;

      if (isPendingNew) {
        const sessionTitle = msg.length > 45 ? `${msg.slice(0, 45)}…` : msg;
        const createdSession = await chatService.createSession(sessionTitle);
        if (!createdSession) throw new Error(strings.ai.cannotCreate);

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

      if (!currentSessionId) throw new Error('Không tìm thấy hội thoại để gửi tin nhắn.');

      const result = await chatService.sendMessage(currentSessionId, msg);
      if (result) {
        setMessages((prev) => {
          const without = prev.filter((m) => m.id !== tempId);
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
      setMessages((prev) => {
        const without = prev.filter((m) => m.id !== tempId);
        return [...without, fallbackAiMsg];
      });
    } finally {
      setIsSending(false);
    }
  }, [inputText, sessionId, isSending, isPendingNew, strings.ai]);

  return {
    sessionId,
    sessions,
    messages,
    inputText,
    setInputText,
    isLoading,
    isRefreshing,
    isSending,
    isPendingNew,
    errorMessage,
    hasHydratedOnce: hasHydratedOnceRef.current,
    hydrateSessions,
    syncOnFocus,
    handleRefreshSessions,
    handleNewChat,
    handleSend,
  };
}
