/**
 * NotificationContext - Global unread system notification count.
 * - Connects to the dedicated NotificationHub (/hubs/notifications) on login.
 * - Listens for ReceiveSystemChatMessage (system notifications & price alerts).
 * - Fetches initial unread count from REST API on login and on app foreground.
 * - GroupHubScreen can also update the count on its own poll.
 */

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setBadgeCount, sendLocalNotification } from '@/services/pushNotificationService';
import { nativeNotificationService } from '@/services/nativeNotificationService';
import notificationHubService from '@/services/notificationHubService';
import { getSystemNotifications } from '@/services/chatService';
import { useAuth } from '@/context/AuthContext';

interface NotificationContextValue {
  unreadCount: number;
  setUnreadCount: (count: number) => void;
  incrementUnread: () => void;
  clearUnread: () => void;
}

const NotificationContext = createContext<NotificationContextValue>({
  unreadCount: 0,
  setUnreadCount: () => {},
  incrementUnread: () => {},
  clearUnread: () => {},
});

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [unreadCount, setUnreadCountState] = useState(0);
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
      void nativeNotificationService.stopService();
      setUnreadCount(0);
      seenIdsRef.current.clear();
      return;
    }

    // Connect to the dedicated notification hub with auth token.
    void notificationHubService.connect();

    // Start native foreground service so notifications arrive even when app is killed.
    void AsyncStorage.getItem('accessToken').then(token => {
      if (token) void nativeNotificationService.startService(token);
    });

    // Fetch unread count from REST API immediately after login.
    const fetchInitial = async () => {
      try {
        const { messages } = await getSystemNotifications();
        const unread = messages.filter(m => m.isUnreadForCurrentUser);
        setUnreadCount(unread.length);
        messages.forEach(m => seenIdsRef.current.add(m.id));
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
            const { messages } = await getSystemNotifications();
            const unread = messages.filter(m => m.isUnreadForCurrentUser);
            setUnreadCount(unread.length);
            messages.forEach(m => seenIdsRef.current.add(m.id));
          } catch {}
        })();
      }
    };

    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, [isAuthenticated, setUnreadCount]);

  // Subscribe to real-time ReceiveSystemChatMessage events from NotificationHub.
  // Fires an OS push notification with sound for each event.
  useEffect(() => {
    const unsub = notificationHubService.onSystemMessage((payload) => {
      const title = payload.source === 'PriceAlert' || payload.messageType === 'Alert'
        ? `Cảnh báo giá${payload.ticker ? ` — ${payload.ticker}` : ''}`
        : 'Thông báo hệ thống';
      const body = payload.content ?? 'Bạn có thông báo mới';
      void sendLocalNotification(title, body, { messageId: payload.messageId, sessionId: payload.sessionId });
      incrementUnread();
    });
    return unsub;
  }, [incrementUnread]);

  return (
    <NotificationContext.Provider value={{ unreadCount, setUnreadCount, incrementUnread, clearUnread }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
