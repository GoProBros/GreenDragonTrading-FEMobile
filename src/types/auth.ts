/**
 * Authentication Types
 * Định nghĩa các types cho authentication flow
 */

export interface UserDto {
  id: string;
  email: string;
  fullName?: string;
  phoneNumber?: string;
  role: string;
  isEmailVerified: boolean;
  subscriptionLevel?: string;
  telegramChatId?: string | null;
  isTelegramLinked?: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: UserDto;
}

export type { ApiResponse, PaginatedResponse } from './api';

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  phoneNumber: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface LogoutRequest {
  refreshToken: string;
  accessToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  resetToken: string;
  newPassword: string;
}

// PaginatedResponse is re-exported from './api'
