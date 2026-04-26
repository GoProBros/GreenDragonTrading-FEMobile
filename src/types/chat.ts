/**
 * Chat type definitions matching backend DTOs
 */

export interface ChatSessionListItem {
  id: number;
  title: string;
  sessionType: number | string; // 0='AI', 1='Group', 2='Direct'
  participantCount: number;
  creatorName: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  /** True while waiting for the AI response (typing indicator) */
  pending?: boolean;
}

export interface ChatSessionDetail {
  id: number;
  title: string;
  sessionType: number | string;
  summary: string | null;
  lastReadAt: string | null;
  lastReadMessageId: number | null;
  messages: ChatMessageSimpleDto[];
}

export interface ChatMessageSimpleDto {
  id: number;
  role: string;
  senderId: string | null;
  senderName: string | null;
  content: string;
  createdAt: string;
  isUnreadForCurrentUser: boolean;
}

export interface ChatMessageDto {
  id: number;
  sessionId: number;
  senderId: string | null;
  content: string;
  responseData: string | null;
  errorDetails: string | null;
  messageType: number | string;
  createdAt: string;
}

export interface SendMessageResponse {
  /** True when AI is processing asynchronously. Poll jobId for result. */
  accepted: boolean;
  /** 'completed' | 'pending' | etc. */
  status: string;
  jobId: string | null;
  pollUrl: string | null;
  intentHint: string | null;
  userMessage: ChatMessageDto | null;
  /**
   * Nested result with full AI response (sync path, accepted=false).
   * Null when accepted=true (async job — poll jobId instead).
   */
  result: {
    userMessage: ChatMessageDto;
    aiMessage: ChatMessageDto;
    intents: { intent: string; confidence: number }[] | null;
  } | null;
}

export interface CreateSessionResponse {
  id: number;
  title: string;
  /** Session type returned by server (0=System, 1=AI, 2=Direct). */
  sessionType: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessageDto[];
}

// ─── Direct Chat ─────────────────────────────────────────────────────────────

export interface DirectChatParticipant {
  userId: string;
  username: string;
  avatarUrl?: string | null;
}

export interface DirectSessionListItem {
  sessionId: number;
  otherParticipant: DirectChatParticipant;
  lastMessageContent?: string | null;
  lastMessageSenderId?: string | null;
  lastMessageAt?: string | null;
  myLastReadAt?: string | null;
  myLastReadMessageId?: number | null;
  hasUnread: boolean;
  updatedAt: string;
}

export interface DirectChatSession {
  sessionId: number;
  isNew: boolean;
  otherParticipant: DirectChatParticipant;
  createdAt: string;
  updatedAt: string;
  myLastReadAt?: string | null;
  myLastReadMessageId?: number | null;
}

export interface DirectMessage {
  id: number;
  sessionId: number;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
  isFromCurrentUser: boolean;
}

/** Full session detail — works for AI, Direct, and System sessions */
export interface SessionDetailFull {
  id: number;
  title: string;
  sessionType: number | string;
  summary: string | null;
  lastReadAt: string | null;
  lastReadMessageId: number | null;
  otherParticipant?: DirectChatParticipant | null;
  messages: ChatMessageSimpleDto[];
}
