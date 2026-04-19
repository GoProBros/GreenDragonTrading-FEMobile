/**
 * NotificationHub Service
 * Manages the dedicated SignalR connection to /hubs/notifications.
 * This hub requires JWT authentication and delivers user-specific events.
 */

import * as SignalR from '@microsoft/signalr';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EXPO_PUBLIC_API_URL } from '@env';
import { RECONNECT_DELAY_MS } from '@/constants';

const NOTIFICATION_HUB_URL = `${EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro'}/hubs/notifications`;

/** Payload of the ReceiveSystemChatMessage SignalR event (matches SystemChatMessageSignalREventDto). */
export interface SystemChatMessagePayload {
  sessionId: number;
  messageId: number;
  /** E.g. "SystemNotification", "Alert" */
  messageType: string;
  /** E.g. "SystemNotification", "PriceAlert" */
  source: string;
  content: string;
  createdAt: string;
  alertId?: number | null;
  ticker?: string | null;
}

/** Payload of the ReceiveDirectMessage SignalR event (matches DirectMessageSignalREventDto). */
export interface DirectMessagePayload {
  sessionId: number;
  messageId: number;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

type SystemMessageCallback = (payload: SystemChatMessagePayload) => void;
type DirectMessageCallback = (payload: DirectMessagePayload) => void;

class NotificationHubService {
  private connection: SignalR.HubConnection | null = null;
  private connectPromise: Promise<void> | null = null;
  private isManuallyDisconnected = false;
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 5;

  private systemMessageCallbacks: Set<SystemMessageCallback> = new Set();
  private directMessageCallbacks: Set<DirectMessageCallback> = new Set();

  // ─── Connection Management ───────────────────────────────────────────────────

  async connect(): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) return;
    if (this.connectPromise) { await this.connectPromise; return; }

    this.connectPromise = this.connectInternal();
    try {
      await this.connectPromise;
    } finally {
      this.connectPromise = null;
    }
  }

  private async connectInternal(): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) return;

    this.isManuallyDisconnected = false;

    try {
      if (!this.connection) {
        this.connection = new SignalR.HubConnectionBuilder()
          .withUrl(NOTIFICATION_HUB_URL, {
            // Allow SignalR to negotiate transport (WebSockets → SSE → LongPolling).
            // skipNegotiation + WebSockets-only was causing hard failures when the
            // server needs a connectionId generated via the negotiate endpoint.
            transport: SignalR.HttpTransportType.WebSockets | SignalR.HttpTransportType.LongPolling,
            accessTokenFactory: async () => {
              try {
                return (await AsyncStorage.getItem('accessToken')) ?? '';
              } catch {
                return '';
              }
            },
          })
          .withAutomaticReconnect({
            nextRetryDelayInMilliseconds: (ctx) => {
              if (ctx.previousRetryCount === 0) return 0;
              if (ctx.previousRetryCount === 1) return 2000;
              if (ctx.previousRetryCount === 2) return 10000;
              if (ctx.previousRetryCount === 3) return 30000;
              return 60000;
            },
          })
          .configureLogging(SignalR.LogLevel.None)
          .build();

        // Server pushes ReceiveSystemChatMessage for system notifications and price alerts.
        this.connection.on('ReceiveSystemChatMessage', (rawData: Record<string, unknown>) => {
          if (!rawData || typeof rawData !== 'object') return;
          const toCamel = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
          const payload: Record<string, unknown> = {};
          Object.keys(rawData).forEach(k => { payload[toCamel(k)] = rawData[k]; });
          this.systemMessageCallbacks.forEach(cb => {
            try { cb(payload as unknown as SystemChatMessagePayload); } catch {}
          });
        });

        // Server pushes ReceiveDirectMessage when another user sends a direct message.
        this.connection.on('ReceiveDirectMessage', (rawData: Record<string, unknown>) => {
          if (!rawData || typeof rawData !== 'object') return;
          const toCamel = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
          const payload: Record<string, unknown> = {};
          Object.keys(rawData).forEach(k => { payload[toCamel(k)] = rawData[k]; });
          this.directMessageCallbacks.forEach(cb => {
            try { cb(payload as unknown as DirectMessagePayload); } catch {}
          });
        });

        this.connection.onreconnecting(() => {
          if (__DEV__) console.log('[NotificationHub] reconnecting…');
          this.reconnectAttempts++;
        });

        this.connection.onreconnected(() => {
          if (__DEV__) console.log('[NotificationHub] reconnected');
          this.reconnectAttempts = 0;
        });

        this.connection.onclose((err) => {
          if (__DEV__) console.log('[NotificationHub] closed:', err?.message);
          if (!this.isManuallyDisconnected && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            setTimeout(() => { void this.connect(); }, RECONNECT_DELAY_MS);
          }
        });
      }

      if (this.connection.state === SignalR.HubConnectionState.Disconnected) {
        await this.connection.start();
        if (__DEV__) console.log('[NotificationHub] connected');
      }

      this.reconnectAttempts = 0;
    } catch (err) {
      if (__DEV__) console.warn('[NotificationHub] connect failed:', err instanceof Error ? err.message : err);
      this.notifySystemMessageCallbacks_cleanup();
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        setTimeout(() => { void this.connect(); }, RECONNECT_DELAY_MS);
      }
    }
  }

  // Placeholder — no action needed on connect failure for callbacks
  private notifySystemMessageCallbacks_cleanup(): void {}

  async disconnect(): Promise<void> {
    this.isManuallyDisconnected = true;
    this.reconnectAttempts = 0;
    if (this.connection) {
      try { await this.connection.stop(); } catch {}
      this.connection = null;
      if (__DEV__) console.log('[NotificationHub] disconnected');
    }
  }

  getConnectionState(): SignalR.HubConnectionState {
    return this.connection?.state ?? SignalR.HubConnectionState.Disconnected;
  }

  /**
   * Called by api.ts after a token refresh so the hub reconnects immediately
   * with the new token rather than waiting for the 5-second retry cycle.
   */
  reconnectAfterTokenRefresh(): void {
    if (this.isManuallyDisconnected) return;
    if (this.connection?.state === SignalR.HubConnectionState.Connected) return;
    // Reset attempt counter so we don't exhaust the retry budget.
    this.reconnectAttempts = 0;
    void this.connect();
  }

  // ─── Subscriptions ───────────────────────────────────────────────────────────

  /**
   * Register a callback for ReceiveSystemChatMessage events (system notifications & price alerts).
   * Returns an unsubscribe function.
   */
  onSystemMessage(callback: SystemMessageCallback): () => void {
    this.systemMessageCallbacks.add(callback);
    return () => { this.systemMessageCallbacks.delete(callback); };
  }

  /**
   * Register a callback for ReceiveDirectMessage events.
   * Fires when another user sends a direct message to the current user.
   * Returns an unsubscribe function.
   */
  onDirectMessage(callback: DirectMessageCallback): () => void {
    this.directMessageCallbacks.add(callback);
    return () => { this.directMessageCallbacks.delete(callback); };
  }
}

export default new NotificationHubService();
