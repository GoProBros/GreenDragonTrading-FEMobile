/**
 * API Service
 * Base service để call API backend
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiResponse } from '@/types/auth';
import { EXPO_PUBLIC_API_URL } from '@env';
import notificationHubService from '@/services/notification/notificationHubService';

const FALLBACK_API_URL = 'https://chung-khoan-api.techleaf.pro';
if (__DEV__ && !EXPO_PUBLIC_API_URL) {
  console.warn('[ApiService] EXPO_PUBLIC_API_URL is not set — falling back to hardcoded URL. Set it in your .env file.');
}
const API_BASE_URL = `${EXPO_PUBLIC_API_URL ?? FALLBACK_API_URL}/api/v1`;

export class ApiService {
  private static instance: ApiService;
  private accessToken: string | null = null;
  private tokenLoaded: Promise<void>;
  private refreshPromise: Promise<string | null> | null = null;
  private unauthorizedHandler: (() => void) | null = null;

  /** Register a callback to be invoked when all token refresh attempts fail (401). */
  setUnauthorizedHandler(handler: (() => void) | null) {
    this.unauthorizedHandler = handler;
  }

  private constructor() {
    // Load token asynchronously
    this.tokenLoaded = this.loadToken();
  }

  static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  private async loadToken(): Promise<void> {
    try {
      this.accessToken = await AsyncStorage.getItem('accessToken');
      if (__DEV__) {
        console.log(this.accessToken ? 'Token loaded successfully' : 'No token found in storage');
      }
    } catch (error) {
      if (__DEV__) console.error('Failed to load token:', error);
    }
  }

  async setToken(token: string | null) {
    this.accessToken = token;
    if (token) {
      await AsyncStorage.setItem('accessToken', token);
    } else {
      await AsyncStorage.removeItem('accessToken');
    }
  }

  private async refreshAccessToken(): Promise<string | null> {
    try {
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      if (!refreshToken) {
        if (__DEV__) console.log('No refresh token available');
        return null;
      }

      if (__DEV__) console.log('Attempting to refresh token...');
      
      const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        if (__DEV__) console.log('Token refresh failed:', response.status);
        // Clear all tokens if refresh fails
        await AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'user', 'expiresAt']);
        this.accessToken = null;
        return null;
      }

      const data = await response.json();
      
      if (data.isSuccess && data.data) {
        const newAccessToken = data.data.accessToken;
        const newRefreshToken = data.data.refreshToken;
        
        // Save new tokens
        await AsyncStorage.multiSet([
          ['accessToken', newAccessToken],
          ['refreshToken', newRefreshToken],
          ['expiresAt', data.data.expiresAt],
        ]);
        
        this.accessToken = newAccessToken;
        // Reconnect SignalR notification hub immediately with the refreshed token.
        notificationHubService.reconnectAfterTokenRefresh();
        if (__DEV__) console.log('Token refreshed successfully');
        return newAccessToken;
      }

      return null;
    } catch (error) {
      if (__DEV__) console.error('Token refresh error:', error);
      return null;
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      // Đảm bảo token đã được load
      await this.tokenLoaded;
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      // Merge custom headers
      if (options.headers) {
        Object.assign(headers, options.headers);
      }

      if (this.accessToken && !headers['Authorization']) {
        headers['Authorization'] = `Bearer ${this.accessToken}`;
        if (__DEV__) console.log('Request with token:', endpoint);
      } else {
        if (__DEV__) console.log('Request without token:', endpoint);
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      // Kiểm tra nếu response có content
      const contentType = response.headers.get('content-type');
      const hasJsonContent = contentType && contentType.includes('application/json');
      
      if (__DEV__) {
        console.log('Response status:', response.status);
        console.log('Response content-type:', contentType);
      }
      
      let data: unknown = null;
      
      // Chỉ parse JSON nếu có content và là JSON
      if (hasJsonContent) {
        const text = await response.text();
        if (__DEV__) console.log('Response text:', text ? text.substring(0, 200) : 'empty');
        // Chỉ parse nếu có nội dung
        if (text) {
          try {
            data = JSON.parse(text);
          } catch (parseError) {
            if (__DEV__) console.warn('Failed to parse response JSON:', parseError);
            data = null;
          }
        }
      } else {
        data = null;
      }

      if (!response.ok) {
        // Nếu là 401 Unauthorized, thử refresh token
        if (response.status === 401) {
          if (__DEV__) console.log('Unauthorized - attempting token refresh');

          // Promise-lock: tất cả 401 đồng thời dùng chung 1 refresh request
          if (!this.refreshPromise) {
            this.refreshPromise = this.refreshAccessToken().finally(() => {
              this.refreshPromise = null;
            });
          }
          const newToken = await this.refreshPromise;

          if (newToken) {
            return this.request<T>(endpoint, options);
          } else {
            await this.setToken(null);
            this.unauthorizedHandler?.();
          }
        }
        
        const errorPayload =
          data && typeof data === 'object'
            ? (data as { message?: string; validationErrors?: Record<string, string[]> })
            : null;

        // 4xx from backend can be expected business errors (e.g. wrong email/password).
        if (__DEV__) console.log(`API business error [${response.status}] ${endpoint}:`, errorPayload?.message ?? response.status);
        
        // Return error response
        return {
          isSuccess: false,
          message: errorPayload?.message || `HTTP error ${response.status}`,
          validationErrors: errorPayload?.validationErrors,
          responseTime: new Date().toISOString(),
        };
      }

      // Return success response
      return (data as ApiResponse<T>) || {
        isSuccess: true,
        message: 'Success',
        responseTime: new Date().toISOString(),
      };
    } catch (error) {
      // AbortError is expected when a request is intentionally cancelled (e.g. tab switch).
      // Silently return a failure response without logging.
      if (error instanceof Error && error.name === 'AbortError') {
        return {
          isSuccess: false,
          message: 'Aborted',
          responseTime: new Date().toISOString(),
        };
      }

      // Network/runtime errors should be caught and converted to a standard ApiResponse.
      if (__DEV__) {
        console.error('API request failed:', error);
        console.error('Error details:', {
          endpoint,
          message: error instanceof Error ? error.message : 'Unknown error',
        });
      }

      return {
        isSuccess: false,
        message: error instanceof Error ? error.message : 'Đã xảy ra lỗi kết nối',
        responseTime: new Date().toISOString(),
      };
    }
  }

  async get<T>(endpoint: string, signal?: AbortSignal): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET', signal });
  }

  async post<T>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  async patch<T>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * POST with multipart/form-data (file upload).
   * Do NOT set Content-Type — fetch auto-adds the multipart boundary.
   */
  async postFormData<T>(endpoint: string, formData: FormData): Promise<ApiResponse<T>> {
    try {
      await this.tokenLoaded;
      const headers: Record<string, string> = {};
      if (this.accessToken) {
        headers['Authorization'] = `Bearer ${this.accessToken}`;
      }
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        body: formData,
        headers,
      });
      const contentType = response.headers.get('content-type');
      let data: unknown = null;
      if (contentType?.includes('application/json')) {
        const text = await response.text();
        if (text) {
          try { data = JSON.parse(text); } catch { data = null; }
        }
      }
      if (!response.ok) {
        if (response.status === 401) {
          const newToken = await this.refreshAccessToken();
          if (newToken) return this.postFormData<T>(endpoint, formData);
          await this.setToken(null);
          this.unauthorizedHandler?.();
        }
        const err = data as Partial<ApiResponse<T>> | null;
        return {
          isSuccess: false,
          message: err?.message ?? `HTTP ${response.status}`,
          validationErrors: err?.validationErrors,
          responseTime: new Date().toISOString(),
        };
      }
      if (data && typeof data === 'object') return data as ApiResponse<T>;
      return { isSuccess: true, message: 'Success', responseTime: new Date().toISOString() };
    } catch (error) {
      return {
        isSuccess: false,
        message: error instanceof Error ? error.message : 'Đã xảy ra lỗi kết nối',
        responseTime: new Date().toISOString(),
      };
    }
  }
}

export default ApiService.getInstance();

