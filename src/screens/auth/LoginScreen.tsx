/**
 * LoginScreen — Email/password + Google sign-in.
 *
 * Thin orchestrator: composes `useLoginForm` + `useForgotPasswordFlow`
 * and renders the form, social button, and ForgotPasswordModal.
 */

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { StackNavigationProp } from '@react-navigation/stack';

import { Neutral, Primary, Semantic, Spacing, darkColors, Gradients, Brand } from '@/constants';
import type { AuthStackParamList } from '@/types';
import { useLoginForm, useForgotPasswordFlow } from '@/hooks/auth';
import { ForgotPasswordModal, Spinner } from '@/components/auth';

type LoginScreenNavigationProp = StackNavigationProp<AuthStackParamList, 'Login'>;

interface LoginScreenProps {
  navigation: LoginScreenNavigationProp;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const form = useLoginForm();
  const forgotFlow = useForgotPasswordFlow();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 2000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
      ]),
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [fadeAnim, slideAnim, pulseAnim]);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={darkColors.statusBarBg} />
      <View style={styles.container}>
        <ImageBackground
          source={require('../../../assets/images/LoginBackground.jpg')}
          style={styles.backgroundImage}
          resizeMode="cover"
        >
          <LinearGradient
            colors={['rgba(13, 13, 13, 0.4)', 'rgba(13, 13, 13, 0.85)']}
            style={StyleSheet.absoluteFill}
          />
        </ImageBackground>

        <Animated.View style={[styles.glowEffect, { transform: [{ scale: pulseAnim }] }]} />

        <KeyboardAvoidingView
          style={styles.content}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'android' ? 0 : 0}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
          >
            <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
              <View style={styles.header}>
                <Text style={[styles.title, { color: Primary[400] }]}>Chào mừng trở lại</Text>
                <Text style={styles.subtitle}>
                  Đăng nhập để theo dõi cập nhật tài chính hàng ngày
                </Text>
              </View>

              <View style={styles.form}>
                {form.errors.general ? (
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>{form.errors.general}</Text>
                  </View>
                ) : null}

                {/* Email */}
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>EMAIL</Text>
                  <View style={[styles.inputWrapper, form.errors.email && styles.inputWrapperError]}>
                    <View style={styles.inputIcon}>
                      <Text style={styles.iconText}>✉️</Text>
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Địa chỉ email của bạn"
                      placeholderTextColor="rgba(255, 255, 255, 0.3)"
                      value={form.email}
                      onChangeText={(text) => {
                        form.setEmail(text);
                        form.clearFieldError('email');
                      }}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                  {form.errors.email ? (
                    <Text style={styles.fieldErrorText}>{form.errors.email}</Text>
                  ) : null}
                </View>

                {/* Password */}
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>MẬT KHẨU</Text>
                  <View style={[styles.inputWrapper, form.errors.password && styles.inputWrapperError]}>
                    <View style={styles.inputIcon}>
                      <Text style={styles.iconText}>🔒</Text>
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Nhập mật khẩu"
                      placeholderTextColor="rgba(255, 255, 255, 0.3)"
                      value={form.password}
                      onChangeText={(text) => {
                        form.setPassword(text);
                        form.clearFieldError('password');
                      }}
                      secureTextEntry={!form.showPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity style={styles.eyeIcon} onPress={form.toggleShowPassword}>
                      <Text style={styles.eyeIconText}>{form.showPassword ? '👁️' : '👁️‍🗨️'}</Text>
                    </TouchableOpacity>
                  </View>
                  {form.errors.password ? (
                    <Text style={styles.fieldErrorText}>{form.errors.password}</Text>
                  ) : null}
                </View>

                {/* Remember & Forgot */}
                <View style={styles.optionsRow}>
                  <TouchableOpacity style={styles.checkboxContainer} onPress={form.toggleRememberMe}>
                    <View style={[styles.checkbox, form.rememberMe && styles.checkboxChecked]}>
                      {form.rememberMe && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                    <Text style={styles.checkboxLabel}>Ghi nhớ đăng nhập</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => forgotFlow.open(form.email)}>
                    <Text style={styles.forgotText}>Quên mật khẩu?</Text>
                  </TouchableOpacity>
                </View>

                {/* Login Button */}
                <TouchableOpacity
                  style={styles.loginButton}
                  onPress={() => void form.submit()}
                  disabled={form.isLoading}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={Gradients.primaryTeal}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.loginButtonGradient}
                  >
                    {form.isLoading ? (
                      <View style={styles.loadingContainer}>
                        <Spinner />
                      </View>
                    ) : (
                      <Text style={styles.loginButtonText}>Đăng nhập</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              <View style={styles.dividerContainer}>
                <View style={styles.divider} />
                <Text style={styles.dividerText}>HOẶC</Text>
                <View style={styles.divider} />
              </View>

              <TouchableOpacity
                style={[styles.googleButton, form.isGoogleLoading && { opacity: 0.5 }]}
                onPress={() => void form.submitWithGoogle()}
                disabled={form.isGoogleLoading || form.isLoading}
                activeOpacity={0.7}
              >
                {form.isGoogleLoading ? (
                  <Spinner />
                ) : (
                  <>
                    <View style={styles.googleIconContainer}>
                      <Text style={styles.googleG}>G</Text>
                    </View>
                    <Text style={styles.googleText}>Tiếp tục với Google</Text>
                  </>
                )}
              </TouchableOpacity>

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

      <ForgotPasswordModal flow={forgotFlow} />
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
    paddingTop: Platform.OS === 'ios' ? 70 : 50,
    paddingBottom: 28,
  },
  header: {
    marginTop: Spacing[4],
    marginBottom: Spacing[5],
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
    marginBottom: Spacing[6],
  },
  inputContainer: {
    marginBottom: Spacing[5],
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
  inputWrapperError: {
    borderColor: 'rgba(239, 68, 68, 0.5)',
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
    marginBottom: Spacing[3],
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
  loginButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Neutral.white,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing[4],
    marginBottom: Spacing[4],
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
    marginBottom: Spacing[4],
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
    color: Brand.google,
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
    paddingBottom: Spacing[2],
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
  fieldErrorText: {
    color: Semantic.danger,
    fontSize: 12,
    marginTop: Spacing[1],
    marginLeft: Spacing[2],
  },
});
