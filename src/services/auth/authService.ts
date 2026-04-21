/**
 * Authentication Service
 * Xử lý các API calls liên quan đến authentication
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import ApiService from '../api';
import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RefreshTokenRequest,
  LogoutRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  UserDto,
  ApiResponse,
} from '@/types/auth';

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  USER: 'user',
  EXPIRES_AT: 'expiresAt',
  SAVED_EMAIL: 'savedEmail',
  REMEMBER_ME: 'rememberMe',
};

class AuthService {
  /**
   * Đăng ký tài khoản mới
   */
  async register(data: RegisterRequest): Promise<ApiResponse> {
    const response = await ApiService.post<void>('/auth/register', data);
    return response;
  }

  /**
   * Đăng nhập
   */
  async login(data: LoginRequest): Promise<ApiResponse<AuthResponse>> {
    const response = await ApiService.post<AuthResponse>('/auth/login', data);
    
    if (response.isSuccess && response.data) {
      await this.saveAuthData(response.data);
    }
    
    return response;
  }

  /**
   * Làm mới access token
   */
  async refreshToken(): Promise<ApiResponse<AuthResponse>> {
    const refreshToken = await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    
    if (!refreshToken) {
      throw new Error('No refresh token found');
    }

    const response = await ApiService.post<AuthResponse>('/auth/refresh-token', {
      refreshToken,
    });

    if (response.isSuccess && response.data) {
      await this.saveAuthData(response.data);
    }

    return response;
  }

  /**
   * Đăng xuất
   */
  async logout(): Promise<void> {
    try {
      const refreshToken = await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      const accessToken = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

      if (refreshToken && accessToken) {
        await ApiService.post<void>('/auth/logout', {
          refreshToken,
          accessToken,
        });
      }
    } catch (error) {
      if (__DEV__) console.error('Logout API call failed:', error);
    } finally {
      // Luôn clear local storage dù API có lỗi hay không
      await this.clearAuthData();
    }
  }

  /**
   * Lấy thông tin user hiện tại
   */
  async getMe(): Promise<ApiResponse<UserDto>> {
    return await ApiService.get<UserDto>('/auth/me');
  }

  /**
   * Đăng nhập bằng Google ID Token
   */
  async loginWithGoogle(idToken: string): Promise<ApiResponse<AuthResponse>> {
    const response = await ApiService.post<AuthResponse>('/auth/google', { idToken });

    if (response.isSuccess && response.data) {
      await this.saveAuthData(response.data);
    }

    return response;
  }

  /**
   * Quên mật khẩu - gửi OTP qua email
   */
  async forgotPassword(data: ForgotPasswordRequest): Promise<ApiResponse> {
    return await ApiService.post<void>('/auth/forgot-password', data);
  }

  /**
   * Đặt lại mật khẩu với OTP
   */
  async resetPassword(data: ResetPasswordRequest): Promise<ApiResponse> {
    return await ApiService.post<void>('/auth/reset-password', data);
  }

  /**
   * Lưu auth data vào AsyncStorage
   */
  private async saveAuthData(authData: AuthResponse): Promise<void> {
    try {
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.ACCESS_TOKEN, authData.accessToken],
        [STORAGE_KEYS.REFRESH_TOKEN, authData.refreshToken],
        [STORAGE_KEYS.USER, JSON.stringify(authData.user)],
        [STORAGE_KEYS.EXPIRES_AT, authData.expiresAt],
      ]);

      // Cập nhật token trong ApiService
      await ApiService.setToken(authData.accessToken);
    } catch (error) {
      if (__DEV__) console.error('Failed to save auth data:', error);
      throw error;
    }
  }

  /**
   * Xóa auth data khỏi AsyncStorage
   */
  private async clearAuthData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.ACCESS_TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.USER,
        STORAGE_KEYS.EXPIRES_AT,
      ]);

      // Clear token trong ApiService
      await ApiService.setToken(null);
    } catch (error) {
      if (__DEV__) console.error('Failed to clear auth data:', error);
    }
  }

  /**
   * Kiểm tra xem user đã đăng nhập chưa
   */
  async isAuthenticated(): Promise<boolean> {
    const accessToken = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    return !!accessToken;
  }

  /**
   * Persist updated user data to AsyncStorage (without changing tokens)
   */
  async saveUserToStorage(user: UserDto): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } catch (error) {
      if (__DEV__) console.error('Failed to save user to storage:', error);
    }
  }

  /**
   * Lấy user từ AsyncStorage
   */
  async getStoredUser(): Promise<UserDto | null> {
    try {
      const userJson = await AsyncStorage.getItem(STORAGE_KEYS.USER);
      return userJson ? JSON.parse(userJson) : null;
    } catch (error) {
      if (__DEV__) console.error('Failed to get stored user:', error);
      return null;
    }
  }

  /**
   * Lấy access token từ AsyncStorage
   */
  async getStoredAccessToken(): Promise<string | null> {
    return await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  }

  /**
   * Lấy refresh token từ AsyncStorage
   */
  async getStoredRefreshToken(): Promise<string | null> {
    return await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  }

  /**
   * Lưu email để tự điền lại (remember me) — password không được persist
   */
  async saveCredentials(email: string): Promise<void> {
    await AsyncStorage.multiSet([
      [STORAGE_KEYS.SAVED_EMAIL, email],
      [STORAGE_KEYS.REMEMBER_ME, 'true'],
    ]);
  }

  /**
   * Lấy email đã lưu (remember me)
   */
  async getSavedCredentials(): Promise<{ email: string } | null> {
    try {
      const rememberMe = await AsyncStorage.getItem(STORAGE_KEYS.REMEMBER_ME);
      if (rememberMe !== 'true') return null;
      const email = await AsyncStorage.getItem(STORAGE_KEYS.SAVED_EMAIL);
      if (email) return { email };
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Xóa thông tin đăng nhập đã lưu
   */
  async clearSavedCredentials(): Promise<void> {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.SAVED_EMAIL,
      STORAGE_KEYS.REMEMBER_ME,
    ]);
  }
}

export default new AuthService();
