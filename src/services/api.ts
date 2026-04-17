/**
 * API Service
 * Base service để call API backend
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiResponse } from '@/types/auth';
import { EXPO_PUBLIC_API_URL } from '@env';
import { nativeNotificationService } from '@/services/nativeNotificationService';
import notificationHubService from '@/services/notificationHubService';

const API_BASE_URL = `${EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro'}/api/v1`;

export class ApiService {
  private static instance: ApiService;
  private accessToken: string | null = null;
  private tokenLoaded: Promise<void>;
  private isRefreshing: boolean = false;
  private refreshSubscribers: Array<(token: string) => void> = [];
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
      if (this.accessToken) {
        console.log('Token loaded successfully');
      } else {
        console.log('No token found in storage');
      }
    } catch (error) {
      console.error('Failed to load token:', error);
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

  private onRefreshed(token: string) {
    this.refreshSubscribers.forEach(callback => callback(token));
    this.refreshSubscribers = [];
  }

  private addRefreshSubscriber(callback: (token: string) => void) {
    this.refreshSubscribers.push(callback);
  }

  private async refreshAccessToken(): Promise<string | null> {
    try {
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      if (!refreshToken) {
        console.log('No refresh token available');
        return null;
      }

      console.log('Attempting to refresh token...');
      
      const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        console.log('Token refresh failed:', response.status);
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
        // Sync new token into the Android foreground service so polling stays authenticated.
        void nativeNotificationService.updateToken(newAccessToken);
        // Reconnect SignalR notification hub immediately with the refreshed token.
        notificationHubService.reconnectAfterTokenRefresh();
        console.log('Token refreshed successfully');
        return newAccessToken;
      }

      return null;
    } catch (error) {
      console.error('Token refresh error:', error);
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
        console.log('Request with token:', endpoint);
      } else {
        console.log('Request without token:', endpoint);
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      // Kiểm tra nếu response có content
      const contentType = response.headers.get('content-type');
      const hasJsonContent = contentType && contentType.includes('application/json');
      
      console.log('Response status:', response.status);
      console.log('Response content-type:', contentType);
      
      let data: unknown = null;
      
      // Chỉ parse JSON nếu có content và là JSON
      if (hasJsonContent) {
        const text = await response.text();
        console.log('Response text:', text ? text.substring(0, 200) : 'empty');
        // Chỉ parse nếu có nội dung
        if (text) {
          try {
            data = JSON.parse(text);
          } catch (parseError) {
            console.warn('Failed to parse response JSON:', parseError);
            data = null;
          }
        }
      } else {
        data = null;
      }

      if (!response.ok) {
        // Nếu là 401 Unauthorized, thử refresh token
        if (response.status === 401) {
          console.log('Unauthorized - attempting token refresh');
          
          if (!this.isRefreshing) {
            this.isRefreshing = true;
            const newToken = await this.refreshAccessToken();
            this.isRefreshing = false;

            if (newToken) {
              this.onRefreshed(newToken);
              // Retry the original request with new token
              return this.request<T>(endpoint, options);
            } else {
              // Refresh failed — clear token and trigger logout
              await this.setToken(null);
              this.unauthorizedHandler?.();
            }
          } else {
            // Wait for token refresh to complete
            return new Promise((resolve) => {
              this.addRefreshSubscriber((token: string) => {
                // Retry with new token
                resolve(this.request<T>(endpoint, options));
              });
            });
          }
        }
        
        const errorPayload =
          data && typeof data === 'object'
            ? (data as { message?: string; validationErrors?: Record<string, string[]> })
            : null;

        // 4xx from backend can be expected business errors (e.g. wrong email/password).
        console.log(`API business error [${response.status}] ${endpoint}:`, errorPayload?.message ?? response.status);
        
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
      // Network/runtime errors should be caught and converted to a standard ApiResponse.
      console.error('API request failed:', error);
      console.error('Error details:', {
        endpoint,
        message: error instanceof Error ? error.message : 'Unknown error',
      });

      return {
        isSuccess: false,
        message: error instanceof Error ? error.message : 'Đã xảy ra lỗi kết nối',
        responseTime: new Date().toISOString(),
      };
    }
  }

  async get<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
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
}

export default ApiService.getInstance();

