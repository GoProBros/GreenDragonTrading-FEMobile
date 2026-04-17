/**
 * LoginScreen - Converted from Demo Project
 * Dark theme với glass morphism và màu xanh lá
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Dimensions,
  Easing,
  ImageBackground,
  Image,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import { AuthStackParamList } from '@/types';
import { Spacing, Typography, BorderRadius, Primary, Neutral, Semantic, darkColors } from '@/constants';
import { useAuth } from '@/context/AuthContext';
import { validateLoginForm, parseBackendValidationErrors } from '@/utils/validation';
import authService from '@/services/authService';

type LoginScreenNavigationProp = StackNavigationProp<AuthStackParamList, 'Login'>;

interface LoginScreenProps {
  navigation: LoginScreenNavigationProp;
}

const { width, height } = Dimensions.get('window');

// Spinner Component
const Spinner: React.FC = () => {
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 800,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[
        styles.spinner,
        { transform: [{ rotate: spin }] },
      ]}
    />
  );
};

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Forgot password state
  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotConfirmPass, setForgotConfirmPass] = useState('');
  const [forgotShowPass, setForgotShowPass] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotErrors, setForgotErrors] = useState<Record<string, string>>({});
  const [forgotSuccess, setForgotSuccess] = useState('');

  const openForgot = () => {
    setForgotStep(1);
    setForgotEmail(email); // Pre-fill with login email
    setForgotOtp('');
    setForgotNewPass('');
    setForgotConfirmPass('');
    setForgotErrors({});
    setForgotSuccess('');
    setForgotVisible(true);
  };

  const handleSendOtp = async () => {
    setForgotErrors({});
    setForgotSuccess('');
    if (!forgotEmail.trim()) {
      setForgotErrors({ email: 'Vui lòng nhập email' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) {
      setForgotErrors({ email: 'Email không hợp lệ' });
      return;
    }
    setForgotLoading(true);
    try {
      const res = await authService.forgotPassword({ email: forgotEmail.trim() });
      if (res.isSuccess) {
        setForgotSuccess('Mã OTP đã được gửi đến email của bạn');
        setForgotStep(2);
      } else {
        setForgotErrors({ general: res.message || 'Không thể gửi OTP, thử lại sau' });
      }
    } catch {
      setForgotErrors({ general: 'Đã xảy ra lỗi, vui lòng thử lại' });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setForgotErrors({});
    setForgotSuccess('');
    const errs: Record<string, string> = {};
    if (!forgotOtp.trim()) errs.otp = 'Vui lòng nhập mã OTP';
    else if (forgotOtp.trim().length !== 6) errs.otp = 'Mã OTP phải có đúng 6 ký tự';
    if (!forgotNewPass) errs.newPassword = 'Vui lòng nhập mật khẩu mới';
    else if (forgotNewPass.length < 6) errs.newPassword = 'Mật khẩu phải có ít nhất 6 ký tự';
    else if (!/[A-Z]/.test(forgotNewPass)) errs.newPassword = 'Mật khẩu phải có ít nhất 1 chữ hoa';
    else if (!/[a-z]/.test(forgotNewPass)) errs.newPassword = 'Mật khẩu phải có ít nhất 1 chữ thường';
    else if (!/[0-9]/.test(forgotNewPass)) errs.newPassword = 'Mật khẩu phải có ít nhất 1 chữ số';
    if (forgotNewPass !== forgotConfirmPass) errs.confirmPassword = 'Mật khẩu xác nhận không khớp';
    if (Object.keys(errs).length > 0) { setForgotErrors(errs); return; }
    setForgotLoading(true);
    try {
      const res = await authService.resetPassword({
        email: forgotEmail.trim(),
        resetToken: forgotOtp.trim(),
        newPassword: forgotNewPass,
      });
      if (res.isSuccess) {
        setForgotSuccess('Đặt lại mật khẩu thành công! Hãy đăng nhập với mật khẩu mới.');
        setTimeout(() => setForgotVisible(false), 2000);
      } else {
        if (res.validationErrors) {
          const mapped: Record<string, string> = {};
          for (const [k, v] of Object.entries(res.validationErrors)) {
            mapped[k.toLowerCase()] = (v as string[]).join(', ');
          }
          setForgotErrors(mapped);
        } else {
          setForgotErrors({ general: res.message || 'Mã OTP không hợp lệ hoặc đã hết hạn' });
        }
      }
    } catch {
      setForgotErrors({ general: 'Đã xảy ra lỗi, vui lòng thử lại' });
    } finally {
      setForgotLoading(false);
    }
  };

  // Load saved credentials on mount
  useEffect(() => {
    authService.getSavedCredentials().then((saved) => {
      if (saved) {
        setEmail(saved.email);
        setPassword(saved.password);
        setRememberMe(true);
      }
    });
  }, []);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entry animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse animation for glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handleLogin = async () => {
    // Client-side validation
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
        // Lưu hoặc xóa thông tin đăng nhập tùy theo checkbox
        if (rememberMe) {
          await authService.saveCredentials(email, password);
        } else {
          await authService.clearSavedCredentials();
        }
      } else {
        // Parse backend validation errors if available
        if (result.validationErrors) {
          const backendErrors = parseBackendValidationErrors(result.validationErrors);
          setErrors(backendErrors);
        } else {
          // General error message
          setErrors({ general: result.message });
        }
      }
      // Nếu thành công, AuthContext sẽ tự động cập nhật isAuthenticated
      // và navigation sẽ được xử lý bởi navigator
    } catch (error: any) {
      setErrors({ general: error.message || 'Đã xảy ra lỗi khi đăng nhập' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={darkColors.statusBarBg} />
      <View style={styles.container}>
        {/* Background Image with overlay */}
        <ImageBackground
          source={require('../../assets/images/LoginBackground.jpg')}
          style={styles.backgroundImage}
          resizeMode="cover"
        >
          <LinearGradient
            colors={['rgba(13, 13, 13, 0.4)', 'rgba(13, 13, 13, 0.85)']}
            style={StyleSheet.absoluteFill}
          />
        </ImageBackground>

        {/* Glow effect */}
        <Animated.View
          style={[
            styles.glowEffect,
            {
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />

        <KeyboardAvoidingView
          style={styles.content}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              }}
            >


              {/* Header */}
              <View style={styles.header}>
                <Text style={[styles.title, { color: Primary[400] }]}>
                  Chào mừng trở lại
                </Text>
                <Text style={styles.subtitle}>
                  Đăng nhập để theo dõi cập nhật tài chính hàng ngày
                </Text>
              </View>

              {/* Form */}
              <View style={styles.form}>
                {/* General Error Message */}
                {errors.general ? (
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>{errors.general}</Text>
                  </View>
                ) : null}

                {/* Email Input */}
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>EMAIL</Text>
                  <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                    <View style={styles.inputIcon}>
                      <Text style={styles.iconText}>✉️</Text>
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Địa chỉ email của bạn"
                      placeholderTextColor="rgba(255, 255, 255, 0.3)"
                      value={email}
                      onChangeText={(text) => {
                        setEmail(text);
                        // Clear error khi user bắt đầu nhập
                        if (errors.email) {
                          setErrors(prev => ({ ...prev, email: '' }));
                        }
                      }}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                  {errors.email ? (
                    <Text style={styles.fieldErrorText}>{errors.email}</Text>
                  ) : null}
                </View>

                {/* Password Input */}
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>MẬT KHẨU</Text>
                  <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
                    <View style={styles.inputIcon}>
                      <Text style={styles.iconText}>🔒</Text>
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Nhập mật khẩu"
                      placeholderTextColor="rgba(255, 255, 255, 0.3)"
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        // Clear error khi user bắt đầu nhập
                        if (errors.password) {
                          setErrors(prev => ({ ...prev, password: '' }));
                        }
                      }}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      style={styles.eyeIcon}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Text style={styles.eyeIconText}>
                        {showPassword ? '👁️' : '👁️‍🗨️'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {errors.password ? (
                    <Text style={styles.fieldErrorText}>{errors.password}</Text>
                  ) : null}
                </View>

                {/* Remember & Forgot */}
                <View style={styles.optionsRow}>
                  <TouchableOpacity
                    style={styles.checkboxContainer}
                    onPress={() => setRememberMe(!rememberMe)}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        rememberMe && styles.checkboxChecked,
                      ]}
                    >
                      {rememberMe && (
                        <Text style={styles.checkmark}>✓</Text>
                      )}
                    </View>
                    <Text style={styles.checkboxLabel}>Ghi nhớ đăng nhập</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={openForgot}>
                    <Text style={styles.forgotText}>Quên mật khẩu?</Text>
                  </TouchableOpacity>
                </View>

                {/* Login Button */}
                <TouchableOpacity
                  style={styles.loginButton}
                  onPress={handleLogin}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[Primary[600], '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.loginButtonGradient}
                  >
                    {isLoading ? (
                      <View style={styles.loadingContainer}>
                        <Spinner />
                      </View>
                    ) : (
                      <Text style={styles.loginButtonText}>Đăng nhập</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Register Link */}
              <View style={styles.registerContainer}>
                <Text style={styles.registerText}>Chưa có tài khoản? </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                  <Text style={styles.registerLink}>Đăng ký ngay</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      {/* Forgot Password Modal */}
      <Modal
        visible={forgotVisible}
        transparent={false}
        animationType="slide"
        onRequestClose={() => setForgotVisible(false)}
      >
        <View style={styles.fpContainer}>
          <StatusBar barStyle="light-content" backgroundColor={darkColors.statusBarBg} />

          {/* Header */}
          <View style={styles.fpHeader}>
            <TouchableOpacity
              onPress={() => forgotStep === 2 ? setForgotStep(1) : setForgotVisible(false)}
              style={styles.fpBackBtn}
            >
              <Text style={styles.fpBackText}>{forgotStep === 2 ? '← Quay lại' : '✕'}</Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }} />
          </View>

          <ScrollView
            contentContainerStyle={styles.fpScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Icon */}
            <View style={styles.fpIconWrap}>
              <LinearGradient
                colors={[Primary[700], Primary[500]]}
                style={styles.fpIconGradient}
              >
                <Text style={styles.fpIcon}>{forgotStep === 1 ? '🔑' : '📩'}</Text>
              </LinearGradient>
            </View>

            {/* Title */}
            <Text style={styles.fpTitle}>
              {forgotStep === 1 ? 'Quên mật khẩu?' : 'Nhập mã OTP'}
            </Text>
            <Text style={styles.fpSubtitle}>
              {forgotStep === 1
                ? 'Nhập email đăng ký để nhận mã OTP đặt lại mật khẩu'
                : `Mã OTP đã được gửi đến\n${forgotEmail}`}
            </Text>

            {/* General Error */}
            {forgotErrors.general ? (
              <View style={styles.fpErrorBox}>
                <Text style={styles.fpErrorText}>{forgotErrors.general}</Text>
              </View>
            ) : null}

            {/* Success */}
            {forgotSuccess ? (
              <View style={styles.fpSuccessBox}>
                <Text style={styles.fpSuccessText}>{forgotSuccess}</Text>
              </View>
            ) : null}

            {/* Step 1: Email */}
            {forgotStep === 1 && (
              <View style={styles.fpForm}>
                <Text style={styles.fpLabel}>EMAIL</Text>
                <View style={[styles.fpInputWrap, forgotErrors.email && styles.fpInputError]}>
                  <Text style={styles.fpInputIcon}>✉️</Text>
                  <TextInput
                    style={styles.fpInput}
                    placeholder="Email đã đăng ký"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={forgotEmail}
                    onChangeText={(t) => { setForgotEmail(t); setForgotErrors(p => ({ ...p, email: '' })); }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoFocus
                  />
                </View>
                {forgotErrors.email ? <Text style={styles.fpFieldError}>{forgotErrors.email}</Text> : null}

                <TouchableOpacity
                  style={styles.fpBtn}
                  onPress={handleSendOtp}
                  disabled={forgotLoading}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[Primary[600], '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.fpBtnGradient}
                  >
                    {forgotLoading
                      ? <Spinner />
                      : <Text style={styles.fpBtnText}>Gửi mã OTP</Text>}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {/* Step 2: OTP + New Password */}
            {forgotStep === 2 && (
              <View style={styles.fpForm}>
                {/* OTP */}
                <Text style={styles.fpLabel}>MÃ OTP</Text>
                <View style={[styles.fpInputWrap, forgotErrors.otp && styles.fpInputError]}>
                  <Text style={styles.fpInputIcon}>🔢</Text>
                  <TextInput
                    style={[styles.fpInput, styles.fpOtpInput]}
                    placeholder="6 ký tự"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={forgotOtp}
                    onChangeText={(t) => { setForgotOtp(t); setForgotErrors(p => ({ ...p, otp: '' })); }}
                    keyboardType="default"
                    autoCapitalize="characters"
                    maxLength={6}
                    autoFocus
                  />
                </View>
                {forgotErrors.otp ? <Text style={styles.fpFieldError}>{forgotErrors.otp}</Text> : null}

                {/* New Password */}
                <Text style={[styles.fpLabel, { marginTop: 16 }]}>MẬT KHẨU MỚI</Text>
                <View style={[styles.fpInputWrap, forgotErrors.newpassword && styles.fpInputError]}>
                  <Text style={styles.fpInputIcon}>🔒</Text>
                  <TextInput
                    style={styles.fpInput}
                    placeholder="Tối thiểu 6 ký tự, chữ hoa, thường, số"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={forgotNewPass}
                    onChangeText={(t) => { setForgotNewPass(t); setForgotErrors(p => ({ ...p, newPassword: '' })); }}
                    secureTextEntry={!forgotShowPass}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity onPress={() => setForgotShowPass(!forgotShowPass)} style={styles.fpEye}>
                    <Text style={styles.fpEyeText}>{forgotShowPass ? '👁️' : '👁️‍🗨️'}</Text>
                  </TouchableOpacity>
                </View>
                {forgotErrors.newPassword ? <Text style={styles.fpFieldError}>{forgotErrors.newPassword}</Text> : null}

                {/* Confirm Password */}
                <Text style={[styles.fpLabel, { marginTop: 16 }]}>XÁC NHẬN MẬT KHẨU</Text>
                <View style={[styles.fpInputWrap, forgotErrors.confirmPassword && styles.fpInputError]}>
                  <Text style={styles.fpInputIcon}>🔐</Text>
                  <TextInput
                    style={styles.fpInput}
                    placeholder="Nhập lại mật khẩu mới"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={forgotConfirmPass}
                    onChangeText={(t) => { setForgotConfirmPass(t); setForgotErrors(p => ({ ...p, confirmPassword: '' })); }}
                    secureTextEntry={!forgotShowPass}
                    autoCapitalize="none"
                  />
                </View>
                {forgotErrors.confirmPassword ? <Text style={styles.fpFieldError}>{forgotErrors.confirmPassword}</Text> : null}

                <TouchableOpacity
                  style={styles.fpBtn}
                  onPress={handleResetPassword}
                  disabled={forgotLoading}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[Primary[600], '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.fpBtnGradient}
                  >
                    {forgotLoading
                      ? <Spinner />
                      : <Text style={styles.fpBtnText}>Đặt lại mật khẩu</Text>}
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.fpResendBtn}
                  onPress={() => { setForgotStep(1); setForgotOtp(''); setForgotErrors({}); setForgotSuccess(''); }}
                  disabled={forgotLoading}
                >
                  <Text style={styles.fpResendText}>Gửi lại mã OTP</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: darkColors.bgScreen,
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
  },
  backgroundOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Neutral.black,
  },
  glowEffect: {
    position: 'absolute',
    top: '-10%',
    left: '-20%',
    width: '140%',
    height: '60%',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 9999,
    opacity: 0.3,
  },
  content: {
    flex: 1,
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing[6],
    paddingTop: Platform.OS === 'ios' ? 80 : 60,
    paddingBottom: 40,
  },
  backButton: {
    marginBottom: Spacing[10],
  },
  header: {
    marginTop: Spacing[6],
    marginBottom: Spacing[8],
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Neutral.white,
    marginBottom: Spacing[2],
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(156, 163, 175, 1)',
    lineHeight: 20,
  },
  form: {
    marginBottom: Spacing[10],
  },
  inputContainer: {
    marginBottom: Spacing[6],
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(16, 185, 129, 0.8)',
    marginBottom: Spacing[2],
    letterSpacing: 1.5,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    paddingHorizontal: Spacing[4],
    height: 56,
  },
  inputIcon: {
    marginRight: Spacing[3],
    width: 20,
    alignItems: 'center',
  },
  iconText: {
    fontSize: 18,
    opacity: 0.5,
  },
  input: {
    flex: 1,
    color: Neutral.white,
    fontSize: 14,
    height: '100%',
  },
  eyeIcon: {
    padding: Spacing[2],
    width: 40,
    alignItems: 'center',
  },
  eyeIconText: {
    fontSize: 18,
    opacity: 0.5,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[6],
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(75, 85, 99, 1)',
    backgroundColor: 'transparent',
    marginRight: Spacing[2],
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: Primary[600],
    borderColor: Primary[600],
  },
  checkmark: {
    color: Neutral.white,
    fontSize: 10,
    fontWeight: '700',
  },
  checkboxLabel: {
    fontSize: 12,
    color: 'rgba(156, 163, 175, 1)',
  },
  forgotText: {
    fontSize: 12,
    color: Primary[500],
    fontWeight: '600',
  },
  loginButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Primary[900],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  loginButtonGradient: {
    paddingVertical: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderTopColor: Neutral.white,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Neutral.white,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing[10],
    marginBottom: Spacing[8],
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  dividerText: {
    fontSize: 10,
    color: 'rgba(107, 114, 128, 1)',
    marginHorizontal: Spacing[4],
    fontWeight: '600',
    letterSpacing: 2,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    paddingVertical: Spacing[4],
    height: 56,
    marginBottom: Spacing[10],
  },
  googleIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Neutral.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing[3],
  },
  googleG: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(229, 231, 235, 1)',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: Spacing[8],
  },
  registerText: {
    fontSize: 14,
    color: 'rgba(107, 114, 128, 1)',
  },
  registerLink: {
    fontSize: 14,
    color: Primary[500],
    fontWeight: '700',
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 12,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  errorText: {
    color: Semantic.danger,
    fontSize: 13,
    textAlign: 'center',
  },
  inputWrapperError: {
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  fieldErrorText: {
    color: Semantic.danger,
    fontSize: 12,
    marginTop: Spacing[1],
    marginLeft: Spacing[2],
  },
  // Forgot Password Modal
  fpContainer: {
    flex: 1,
    backgroundColor: darkColors.bgScreen,
  },
  fpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[5],
    paddingTop: Platform.OS === 'ios' ? 56 : 36,
    paddingBottom: Spacing[3],
  },
  fpBackBtn: {
    paddingVertical: Spacing[2],
    paddingRight: Spacing[4],
  },
  fpBackText: {
    color: Primary[400],
    fontSize: 15,
    fontWeight: '600',
  },
  fpScroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing[6],
    paddingTop: Spacing[4],
    paddingBottom: 48,
  },
  fpIconWrap: {
    alignItems: 'center',
    marginBottom: Spacing[6],
  },
  fpIconGradient: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fpIcon: {
    fontSize: 32,
  },
  fpTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Neutral.white,
    textAlign: 'center',
    marginBottom: Spacing[2],
  },
  fpSubtitle: {
    fontSize: 13,
    color: 'rgba(156,163,175,1)',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing[6],
  },
  fpErrorBox: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
    borderRadius: 12,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  fpErrorText: {
    color: Semantic.danger,
    fontSize: 13,
    textAlign: 'center',
  },
  fpSuccessBox: {
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.3)',
    borderRadius: 12,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  fpSuccessText: {
    color: Primary[400],
    fontSize: 13,
    textAlign: 'center',
  },
  fpForm: {
    width: '100%',
  },
  fpLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(16,185,129,0.8)',
    marginBottom: Spacing[2],
    letterSpacing: 1.5,
  },
  fpInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingHorizontal: Spacing[4],
    height: 56,
  },
  fpInputError: {
    borderColor: 'rgba(239,68,68,0.5)',
  },
  fpInputIcon: {
    fontSize: 18,
    opacity: 0.5,
    marginRight: Spacing[3],
    width: 22,
    textAlign: 'center',
  },
  fpInput: {
    flex: 1,
    color: Neutral.white,
    fontSize: 14,
    height: '100%',
  },
  fpOtpInput: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 4,
  },
  fpEye: {
    padding: Spacing[2],
    width: 40,
    alignItems: 'center',
  },
  fpEyeText: {
    fontSize: 18,
    opacity: 0.5,
  },
  fpFieldError: {
    color: Semantic.danger,
    fontSize: 12,
    marginTop: Spacing[1],
    marginLeft: Spacing[2],
    marginBottom: Spacing[1],
  },
  fpBtn: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: Spacing[5],
    shadowColor: Primary[900],
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  fpBtnGradient: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fpBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Neutral.white,
    letterSpacing: 0.5,
  },
  fpResendBtn: {
    marginTop: Spacing[5],
    alignItems: 'center',
    paddingVertical: Spacing[3],
  },
  fpResendText: {
    fontSize: 14,
    color: Primary[400],
    fontWeight: '600',
  },
});
