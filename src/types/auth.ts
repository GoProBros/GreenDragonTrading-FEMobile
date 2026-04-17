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
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: UserDto;
}

export interface ApiResponse<T = any> {
  isSuccess: boolean;
  message: string;
  data?: T;
  validationErrors?: Record<string, string[]>;
  responseTime: string;
}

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

export interface PaginatedResponse<T> {
  items: T[];
  pageIndex: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
