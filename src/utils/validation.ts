/**
 * Validation Utilities
 * Validation rules matching backend FluentValidation (tiếng Việt)
 */

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  email: string;
  password: string;
  fullName: string;
  phoneNumber: string;
  confirmPassword?: string;
}

/**
 * Validate email address
 */
export const validateEmail = (email: string): string | null => {
  if (!email || email.trim() === '') {
    return 'Email là bắt buộc';
  }

  if (email.length > 255) {
    return 'Email không được vượt quá 255 ký tự';
  }

  // Email regex pattern
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'Email không hợp lệ';
  }

  return null;
};

/**
 * Validate password
 */
export const validatePassword = (password: string, isRegistration: boolean = false): string | null => {
  if (!password || password.trim() === '') {
    return 'Mật khẩu là bắt buộc';
  }

  if (isRegistration) {
    if (password.length < 6) {
      return 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    if (password.length > 100) {
      return 'Mật khẩu không được vượt quá 100 ký tự';
    }

    // Check for uppercase letter
    if (!/[A-Z]/.test(password)) {
      return 'Mật khẩu phải chứa ít nhất một chữ in hoa';
    }

    // Check for lowercase letter
    if (!/[a-z]/.test(password)) {
      return 'Mật khẩu phải chứa ít nhất một chữ thường';
    }

    // Check for number
    if (!/[0-9]/.test(password)) {
      return 'Mật khẩu phải chứa ít nhất một chữ số';
    }
  }

  return null;
};

/**
 * Validate full name
 */
export const validateFullName = (fullName: string): string | null => {
  if (!fullName || fullName.trim() === '') {
    return 'Họ và tên là bắt buộc';
  }

  if (fullName.length > 255) {
    return 'Họ và tên không được vượt quá 255 ký tự';
  }

  // Only letters and spaces (including Unicode Vietnamese characters)
  const nameRegex = /^[\p{L}\s]+$/u;
  if (!nameRegex.test(fullName)) {
    return 'Họ và tên chỉ được chứa chữ cái và khoảng trắng';
  }

  return null;
};

/**
 * Validate phone number (Vietnamese format)
 */
export const validatePhoneNumber = (phoneNumber: string): string | null => {
  if (!phoneNumber || phoneNumber.trim() === '') {
    return 'Số điện thoại là bắt buộc';
  }

  // Vietnamese phone number format: +84xxxxxxxxx or 0xxxxxxxxx
  const phoneRegex = /^(\+84|0)[0-9]{9,10}$/;
  if (!phoneRegex.test(phoneNumber)) {
    return 'Số điện thoại không hợp lệ. Định dạng: +84xxxxxxxxx hoặc 0xxxxxxxxx';
  }

  return null;
};

/**
 * Validate confirm password
 */
export const validateConfirmPassword = (password: string, confirmPassword: string): string | null => {
  if (!confirmPassword || confirmPassword.trim() === '') {
    return 'Xác nhận mật khẩu là bắt buộc';
  }

  if (password !== confirmPassword) {
    return 'Mật khẩu xác nhận không khớp';
  }

  return null;
};

/**
 * Validate login form
 */
export const validateLoginForm = (data: LoginFormData): ValidationResult => {
  const errors: Record<string, string> = {};

  const emailError = validateEmail(data.email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(data.password, false);
  if (passwordError) {
    errors.password = passwordError;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Validate register form
 */
export const validateRegisterForm = (data: RegisterFormData): ValidationResult => {
  const errors: Record<string, string> = {};

  const emailError = validateEmail(data.email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(data.password, true);
  if (passwordError) {
    errors.password = passwordError;
  }

  const fullNameError = validateFullName(data.fullName);
  if (fullNameError) {
    errors.fullName = fullNameError;
  }

  const phoneNumberError = validatePhoneNumber(data.phoneNumber);
  if (phoneNumberError) {
    errors.phoneNumber = phoneNumberError;
  }

  if (data.confirmPassword !== undefined) {
    const confirmPasswordError = validateConfirmPassword(data.password, data.confirmPassword);
    if (confirmPasswordError) {
      errors.confirmPassword = confirmPasswordError;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Get first error message from errors object
 */
export const getFirstError = (errors: Record<string, string>): string | null => {
  const keys = Object.keys(errors);
  if (keys.length === 0) return null;
  return errors[keys[0]];
};

/**
 * Parse backend validation errors to frontend format
 * Backend sends: { "Email": ["Error 1", "Error 2"], "Password": ["Error 3"] }
 */
export const parseBackendValidationErrors = (
  validationErrors?: Record<string, string[]>
): Record<string, string> => {
  if (!validationErrors) return {};

  const errors: Record<string, string> = {};
  
  for (const [field, messages] of Object.entries(validationErrors)) {
    // Lowercase first letter to match frontend field names
    const fieldName = field.charAt(0).toLowerCase() + field.slice(1);
    // Take first error message
    errors[fieldName] = messages[0];
  }

  return errors;
};
