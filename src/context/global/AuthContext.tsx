/**
 * Auth Context
 * Quản lý trạng thái authentication với backend integration
 */

import React, { createContext, useContext, useState, ReactNode, useEffect, useLayoutEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import authService from '@/services/auth';
import apiService from '@/services/api';
import { UserDto, LoginRequest, RegisterRequest } from '@/types/auth';

interface AuthContextType {
  isAuthenticated: boolean;
  user: UserDto | null;
  isLoading: boolean;
  /** True only during the very first cold-start auth check. Use this to gate the splash/loading screen. */
  initializing: boolean;
  login: (credentials: LoginRequest) => Promise<{ success: boolean; message: string; validationErrors?: Record<string, string[]> }>;
  loginWithGoogle: (idToken: string) => Promise<{ success: boolean; message: string }>;
  register: (data: RegisterRequest) => Promise<{ success: boolean; message: string; validationErrors?: Record<string, string[]> }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<UserDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // initializing: true only during the very first auth check on cold start.
  // Subsequent app-foreground re-checks must NOT set this to true to avoid
  // unmounting the login form (which would reset any in-progress user input).
  const [initializing, setInitializing] = useState(true);

  // Register unauthorized handler so the API service can trigger logout on token expiry.
  // useLayoutEffect (top-down, parent-first) ensures the handler is set before any
  // child component's useEffect can fire API calls.
  useLayoutEffect(() => {
    apiService.setUnauthorizedHandler(() => {
      setUser(null);
      setIsAuthenticated(false);
    });
    return () => {
      apiService.setUnauthorizedHandler(null);
    };
  }, []);

  // Khởi tạo: kiểm tra xem user đã đăng nhập chưa
  useEffect(() => {
    checkAuthStatus();

    // Listen to app state changes
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, []);

  const handleAppStateChange = async (nextAppState: AppStateStatus) => {
    if (nextAppState === 'active') {
      // When coming to foreground: re-check token validity, then fetch fresh
      // user data from API to pick up any server-side changes (e.g. Telegram link).
      const isAuth = await authService.isAuthenticated();
      if (isAuth) {
        await refreshUser();
      }
    }
  };

  const checkAuthStatus = async (showLoading = true) => {
    try {
      if (showLoading) setIsLoading(true);
      const isAuth = await authService.isAuthenticated();
      
      if (isAuth) {
        const storedUser = await authService.getStoredUser();
        if (storedUser) {
          setUser(storedUser);
          setIsAuthenticated(true);
        } else {
          // Nếu không có user data, thử lấy từ API
          await refreshUser();
        }
      } else {
        setIsAuthenticated(false);
        setUser(null);
      }
    } catch (error) {
      if (__DEV__) console.error('Failed to check auth status:', error);
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      if (showLoading) {
        setIsLoading(false);
        setInitializing(false);
      }
    }
  };

  const login = async (credentials: LoginRequest): Promise<{ success: boolean; message: string; validationErrors?: Record<string, string[]> }> => {
    try {
      setIsLoading(true);
      const response = await authService.login(credentials);
      
      if (response.isSuccess && response.data) {
        setUser(response.data.user);
        setIsAuthenticated(true);
        return { success: true, message: response.message || 'Đăng nhập thành công' };
      } else {
        return { 
          success: false, 
          message: response.message || 'Đăng nhập thất bại',
          validationErrors: response.validationErrors
        };
      }
    } catch (error: unknown) {
      if (__DEV__) console.error('Login failed:', error);
      const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi đăng nhập';
      return { 
        success: false, 
        message,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (idToken: string): Promise<{ success: boolean; message: string }> => {
    try {
      setIsLoading(true);
      const response = await authService.loginWithGoogle(idToken);

      if (response.isSuccess && response.data) {
        setUser(response.data.user);
        setIsAuthenticated(true);
        return { success: true, message: response.message || 'Đăng nhập thành công' };
      } else {
        return { success: false, message: response.message || 'Đăng nhập Google thất bại' };
      }
    } catch (error: unknown) {
      if (__DEV__) console.error('Google login failed:', error);
      const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi đăng nhập Google';
      return { success: false, message };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterRequest): Promise<{ success: boolean; message: string; validationErrors?: Record<string, string[]> }> => {
    try {
      setIsLoading(true);
      const response = await authService.register(data);
      
      if (response.isSuccess) {
        return { 
          success: true, 
          message: response.message || 'Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.' 
        };
      } else {
        return { 
          success: false, 
          message: response.message || 'Đăng ký thất bại',
          validationErrors: response.validationErrors
        };
      }
    } catch (error: unknown) {
      if (__DEV__) console.error('Registration failed:', error);
      const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi đăng ký';
      return { 
        success: false, 
        message,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);
      await authService.logout();
    } catch (error) {
      if (__DEV__) console.error('Logout failed:', error);
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      const response = await authService.getMe();
      if (response.isSuccess && response.data) {
        setUser(response.data);
        setIsAuthenticated(true);
        // Persist fresh user data so next cold start loads correct state
        await authService.saveUserToStorage(response.data);
      } else {
        // Token không hợp lệ, logout
        await logout();
      }
    } catch (error) {
      if (__DEV__) console.error('Failed to refresh user:', error);
      await logout();
    }
  };

  return (
    <AuthContext.Provider 
      value={{ 
        isAuthenticated, 
        user, 
        isLoading,
        initializing,
        login,
        loginWithGoogle,
        register, 
        logout, 
        refreshUser 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
