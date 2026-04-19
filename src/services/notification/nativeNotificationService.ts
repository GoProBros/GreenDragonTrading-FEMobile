/**
 * nativeNotificationService — JS wrapper for the KafiNotificationService native module.
 * Controls the Android foreground service that polls for notifications when app is killed.
 * iOS: all methods are no-ops (no foreground service needed on iOS).
 */

import { NativeModules, Platform } from 'react-native';

const { KafiNotificationService } = NativeModules;

const isSupported = Platform.OS === 'android' && !!KafiNotificationService;

export const nativeNotificationService = {
  /**
   * Start the notification foreground service with the user's JWT access token.
   * The service polls every 30s for new system notifications even when app is killed.
   * Call this immediately after login.
   */
  startService: async (accessToken: string): Promise<void> => {
    if (!isSupported) return;
    try {
      await KafiNotificationService.startService(accessToken);
    } catch (e) {
      if (__DEV__) console.warn('[NativeNotification] startService failed:', e);
    }
  },

  /**
   * Stop the foreground service and clear the stored token.
   * Call this when the user logs out.
   */
  stopService: async (): Promise<void> => {
    if (!isSupported) return;
    try {
      await KafiNotificationService.stopService();
    } catch (e) {
      if (__DEV__) console.warn('[NativeNotification] stopService failed:', e);
    }
  },

  /**
   * Update the stored access token without restarting the service.
   * Call this after a successful token refresh.
   */
  updateToken: async (accessToken: string): Promise<void> => {
    if (!isSupported) return;
    try {
      await KafiNotificationService.updateToken(accessToken);
    } catch (e) {
      if (__DEV__) console.warn('[NativeNotification] updateToken failed:', e);
    }
  },
};
