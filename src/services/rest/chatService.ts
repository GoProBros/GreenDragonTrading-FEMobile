import apiService from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  ChatSessionListItem,
  ChatSessionDetail,
  SendMessageResponse,
  CreateSessionResponse,
  LocalMessage,
  ChatMessageDto,
  ChatMessageSimpleDto,
  DirectSessionListItem,
  DirectChatSession,
  DirectMessage,
  SessionDetailFull,
} from '@/types/chat';

const AI_SESSION_TYPE_VALUES = [1, '1', 'AI', 'Ai', 'ai'];
const PREFERRED_AI_SESSION_KEY = 'preferred_ai_session_id';

function isAiSession(item: ChatSessionListItem): boolean {
  return AI_SESSION_TYPE_VALUES.includes(item.sessionType as never);
}

function toLocalFromSimple(msg: ChatMessageSimpleDto): LocalMessage {
  return {
    id: msg.id,
    role: msg.role === 'user' ? 'user' : 'assistant',
    content: msg.content,
    createdAt: msg.createdAt,
  };
}

function toLocalFromDto(msg: ChatMessageDto, fallbackRole: 'user' | 'assistant'): LocalMessage {
  return {
    id: msg.id,
    role: msg.senderId === null ? 'assistant' : 'user',
    content: msg.content,
    createdAt: msg.createdAt,
  };
}

/** GET /chat/sessions â€” returns only AI-type sessions */
export async function getAiSessions(): Promise<ChatSessionListItem[]> {
  const res = await apiService.get<ChatSessionListItem[]>('/chat/sessions');
  if (!res.isSuccess) {
    // 401 = token expired/invalid. The auth system handles redirect to login;
    // return empty list silently so the AI screen doesn't show an error banner.
    if (res.message?.includes('401')) return [];
    throw new Error(res.message || 'KhÃ´ng thá»ƒ táº£i danh sÃ¡ch há»™i thoáº¡i AI');
  }
  const all = res.data ?? [];
  return all.filter(isAiSession);
}

/** POST /chat/sessions â€” create a new AI chat session */
export async function createSession(title?: string): Promise<CreateSessionResponse | null> {
  const res = await apiService.post<CreateSessionResponse>('/chat/sessions', { title: title ?? null });
  if (!res.isSuccess) {
    throw new Error(res.message || 'KhÃ´ng thá»ƒ táº¡o há»™i thoáº¡i má»›i');
  }
  return res.data ?? null;
}

/** GET /chat/sessions/{id} â€” load session messages */
export async function getSessionDetail(sessionId: number): Promise<LocalMessage[]> {
  const res = await apiService.get<ChatSessionDetail>(`/chat/sessions/${sessionId}`);
  if (!res.isSuccess) {
    throw new Error(res.message || 'KhÃ´ng thá»ƒ táº£i chi tiáº¿t há»™i thoáº¡i');
  }
  const detail = res.data;
  if (!detail) return [];
  return detail.messages.map(toLocalFromSimple);
}

/** POST /chat/sessions/{id}/messages — send user message, receive AI reply or async job */
export async function sendMessage(
  sessionId: number,
  message: string,
): Promise<SendMessageResponse | null> {
  const res = await apiService.post<SendMessageResponse>(
    `/chat/sessions/${sessionId}/messages`,
    { message },
  );
  if (!res.isSuccess) {
    throw new Error(res.message || 'Không thể gửi tin nhắn đến AI');
  }
  return res.data ?? null;
}

/** GET /chat/jobs/{jobId} — poll async AI job status */
export async function pollAiJob(jobId: string): Promise<{
  status?: string;
  accepted?: boolean;
  result?: { aiMessage?: ChatMessageDto | null } | null;
  aiMessage?: ChatMessageDto | null;
} | null> {
  const res = await apiService.get<{
    jobId?: string;
    status?: string;
    accepted?: boolean;
    result?: { aiMessage?: ChatMessageDto | null } | null;
    aiMessage?: ChatMessageDto | null;
  }>(`/chat/jobs/${jobId}`);
  if (!res.isSuccess) {
    throw new Error(res.message || 'Không thể kiểm tra trạng thái AI');
  }
  return res.data ?? null;
}

export async function setPreferredAiSessionId(sessionId: number | null): Promise<void> {
  if (sessionId === null) {
    await AsyncStorage.removeItem(PREFERRED_AI_SESSION_KEY);
    return;
  }

  await AsyncStorage.setItem(PREFERRED_AI_SESSION_KEY, String(sessionId));
}

export async function getPreferredAiSessionId(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(PREFERRED_AI_SESSION_KEY);
  if (!raw) return null;

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

// â”€â”€â”€ Direct & System Chat â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const SYSTEM_SESSION_TYPE_VALUES = [0, '0', 'System', 'system'];

/** GET /chat/direct â€” list all direct (1-1) sessions */
export async function getDirectSessions(): Promise<DirectSessionListItem[]> {
  const res = await apiService.get<DirectSessionListItem[]>('/chat/direct');
  if (!res.isSuccess) throw new Error(res.message || 'KhÃ´ng thá»ƒ táº£i tin nháº¯n');
  return res.data ?? [];
}

/** POST /chat/direct â€” get or create a direct session by phone/email */
export async function getOrCreateDirectSession(
  phoneOrEmail: string,
): Promise<DirectChatSession | null> {
  const res = await apiService.post<DirectChatSession>('/chat/direct', { phoneOrEmail });
  if (!res.isSuccess) throw new Error(res.message || 'KhÃ´ng tÃ¬m Ä‘Æ°á»£c ngÆ°á»i dÃ¹ng');
  return res.data ?? null;
}

/** GET /chat/sessions/{id} â€” full session detail (AI, Direct, or System) */
export async function getSessionDetailFull(
  sessionId: number,
): Promise<SessionDetailFull | null> {
  const res = await apiService.get<SessionDetailFull>(`/chat/sessions/${sessionId}`);
  if (!res.isSuccess) throw new Error(res.message || 'KhÃ´ng thá»ƒ táº£i cuá»™c trÃ² chuyá»‡n');
  return res.data ?? null;
}

/** POST /chat/sessions/{id}/direct-messages â€” send a direct message */
export async function sendDirectMessage(
  sessionId: number,
  content: string,
): Promise<DirectMessage | null> {
  const res = await apiService.post<DirectMessage>(
    `/chat/sessions/${sessionId}/direct-messages`,
    { content },
  );
  if (!res.isSuccess) throw new Error(res.message || 'KhÃ´ng thá»ƒ gá»­i tin nháº¯n');
  return res.data ?? null;
}

/** PATCH /chat/sessions/{id}/read â€” mark session as read (fire-and-forget) */
export async function markSessionAsRead(sessionId: number): Promise<void> {
  await apiService.patch(`/chat/sessions/${sessionId}/read`, {});
}
/** PATCH /chat/sessions/read-all — mark ALL sessions as read for current user */
export async function markAllSessionsAsRead(): Promise<void> {
  await apiService.patch('/chat/sessions/read-all', {});
}
/** GET /chat/sessions â€” returns only System-type sessions */
export async function getSystemSessions(): Promise<ChatSessionListItem[]> {
  const res = await apiService.get<ChatSessionListItem[]>('/chat/sessions');
  if (!res.isSuccess) return [];
  const all = res.data ?? [];
  return all.filter(item => SYSTEM_SESSION_TYPE_VALUES.includes(item.sessionType as never));
}

/**
 * Load all system notifications as a flat list of messages.
 * Finds the first System session, loads its messages, returns them newest-first.
 * Returns { messages, sessionId } so the caller can mark-as-read.
 */
export async function getSystemNotifications(): Promise<{
  messages: ChatMessageSimpleDto[];
  sessionId: number | null;
}> {
  const sessions = await getSystemSessions();
  if (sessions.length === 0) return { messages: [], sessionId: null };

  const session = sessions[0];
  const detail = await getSessionDetailFull(session.id);
  if (!detail) return { messages: [], sessionId: session.id };

  // Newest first
  const messages = [...detail.messages].reverse();
  return { messages, sessionId: session.id };
}
