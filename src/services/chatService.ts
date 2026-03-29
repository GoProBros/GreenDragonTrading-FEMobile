import apiService from './api';
import type {
  ChatSessionListItem,
  ChatSessionDetail,
  SendMessageResponse,
  CreateSessionResponse,
  LocalMessage,
  ChatMessageDto,
  ChatMessageSimpleDto,
} from '../types/chat';

const AI_SESSION_TYPE_VALUES = [0, 'AI', 'Ai'];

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

/** GET /chat/sessions — returns only AI-type sessions */
export async function getAiSessions(): Promise<ChatSessionListItem[]> {
  const res = await apiService.get<ChatSessionListItem[]>('/chat/sessions');
  const all = res.data ?? [];
  return all.filter(isAiSession);
}

/** POST /chat/sessions — create a new AI chat session */
export async function createSession(title = 'Trợ lý AI'): Promise<CreateSessionResponse | null> {
  const res = await apiService.post<CreateSessionResponse>('/chat/sessions', { title });
  return res.data ?? null;
}

/** GET /chat/sessions/{id} — load session messages */
export async function getSessionDetail(sessionId: number): Promise<LocalMessage[]> {
  const res = await apiService.get<ChatSessionDetail>(`/chat/sessions/${sessionId}`);
  const detail = res.data;
  if (!detail) return [];
  return detail.messages.map(toLocalFromSimple);
}

/** POST /chat/sessions/{id}/messages — send user message, receive AI reply */
export async function sendMessage(
  sessionId: number,
  message: string,
): Promise<{ userMsg: LocalMessage; aiMsg: LocalMessage } | null> {
  const res = await apiService.post<SendMessageResponse>(
    `/chat/sessions/${sessionId}/messages`,
    { message },
  );
  const data = res.data;
  if (!data) return null;
  return {
    userMsg: toLocalFromDto(data.userMessage, 'user'),
    aiMsg: toLocalFromDto(data.aiMessage, 'assistant'),
  };
}
