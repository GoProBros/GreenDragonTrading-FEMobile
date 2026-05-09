/**
 * useGroupHubData — Loads direct chat sessions + system notifications, wires SignalR
 * realtime updates and surfaces helpers for marking-read state.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import * as chatService from '@/services/rest/chatService';
import notificationHubService from '@/services/notification';
import { useNotifications } from '@/context';
import type { ChatMessageSimpleDto, DirectSessionListItem } from '@/types/chat';

export interface UseGroupHubDataResult {
  directSessions: DirectSessionListItem[];
  notifications: ChatMessageSimpleDto[];
  systemSessionId: number | null;
  readIds: Set<number>;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  reload: () => Promise<void>;
  markRead: (id: number) => void;
  markAllRead: () => void;
  setDirectSessions: React.Dispatch<React.SetStateAction<DirectSessionListItem[]>>;
}

export const useGroupHubData = (): UseGroupHubDataResult => {
  const { setUnreadCount, setUnreadDirectCount } = useNotifications();
  const [directSessions, setDirectSessions] = useState<DirectSessionListItem[]>([]);
  const [notifications, setNotifications] = useState<ChatMessageSimpleDto[]>([]);
  const [systemSessionId, setSystemSessionId] = useState<number | null>(null);
  const [readIds, setReadIds] = useState<Set<number>>(new Set());
  const seenIdsRef = useRef<Set<number>>(new Set());
  const notificationsRef = useRef<ChatMessageSimpleDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep ref in sync so markAllRead always reads the latest notifications
  // without needing notifications as a useCallback dependency.
  notificationsRef.current = notifications;

  const loadAll = useCallback(
    async (refreshing: boolean) => {
      if (refreshing) setIsRefreshing(true);
      else setIsLoading(true);
      setError(null);
      try {
        const [direct, systemResult] = await Promise.all([
          chatService.getDirectSessions().catch(() => [] as DirectSessionListItem[]),
          chatService.getSystemNotifications().catch(() => ({ messages: [], sessionId: null })),
        ]);
        setDirectSessions(direct);
        setUnreadDirectCount(direct.filter((s) => s.hasUnread).length);

        const msgs: ChatMessageSimpleDto[] = systemResult.messages;
        setNotifications(msgs);
        setSystemSessionId(systemResult.sessionId);

        const unread = msgs.filter((m) => m.isUnreadForCurrentUser);
        setUnreadCount(unread.length);

        msgs.forEach((m) => seenIdsRef.current.add(m.id));
      } catch {
        setError('Không thể tải dữ liệu');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [setUnreadCount],
  );

  useFocusEffect(
    useCallback(() => {
      void loadAll(false);
    }, [loadAll]),
  );

  // Realtime: prepend new system notifications.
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
      setNotifications((prev) => [newMsg, ...prev]);
    });
    return unsub;
  }, []);

  // Realtime: update direct session previews.
  // NOTE: badge increment is handled globally by NotificationContext to work across all tabs.
  // This hook only updates session list state (preview text, order, hasUnread flag).
  useEffect(() => {
    const unsub = notificationHubService.onDirectMessage((payload) => {
      setDirectSessions((prev) => {
        const exists = prev.some((s) => s.sessionId === payload.sessionId);
        if (exists) {
          // Update existing session preview and re-sort to bring it to top
          const updated = prev
            .map((s) =>
              s.sessionId === payload.sessionId
                ? {
                    ...s,
                    lastMessageContent: payload.content,
                    lastMessageAt: payload.createdAt,
                    hasUnread: true,
                  }
                : s,
            )
            .sort((a, b) => {
              const ta = a.lastMessageAt ?? a.updatedAt ?? '';
              const tb = b.lastMessageAt ?? b.updatedAt ?? '';
              return tb.localeCompare(ta);
            });
          return updated;
        }
        // New session — fetch from API and prepend at top
        chatService.getDirectSessions().then((sessions) => {
          const newSession = sessions.find((s) => s.sessionId === payload.sessionId);
          if (newSession) {
            setDirectSessions((current) => {
              const alreadyAdded = current.some((s) => s.sessionId === payload.sessionId);
              if (alreadyAdded) return current;
              return [newSession, ...current];
            });
          }
        }).catch(() => undefined);
        return prev;
      });
    });
    return unsub;
  }, [setUnreadDirectCount]);

  const markRead = useCallback(
    (id: number) => {
      setReadIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      if (systemSessionId !== null) {
        chatService.markSessionAsRead(systemSessionId).catch(() => undefined);
      }
    },
    [systemSessionId],
  );

  const markAllRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev);
      notificationsRef.current.forEach((n) => next.add(n.id));
      return next;
    });
    setUnreadCount(0);
    chatService.markAllSessionsAsRead().catch(() => undefined);
  }, [setUnreadCount]);

  return {
    directSessions,
    notifications,
    systemSessionId,
    readIds,
    isLoading,
    isRefreshing,
    error,
    refresh: () => loadAll(true),
    reload: () => loadAll(false),
    markRead,
    markAllRead,
    setDirectSessions,
  };
};
