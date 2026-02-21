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

  private constructor() {
    this.loadToken();
  }

  static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  private async loadToken() {
    try {
      this.accessToken = await AsyncStorage.getItem('accessToken');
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
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      // Merge custom headers
      if (options.headers) {
        Object.assign(headers, options.headers);
      }

      if (this.accessToken && !headers['Authorization']) {
        headers['Authorization'] = `Bearer ${this.accessToken}`;
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        // Nếu là 401 Unauthorized, clear token
        if (response.status === 401) {
          await this.setToken(null);
        }
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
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
