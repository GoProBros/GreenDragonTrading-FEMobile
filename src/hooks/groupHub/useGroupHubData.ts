/**
 * useGroupHubData — Loads direct chat sessions + system notifications, wires SignalR
 * realtime updates and surfaces helpers for marking-read state.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import * as chatService from '@/services/rest/chatService';
import notificationHubService, { sendLocalNotification } from '@/services/notification';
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
  setDirectSessions: React.Dispatch<React.SetStateAction<DirectSessionListItem[]>>;
}

export const useGroupHubData = (): UseGroupHubDataResult => {
  const { setUnreadCount } = useNotifications();
  const [directSessions, setDirectSessions] = useState<DirectSessionListItem[]>([]);
  const [notifications, setNotifications] = useState<ChatMessageSimpleDto[]>([]);
  const [systemSessionId, setSystemSessionId] = useState<number | null>(null);
  const [readIds, setReadIds] = useState<Set<number>>(new Set());
  const seenIdsRef = useRef<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

        const msgs: ChatMessageSimpleDto[] = systemResult.messages;
        setNotifications(msgs);
        setSystemSessionId(systemResult.sessionId);

        const unread = msgs.filter((m) => m.isUnreadForCurrentUser);
        setUnreadCount(unread.length);

        const newUnread = unread.filter((m) => !seenIdsRef.current.has(m.id));
        if (newUnread.length > 0 && seenIdsRef.current.size > 0) {
          const first = newUnread[0];
          const firstLine = first.content.split('\n')[0] ?? '';
          await sendLocalNotification(
            'Thông báo hệ thống',
            newUnread.length === 1 ? firstLine : `${newUnread.length} thông báo mới`,
          );
        }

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
  useEffect(() => {
    const unsub = notificationHubService.onDirectMessage((payload) => {
      setDirectSessions((prev) =>
        prev.map((s) =>
          s.sessionId === payload.sessionId
            ? {
                ...s,
                lastMessageContent: payload.content,
                lastMessageAt: payload.createdAt,
                hasUnread: true,
              }
            : s,
        ),
      );
    });
    return unsub;
  }, []);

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
    setDirectSessions,
  };
};
