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
  const pollingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelPollingRef = useRef(false);

  const stopPolling = useCallback(() => {
    cancelPollingRef.current = true;
    if (pollingTimerRef.current) {
      clearTimeout(pollingTimerRef.current);
      pollingTimerRef.current = null;
    }
  }, []);

  // Cancel polling on unmount
  useEffect(() => () => stopPolling(), [stopPolling]);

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
        setErrorMessage(e instanceof Error ? e.message : 'Không thể tải AI Chat. Vui lòng thử lại.');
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

    // Cancel any previous in-flight polling
    stopPolling();

    setInputText('');
    const tempId = Date.now();
    const tempUserMsg: LocalMessage = {
      id: tempId,
      role: 'user',
      content: msg,
      createdAt: new Date().toISOString(),
    };
    const pendingAiId = tempId + 1;
    const pendingAiMsg: LocalMessage = {
      id: pendingAiId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setMessages((prev) => [...prev, tempUserMsg, pendingAiMsg]);
    setIsSending(true);

    /** Replace the pending AI bubble with a real or error message */
    const resolvePending = (content: string) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingAiId
            ? { id: Date.now(), role: 'assistant' as const, content, createdAt: new Date().toISOString() }
            : m,
        ),
      );
      setIsSending(false);
    };

    /**
     * Poll the job endpoint every `intervalMs` until the AI response arrives.
     * Stops on success, error, or unmount.
     */
    const startPolling = (jobId: string, intervalMs = 3000) => {
      cancelPollingRef.current = false;
      const poll = async () => {
        if (cancelPollingRef.current) return;
        try {
          const res = await chatService.pollAiJob(jobId);
          if (cancelPollingRef.current) return;
          // Check both result.aiMessage and root aiMessage for flexibility
          const aiContent = res?.result?.aiMessage?.content ?? res?.aiMessage?.content;
          if (aiContent) {
            resolvePending(aiContent);
          } else {
            pollingTimerRef.current = setTimeout(poll, intervalMs);
          }
        } catch (e) {
          if (!cancelPollingRef.current) {
            if (__DEV__) console.error('[AI Chat] polling error:', e);
            resolvePending('Xin lỗi, tôi chưa thể trả lời lúc này. Vui lòng thử lại sau.');
          }
        }
      };
      pollingTimerRef.current = setTimeout(poll, intervalMs);
    };

    try {
      let currentSessionId = sessionId;

      if (isPendingNew) {
        const sessionTitle = msg.length > 45 ? `${msg.slice(0, 45)}…` : msg;
        const createdSession = await chatService.createSession(sessionTitle);
        if (!createdSession) throw new Error('Không thể tạo hội thoại mới.');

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

      const data = await chatService.sendMessage(currentSessionId, msg);
      if (!data) throw new Error('Không thể gửi tin nhắn.');

      // Replace optimistic user bubble with confirmed server message
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId
            ? {
                id: data.userMessage.id,
                role: 'user' as const,
                content: data.userMessage.content,
                createdAt: data.userMessage.createdAt,
              }
            : m,
        ),
      );

      if (data.accepted && data.jobId) {
        // Async path — keep pending bubble, start polling
        startPolling(data.jobId);
      } else {
        // Sync path — AI response is in result.aiMessage
        resolvePending(data.result?.aiMessage?.content ?? '...');
      }
    } catch (e) {
      if (__DEV__) console.error('[AI Chat] send error:', e);
      // Remove pending bubbles and show error
      setMessages((prev) => {
        const without = prev.filter((m) => m.id !== tempId && m.id !== pendingAiId);
        return [
          ...without,
          {
            id: Date.now() + 1,
            role: 'assistant' as const,
            content: 'Xin lỗi, tôi chưa thể trả lời lúc này. Vui lòng thử lại sau.',
            createdAt: new Date().toISOString(),
          },
        ];
      });
      setIsSending(false);
    }
  }, [inputText, sessionId, isSending, isPendingNew, stopPolling]);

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
