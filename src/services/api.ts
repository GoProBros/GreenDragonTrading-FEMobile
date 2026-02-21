/**
 * API Service
 * Base service để call API backend
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiResponse } from '../types/auth';

const API_BASE_URL = 'https://chung-khoan-api.techleaf.pro/api/v1'; 

export class ApiService {
  private static instance: ApiService;
  private accessToken: string | null = null;
  private tokenLoaded: Promise<void>;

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
      
      let data: any;
      
      // Chỉ parse JSON nếu có content và là JSON
      if (hasJsonContent) {
        const text = await response.text();
        console.log('Response text:', text ? text.substring(0, 200) : 'empty');
        // Chỉ parse nếu có nội dung
        data = text ? JSON.parse(text) : null;
      } else {
        data = null;
      }

      if (!response.ok) {
        // Nếu là 401 Unauthorized, clear token
        if (response.status === 401) {
          console.log('Unauthorized - clearing token');
          await this.setToken(null);
        }
        
        console.error('API error:', data);
        
        // Return error response
        return {
          isSuccess: false,
          message: data?.message || `HTTP error ${response.status}`,
          data: null as any,
          validationErrors: data?.validationErrors,
          responseTime: new Date().toISOString(),
        };
      }

      // Return success response
      return data || {
        isSuccess: true,
        message: 'Success',
        data: null as any,
        responseTime: new Date().toISOString(),
      };
    } catch (error) {
      console.error('API request failed:', error);
      console.error('Error details:', {
        endpoint,
        message: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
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
}

export default ApiService.getInstance();
