/**
 * marketDataConnection — pure factory for creating the SignalR HubConnection.
 */

import * as SignalR from '@microsoft/signalr';
import { RECONNECT_DELAY_MS, SIGNALR_CONNECT_DELAY_MS } from '@/constants';

export function buildHubConnection(
  hubUrl: string,
  tokenFactory: () => Promise<string>,
): SignalR.HubConnection {
  return new SignalR.HubConnectionBuilder()
    .withUrl(hubUrl, {
      skipNegotiation: true,
      transport: SignalR.HttpTransportType.WebSockets,
      accessTokenFactory: tokenFactory,
    })
    .withAutomaticReconnect({
      nextRetryDelayInMilliseconds: (retryContext) => {
        if (retryContext.previousRetryCount === 0) return 0;
        if (retryContext.previousRetryCount === 1) return 2000;
        if (retryContext.previousRetryCount === 2) return 10000;
        if (retryContext.previousRetryCount === 3) return 30000;
        return 60000;
      },
    })
    .configureLogging(SignalR.LogLevel.Information)
    .build();
}

export function isConnectionClosedError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes('invocation canceled due to the underlying connection being closed') ||
    msg.includes('cannot send data if the connection is not in the') ||
    msg.includes('connection disconnected with error')
  );
}

export async function waitForConnected(
  connection: SignalR.HubConnection,
  timeoutMs = 12000,
): Promise<boolean> {
  const start = Date.now();
  while (true) {
    if (connection.state === SignalR.HubConnectionState.Connected) return true;
    if (connection.state === SignalR.HubConnectionState.Disconnected) return false;
    if (Date.now() - start >= timeoutMs) return false;
    await new Promise(r => setTimeout(r, SIGNALR_CONNECT_DELAY_MS));
  }
}

export { RECONNECT_DELAY_MS };
