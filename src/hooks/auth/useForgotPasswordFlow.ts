/**
 * useForgotPasswordFlow — State machine for the 2-step forgot password modal.
 *
 * Step 1: enter email → backend sends OTP
 * Step 2: enter OTP + new password → backend resets password
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import authService from '@/services/auth';

export type ForgotStep = 1 | 2;

export interface UseForgotPasswordFlowResult {
  visible: boolean;
  step: ForgotStep;
  email: string;
  otp: string;
  newPassword: string;
  confirmPassword: string;
  showPassword: boolean;
  isLoading: boolean;
  errors: Record<string, string>;
  successMessage: string;
  open: (initialEmail?: string) => void;
  close: () => void;
  goToStep: (step: ForgotStep) => void;
  setEmail: (value: string) => void;
  setOtp: (value: string) => void;
  setNewPassword: (value: string) => void;
  setConfirmPassword: (value: string) => void;
  toggleShowPassword: () => void;
  clearFieldError: (field: string) => void;
  sendOtp: () => Promise<void>;
  resetPassword: () => Promise<void>;
  resendOtp: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_LENGTH = 6;
const MIN_PASSWORD_LENGTH = 6;
const AUTO_CLOSE_DELAY_MS = 2000;

export const useForgotPasswordFlow = (): UseForgotPasswordFlowResult => {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<ForgotStep>(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState('');
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear any pending auto-close timer when the hook unmounts
  useEffect(() => () => {
    if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
  }, []);

  const open = useCallback((initialEmail = '') => {
    setStep(1);
    setEmail(initialEmail);
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setErrors({});
    setSuccessMessage('');
    setVisible(true);
  }, []);

  const close = useCallback(() => setVisible(false), []);

  const clearFieldError = useCallback((field: string) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }, []);

  const sendOtp = useCallback(async () => {
    setErrors({});
    setSuccessMessage('');

    const trimmed = email.trim();
    if (!trimmed) {
      setErrors({ email: 'Vui lòng nhập email' });
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setErrors({ email: 'Email không hợp lệ' });
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.forgotPassword({ email: trimmed });
      if (res.isSuccess) {
        setSuccessMessage('Mã OTP đã được gửi đến email của bạn');
        setStep(2);
      } else {
        setErrors({ general: res.message || 'Không thể gửi OTP, thử lại sau' });
      }
    } catch {
      setErrors({ general: 'Đã xảy ra lỗi, vui lòng thử lại' });
    } finally {
      setIsLoading(false);
    }
  }, [email]);

  const resetPassword = useCallback(async () => {
    setErrors({});
    setSuccessMessage('');

    const errs: Record<string, string> = {};
    const trimmedOtp = otp.trim();
    if (!trimmedOtp) errs.otp = 'Vui lòng nhập mã OTP';
    else if (trimmedOtp.length !== OTP_LENGTH) errs.otp = `Mã OTP phải có đúng ${OTP_LENGTH} ký tự`;

    if (!newPassword) errs.newPassword = 'Vui lòng nhập mật khẩu mới';
    else if (newPassword.length < MIN_PASSWORD_LENGTH)
      errs.newPassword = `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự`;
    else if (!/[A-Z]/.test(newPassword)) errs.newPassword = 'Mật khẩu phải có ít nhất 1 chữ hoa';
    else if (!/[a-z]/.test(newPassword)) errs.newPassword = 'Mật khẩu phải có ít nhất 1 chữ thường';
    else if (!/[0-9]/.test(newPassword)) errs.newPassword = 'Mật khẩu phải có ít nhất 1 chữ số';

    if (newPassword !== confirmPassword) errs.confirmPassword = 'Mật khẩu xác nhận không khớp';

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.resetPassword({
        email: email.trim(),
        resetToken: trimmedOtp,
        newPassword,
      });
      if (res.isSuccess) {
        setSuccessMessage('Đặt lại mật khẩu thành công! Hãy đăng nhập với mật khẩu mới.');
        autoCloseTimerRef.current = setTimeout(() => setVisible(false), AUTO_CLOSE_DELAY_MS);
      } else if (res.validationErrors) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(res.validationErrors)) {
          mapped[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : String(v);
        }
        setErrors(mapped);
      } else {
        setErrors({ general: res.message || 'Mã OTP không hợp lệ hoặc đã hết hạn' });
      }
    } catch {
      setErrors({ general: 'Đã xảy ra lỗi, vui lòng thử lại' });
    } finally {
      setIsLoading(false);
    }
  }, [email, otp, newPassword, confirmPassword]);

  const resendOtp = useCallback(() => {
    setStep(1);
    setOtp('');
    setErrors({});
    setSuccessMessage('');
  }, []);

  return {
    visible,
    step,
    email,
    otp,
    newPassword,
    confirmPassword,
    showPassword,
    isLoading,
    errors,
    successMessage,
    open,
    close,
    goToStep: setStep,
    setEmail,
    setOtp,
    setNewPassword,
    setConfirmPassword,
    toggleShowPassword: () => setShowPassword((v) => !v),
    clearFieldError,
    sendOtp,
    resetPassword,
    resendOtp,
  };
};
