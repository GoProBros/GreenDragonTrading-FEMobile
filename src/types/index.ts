export type { ApiResponse, PaginatedResponse } from './api';

export type ThemeMode = 'light' | 'dark';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Notification: undefined;
  UserProfile: undefined;
  ChangePassword: undefined;
  AddModule: undefined;
  AIChatHistory: {
    activeSessionId?: number;
  };
  News: undefined;
  StockDetail: {
    ticker: string;
  };
  ChatConversation: {
    sessionId: number;
    /** 0=System, 1=AI, 2=Direct */
    sessionType: number;
    title: string;
    otherParticipant?: {
      userId: string;
      username: string;
      avatarUrl?: string | null;
    };
  };
  NewsDetail: {
    newsId: number;
  };
  Policy: {
    type: 'privacy' | 'terms' | 'security';
  };
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  PriceBoard: undefined;
  AI: undefined;
  GroupHub: undefined;
  Dashboard: undefined;
};

// Make root stack types globally available so untyped `useNavigation()` calls
// and parent-navigator lookups resolve to the correct route names + params.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}

