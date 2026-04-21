/**
 * RegisterScreen — Account creation form.
 *
 * Thin orchestrator: composes `useRegisterForm` and renders the form +
 * `PolicyModal`.
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import MaskedView from '@react-native-masked-view/masked-view';
import type { StackNavigationProp } from '@react-navigation/stack';

import { Neutral, Primary, Semantic, Spacing, darkColors, Gradients } from '@/constants';
import type { AuthStackParamList } from '@/types';
import { useRegisterForm } from '@/hooks/auth';
import { PolicyModal } from '@/components/auth';
import type { PolicyTab } from '@/components/auth';

type RegisterScreenNavigationProp = StackNavigationProp<AuthStackParamList, 'Register'>;

interface RegisterScreenProps {
  navigation: RegisterScreenNavigationProp;
}

const INPUT_GRADIENT_COLORS = ['rgba(34, 197, 94, 0.05)', 'rgba(16, 185, 129, 0.05)'] as const;

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ navigation }) => {
  const form = useRegisterForm();
  const [policyVisible, setPolicyVisible] = useState(false);
  const [policyTab, setPolicyTab] = useState<PolicyTab>('privacy');

  const openPolicy = (tab: PolicyTab) => {
    setPolicyTab(tab);
    setPolicyVisible(true);
  };

  const handleSubmit = () => {
    void form.submit(() => navigation.navigate('Login'));
  };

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
            <View>
              <View style={styles.header}>
                <MaskedView
                  maskElement={
                    <Text style={[styles.title, { backgroundColor: 'transparent' }]}>
                      Tạo tài khoản mới
                    </Text>
                  }
                >
                  <LinearGradient
                    colors={[Neutral.white, Primary[400], Primary[500]]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={[styles.title, { opacity: 0 }]}>Tạo tài khoản mới</Text>
                  </LinearGradient>
                </MaskedView>
                <Text style={styles.subtitle}>Bắt đầu hành trình đầu tư thông minh của bạn</Text>
              </View>

              <View style={styles.form}>
                {form.errors.general ? (
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>{form.errors.general}</Text>
                  </View>
                ) : null}

                {form.successMessage ? (
                  <View style={styles.successContainer}>
                    <Text style={styles.successText}>{form.successMessage}</Text>
                  </View>
                ) : null}

                {/* Full Name */}
                <FormField
                  label="HỌ VÀ TÊN"
                  icon="👤"
                  placeholder="Nguyễn Văn A"
                  value={form.fullName}
                  onChangeText={(t) => {
                    form.setFullName(t);
                    form.clearFieldError('fullName');
                  }}
                  error={form.errors.fullName}
                  autoCapitalize="words"
                />

                {/* Email */}
                <FormField
                  label="EMAIL"
                  icon="✉️"
                  placeholder="email@example.com"
                  value={form.email}
                  onChangeText={(t) => {
                    form.setEmail(t);
                    form.clearFieldError('email');
                  }}
                  error={form.errors.email}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                {/* Phone */}
                <FormField
                  label="SỐ ĐIỆN THOẠI"
                  icon="📱"
                  placeholder="0901234567"
                  value={form.phoneNumber}
                  onChangeText={(t) => {
                    form.setPhoneNumber(t);
                    form.clearFieldError('phoneNumber');
                  }}
                  error={form.errors.phoneNumber}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                />

                {/* Password */}
                <FormField
                  label="MẬT KHẨU"
                  icon="🔒"
                  placeholder="Tối thiểu 6 ký tự, bao gồm chữ hoa, thường và số"
                  value={form.password}
                  onChangeText={(t) => {
                    form.setPassword(t);
                    form.clearFieldError('password');
                  }}
                  error={form.errors.password}
                  secureTextEntry={!form.showPassword}
                  showToggle
                  toggled={form.showPassword}
                  onToggle={form.toggleShowPassword}
                  autoCapitalize="none"
                />

                {/* Confirm Password */}
                <FormField
                  label="XÁC NHẬN MẬT KHẨU"
                  icon="🔐"
                  placeholder="Nhập lại mật khẩu"
                  value={form.confirmPassword}
                  onChangeText={(t) => {
                    form.setConfirmPassword(t);
                    form.clearFieldError('confirmPassword');
                  }}
                  error={form.errors.confirmPassword}
                  secureTextEntry={!form.showConfirmPassword}
                  showToggle
                  toggled={form.showConfirmPassword}
                  onToggle={form.toggleShowConfirmPassword}
                  autoCapitalize="none"
                />

                {/* Terms */}
                <View style={styles.termsContainer}>
                  <TouchableOpacity onPress={() => form.setAgreeTerms(!form.agreeTerms)}>
                    <View style={[styles.checkbox, form.agreeTerms && styles.checkboxChecked]}>
                      {form.agreeTerms && (
                        <LinearGradient
                          colors={[Primary[600], Primary[500]]}
                          style={styles.checkboxGradient}
                        >
                          <Text style={styles.checkmark}>✓</Text>
                        </LinearGradient>
                      )}
                    </View>
                  </TouchableOpacity>
                  <Text style={styles.termsText}>
                    Tôi đồng ý với{' '}
                    <Text style={styles.termsLink} onPress={() => openPolicy('terms')}>
                      Điều khoản dịch vụ
                    </Text>
                    {' và '}
                    <Text style={styles.termsLink} onPress={() => openPolicy('privacy')}>
                      Chính sách bảo mật
                    </Text>
                  </Text>
                </View>

                {/* Submit */}
                <TouchableOpacity
                  style={styles.registerButton}
                  onPress={handleSubmit}
                  disabled={form.isLoading || !form.agreeTerms}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={
                      form.agreeTerms
                        ? [Primary[600], Gradients.primaryTeal[1], Primary[500]]
                        : ['rgba(75, 85, 99, 0.5)', 'rgba(55, 65, 81, 0.5)']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.registerButtonGradient}
                  >
                    {form.isLoading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text
                        style={[
                          styles.registerButtonText,
                          !form.agreeTerms && styles.registerButtonTextDisabled,
                        ]}
                      >
                        Tạo tài khoản
                      </Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Login Link */}
              <View style={styles.loginContainer}>
                <Text style={styles.loginText}>Đã có tài khoản? </Text>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                  <MaskedView
                    maskElement={
                      <Text style={[styles.loginLink, { backgroundColor: 'transparent' }]}>
                        Đăng nhập ngay
                      </Text>
                    }
                  >
                    <LinearGradient
                      colors={[Primary[400], Primary[500]]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <Text style={[styles.loginLink, { opacity: 0 }]}>Đăng nhập ngay</Text>
                    </LinearGradient>
                  </MaskedView>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      <PolicyModal
        visible={policyVisible}
        initialTab={policyTab}
        onClose={() => setPolicyVisible(false)}
        onAgree={() => {
          form.setAgreeTerms(true);
          setPolicyVisible(false);
        }}
      />
    </>
  );
};

interface FormFieldProps {
  label: string;
  icon: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  secureTextEntry?: boolean;
  showToggle?: boolean;
  toggled?: boolean;
  onToggle?: () => void;
}

const FormField: React.FC<FormFieldProps> = ({
  label,
  icon,
  placeholder,
  value,
  onChangeText,
  error,
  keyboardType = 'default',
  autoCapitalize,
  autoCorrect,
  secureTextEntry,
  showToggle,
  toggled,
  onToggle,
}) => (
  <View style={styles.inputContainer}>
    <Text style={styles.inputLabel}>{label}</Text>
    <View style={[styles.inputWrapper, !!error && styles.inputWrapperError]}>
      <LinearGradient
        colors={INPUT_GRADIENT_COLORS}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.inputGradient}
      >
        <View style={styles.inputIcon}>
          <Text style={styles.iconText}>{icon}</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="rgba(255, 255, 255, 0.3)"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          secureTextEntry={secureTextEntry}
        />
        {showToggle && onToggle && (
          <TouchableOpacity style={styles.eyeIcon} onPress={onToggle}>
            <Text style={styles.eyeIconText}>{toggled ? '👁️' : '👁️‍🗨️'}</Text>
          </TouchableOpacity>
        )}
      </LinearGradient>
    </View>
    {error ? <Text style={styles.fieldErrorText}>{error}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: darkColors.bgScreen,
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flex: 1,
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing[6],
    paddingTop: Platform.OS === 'ios' ? 50 : 28,
    paddingBottom: 24,
  },
  header: {
    marginTop: Spacing[2],
    marginBottom: Spacing[5],
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Neutral.white,
    marginBottom: Spacing[2],
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(156, 163, 175, 1)',
    lineHeight: 20,
  },
  form: {
    marginBottom: Spacing[5],
  },
  inputContainer: {
    marginBottom: Spacing[4],
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(16, 185, 129, 0.8)',
    marginBottom: Spacing[2],
    letterSpacing: 1.5,
  },
  inputWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  inputWrapperError: {
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  inputGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    height: 48,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  inputIcon: {
    marginRight: Spacing[3],
    width: 20,
    alignItems: 'center',
  },
  iconText: {
    fontSize: 18,
    opacity: 0.6,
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
    opacity: 0.6,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: Spacing[2],
    marginBottom: Spacing[4],
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'rgba(75, 85, 99, 1)',
    backgroundColor: 'transparent',
    marginRight: Spacing[3],
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    borderColor: Primary[500],
  },
  checkboxGradient: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmark: {
    color: Neutral.white,
    fontSize: 12,
    fontWeight: '700',
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: 'rgba(156, 163, 175, 1)',
    lineHeight: 18,
  },
  termsLink: {
    color: Primary[400],
    fontWeight: '600',
  },
  registerButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Primary[900],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  registerButtonGradient: {
    paddingVertical: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Neutral.white,
    letterSpacing: 0.5,
  },
  registerButtonTextDisabled: {
    opacity: 0.5,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: Spacing[2],
  },
  loginText: {
    fontSize: 14,
    color: 'rgba(107, 114, 128, 1)',
  },
  loginLink: {
    fontSize: 14,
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
  successContainer: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
    borderRadius: 12,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  successText: {
    color: Primary[400],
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
