/**
 * useRegisterForm — Encapsulates registration form state, validation, and submit.
 */

import { useCallback, useState } from 'react';
import { useAuth } from '@/context';
import { parseBackendValidationErrors, validateRegisterForm } from '@/utils/validation';

const SUCCESS_REDIRECT_DELAY_MS = 2000;

export interface UseRegisterFormResult {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  showPassword: boolean;
  showConfirmPassword: boolean;
  agreeTerms: boolean;
  isLoading: boolean;
  errors: Record<string, string>;
  successMessage: string;
  setFullName: (value: string) => void;
  setEmail: (value: string) => void;
  setPhoneNumber: (value: string) => void;
  setPassword: (value: string) => void;
  setConfirmPassword: (value: string) => void;
  setAgreeTerms: (value: boolean) => void;
  toggleShowPassword: () => void;
  toggleShowConfirmPassword: () => void;
  clearFieldError: (field: string) => void;
  submit: (onSuccess: () => void) => Promise<void>;
}

export const useRegisterForm = (): UseRegisterFormResult => {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState('');

  const clearFieldError = useCallback((field: string) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }, []);

  const submit = useCallback(
    async (onSuccess: () => void) => {
      setErrors({});
      setSuccessMessage('');

      if (!agreeTerms) {
        setErrors({ general: 'Vui lòng đồng ý với điều khoản dịch vụ' });
        return;
      }

      const validation = validateRegisterForm({
        email,
        password,
        fullName,
        phoneNumber,
        confirmPassword,
      });
      if (!validation.isValid) {
        setErrors(validation.errors);
        return;
      }

      setIsLoading(true);
      try {
        const result = await register({ email, password, fullName, phoneNumber });
        if (result.success) {
          setSuccessMessage(result.message);
          setTimeout(onSuccess, SUCCESS_REDIRECT_DELAY_MS);
          return;
        }
        if (result.validationErrors) {
          setErrors(parseBackendValidationErrors(result.validationErrors));
        } else {
          setErrors({ general: result.message });
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi đăng ký';
        setErrors({ general: message });
      } finally {
        setIsLoading(false);
      }
    },
    [agreeTerms, email, password, fullName, phoneNumber, confirmPassword, register],
  );

  return {
    fullName,
    email,
    phoneNumber,
    password,
    confirmPassword,
    showPassword,
    showConfirmPassword,
    agreeTerms,
    isLoading,
    errors,
    successMessage,
    setFullName,
    setEmail,
    setPhoneNumber,
    setPassword,
    setConfirmPassword,
    setAgreeTerms,
    toggleShowPassword: () => setShowPassword((v) => !v),
    toggleShowConfirmPassword: () => setShowConfirmPassword((v) => !v),
    clearFieldError,
    submit,
  };
};
