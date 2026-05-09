/**
 * NotificationContext - Global unread system notification count.
 * - Connects to the dedicated NotificationHub (/hubs/notifications) on login.
 * - Listens for ReceiveSystemChatMessage (system notifications & price alerts).
 * - Fetches initial unread count from REST API on login and on app foreground.
 * - GroupHubScreen can also update the count on its own poll.
 */

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { setBadgeCount, registerExpoPushToken, unregisterExpoPushToken } from '@/services/notification';
import notificationHubService from '@/services/notification';
import { getSystemNotifications, markAllSessionsAsRead } from '@/services/rest';
import { getDirectSessions } from '@/services/rest/chatService';
import { useAuth } from '@/context/global/AuthContext';

interface NotificationContextValue {
  unreadCount: number;
  setUnreadCount: (count: number) => void;
  incrementUnread: () => void;
  clearUnread: () => void;
  markAllRead: () => Promise<void>;
  unreadDirectCount: number;
  setUnreadDirectCount: (count: number) => void;
}

const NotificationContext = createContext<NotificationContextValue>({
  unreadCount: 0,
  setUnreadCount: () => {},
  incrementUnread: () => {},
  clearUnread: () => {},
  markAllRead: async () => {},
  unreadDirectCount: 0,
  setUnreadDirectCount: () => {},
});

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [unreadCount, setUnreadCountState] = useState(0);
  const [unreadDirectCount, setUnreadDirectCount] = useState(0);
  const { isAuthenticated } = useAuth();
  const seenIdsRef = useRef<Set<number>>(new Set());

  const setUnreadCount = useCallback((count: number) => {
    setUnreadCountState(count);
    void setBadgeCount(count);
  }, []);

  const incrementUnread = useCallback(() => {
    setUnreadCountState(prev => {
      const next = prev + 1;
      void setBadgeCount(next);
      return next;
    });
  }, []);

  const clearUnread = useCallback(() => {
    setUnreadCountState(0);
    void setBadgeCount(0);
  }, []);

  // Connect/disconnect NotificationHub based on auth state.
  // On login → connect (token attached via accessTokenFactory).
  // On logout → disconnect + reset state.
  useEffect(() => {
    if (!isAuthenticated) {
      void notificationHubService.disconnect();
      void unregisterExpoPushToken();
      setUnreadCount(0);
      setUnreadDirectCount(0);
      seenIdsRef.current.clear();
      return;
    }

    // Foreground realtime: connect SignalR notification hub for instant in-app delivery.
    // When app goes background/killed, OS receives notifications via FCM (Expo Push).
    void notificationHubService.connect();

    // Register the Expo Push token (FCM under the hood) with the backend so it can
    // deliver notifications via FCM when the app is backgrounded or killed.
    void registerExpoPushToken();

    // Fetch unread counts from REST API immediately after login.
    const fetchInitial = async () => {
      try {
        const [{ messages }, directSessions] = await Promise.all([
          getSystemNotifications(),
          getDirectSessions(),
        ]);
        const unread = messages.filter(m => m.isUnreadForCurrentUser);
        setUnreadCount(unread.length);
        messages.forEach(m => seenIdsRef.current.add(m.id));
        setUnreadDirectCount(directSessions.filter(s => s.hasUnread).length);
      } catch {
        // Non-critical — badge just stays at 0
      }
    };
    void fetchInitial();
  }, [isAuthenticated, setUnreadCount]);

  // Refresh unread count each time the app becomes active (background → foreground).
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        void (async () => {
          try {
            const [{ messages }, directSessions] = await Promise.all([
              getSystemNotifications(),
              getDirectSessions(),
            ]);
            const unread = messages.filter(m => m.isUnreadForCurrentUser);
            setUnreadCount(unread.length);
            messages.forEach(m => seenIdsRef.current.add(m.id));
            setUnreadDirectCount(directSessions.filter(s => s.hasUnread).length);
          } catch {}
        })();
      }
    };

    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, [isAuthenticated, setUnreadCount]);

  // Subscribe to real-time ReceiveSystemChatMessage events from NotificationHub.
  // FCM already delivers the OS notification — only update in-app unread badge here.
  useEffect(() => {
    const unsub = notificationHubService.onSystemMessage((_payload) => {
      // FCM already delivers the OS notification (foreground + background + killed).
      // Only update the in-app unread badge here to avoid duplicates.
      incrementUnread();
    });
    return unsub;
  }, [incrementUnread]);

  // Subscribe to real-time ReceiveDirectMessage events from NotificationHub.
  // This runs globally so the bottom tab badge updates even when GroupHub tab is not mounted.
  useEffect(() => {
    const unsub = notificationHubService.onDirectMessage((_payload) => {
      setUnreadDirectCount((prev) => prev + 1);
    });
    return unsub;
  }, []);

  const markAllRead = useCallback(async () => {
    clearUnread();
    try { await markAllSessionsAsRead(); } catch { /* non-critical */ }
  }, [clearUnread]);

  return (
    <NotificationContext.Provider value={{ unreadCount, setUnreadCount, incrementUnread, clearUnread, markAllRead, unreadDirectCount, setUnreadDirectCount }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
