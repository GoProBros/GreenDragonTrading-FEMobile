/**
 * useLoginForm — Encapsulates login form state, validation, and submit (password + Google).
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context';
import authService, { GoogleSignin, isGoogleSignInAvailable, statusCodes } from '@/services/auth';
import { parseBackendValidationErrors, validateLoginForm } from '@/utils/validation';

export interface UseLoginFormResult {
  email: string;
  password: string;
  showPassword: boolean;
  rememberMe: boolean;
  isLoading: boolean;
  isGoogleLoading: boolean;
  errors: Record<string, string>;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  toggleShowPassword: () => void;
  toggleRememberMe: () => void;
  clearFieldError: (field: 'email' | 'password') => void;
  submit: () => Promise<void>;
  submitWithGoogle: () => Promise<void>;
}

export const useLoginForm = (): UseLoginFormResult => {
  const { login, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Auto-load saved email on mount (password is never persisted).
  useEffect(() => {
    let mounted = true;
    void authService.getSavedCredentials().then((saved) => {
      if (!mounted || !saved) return;
      setEmail(saved.email);
      setRememberMe(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const clearFieldError = useCallback((field: 'email' | 'password') => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }, []);

  const submit = useCallback(async () => {
    const validation = validateLoginForm({ email, password });
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsLoading(true);
    try {
      const result = await login({ email, password });
      if (result.success) {
        if (rememberMe) {
          await authService.saveCredentials(email);
        } else {
          await authService.clearSavedCredentials();
        }
        return;
      }
      if (result.validationErrors) {
        setErrors(parseBackendValidationErrors(result.validationErrors));
      } else {
        setErrors({ general: result.message });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi đăng nhập';
      setErrors({ general: message });
    } finally {
      setIsLoading(false);
    }
  }, [email, password, rememberMe, login]);

  const submitWithGoogle = useCallback(async () => {
    if (!isGoogleSignInAvailable || !GoogleSignin) {
      setErrors({ general: 'Google Sign-In chưa sẵn sàng. Vui lòng cập nhật ứng dụng.' });
      return;
    }
    setErrors({});
    setIsGoogleLoading(true);
    try {
      await GoogleSignin.hasPlayServices();
      await GoogleSignin.signOut();
      const response = await GoogleSignin.signIn();
      if (response.type === 'cancelled') return;

      const idToken = response.data?.idToken;
      if (!idToken) {
        setErrors({ general: 'Không lấy được token từ Google. Kiểm tra webClientId.' });
        return;
      }
      const result = await loginWithGoogle(idToken);
      if (!result.success) {
        setErrors({ general: result.message || 'Đăng nhập Google thất bại' });
      }
    } catch (error: unknown) {
      if (__DEV__) console.log('[GoogleLogin] error:', error);
      if (error != null && typeof error === 'object' && 'code' in error) {
        const code = (error as { code: string }).code;
        if (code === statusCodes.SIGN_IN_CANCELLED) return;
        if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          setErrors({ general: 'Google Play Services không khả dụng' });
          return;
        }
      }
      const msg = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi đăng nhập Google';
      setErrors({ general: msg });
    } finally {
      setIsGoogleLoading(false);
    }
  }, [loginWithGoogle]);

  return {
    email,
    password,
    showPassword,
    rememberMe,
    isLoading,
    isGoogleLoading,
    errors,
    setEmail,
    setPassword,
    toggleShowPassword: () => setShowPassword((v) => !v),
    toggleRememberMe: () => setRememberMe((v) => !v),
    clearFieldError,
    submit,
    submitWithGoogle,
  };
};
