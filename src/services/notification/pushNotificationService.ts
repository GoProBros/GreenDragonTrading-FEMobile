/**
 * pushNotificationService - Local push notification setup & helpers
 * Handles Android channel creation, permission requests, and scheduling local notifications.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import apiService from '@/services/api';
import { Accent } from '@/constants';

// Android notification channel ID
const CHANNEL_ID = 'kf-stock-system';

/**
 * Configure how notifications behave when the app is in foreground.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Create Android notification channel and request permission.
 * Must be called on app startup.
 */
export async function setupPushNotifications(): Promise<void> {
  // Create Android channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Thông báo hệ thống',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: Accent[500],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      showBadge: true,
      sound: 'default',
      enableVibrate: true,
    });
  }

  // Request permission (required on iOS, harmless on Android)
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') {
    if (__DEV__) console.warn('[PushNotification] Permission not granted');
  }
}

/**
 * Send a local system notification that appears in the OS notification tray.
 */
export async function sendLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>,
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: data ?? {},
        color: Accent[500],
        sound: 'default',
        ...(Platform.OS === 'android' && { channelId: CHANNEL_ID }),
      },
      trigger: null, // fire immediately
    });
  } catch (e) {
    if (__DEV__) console.warn('[PushNotification] Failed to schedule notification:', e);
  }
}

/**
 * Set the app badge count (iOS). On Android the badge is managed by the channel.
 */
export async function setBadgeCount(count: number): Promise<void> {
  try {
    await Notifications.setBadgeCountAsync(count);
  } catch {
    // Badge not supported on this device/OS
  }
}

// EAS project ID for Expo push token generation
const EAS_PROJECT_ID = '7d27914c-1d7f-43ab-b830-62869ef4878b';

/**
 * Get the Expo push token for this device and register it with the backend.
 * Must be called after the user is authenticated and permissions are granted.
 * Safe to call on every app launch — backend uses upsert semantics.
 */
export async function registerExpoPushToken(): Promise<void> {
  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId: EAS_PROJECT_ID });
    const expoPushToken = tokenData.data;

    if (__DEV__) console.log('[PushNotification] Expo Push Token:', expoPushToken);

    const res = await apiService.post<void>('/notifications/register-token', { expoPushToken });
    if (!res.isSuccess) {
      if (__DEV__) console.warn('[PushNotification] Failed to register token with backend:', res.message);
    }
  } catch (e) {
    // Non-critical — push delivery just won't work until next login
    if (__DEV__) console.warn('[PushNotification] registerExpoPushToken failed:', e);
  }
}

/**
 * Remove the Expo push token for this device from the backend on logout.
 * Prevents push notifications from being delivered to a signed-out user.
 */
export async function unregisterExpoPushToken(): Promise<void> {
  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId: EAS_PROJECT_ID });
    const expoPushToken = tokenData.data;
    await apiService.post<void>('/notifications/unregister-token', { expoPushToken });
  } catch (e) {
    // Non-critical — token will be overwritten on next login anyway
    if (__DEV__) console.warn('[PushNotification] unregisterExpoPushToken failed:', e);
  }
}
