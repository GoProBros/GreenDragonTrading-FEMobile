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
  userMessage: ChatMessageDto;
  aiMessage: ChatMessageDto;
  intents: { intent: string; confidence: number }[] | null;
}

export interface CreateSessionResponse {
  id: number;
  title: string;
  messages: ChatMessageDto[];
}
