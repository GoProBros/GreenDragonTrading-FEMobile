/**
 * ForgotPasswordModal — Full-screen 2-step flow (email → OTP + new password).
 *
 * State and handlers are owned by `useForgotPasswordFlow`.
 */

import React from 'react';
import {
  Modal,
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
import { BorderRadius, Neutral, Primary, Semantic, Spacing, darkColors, Gradients } from '@/constants';
import type { UseForgotPasswordFlowResult } from '@/hooks/auth';
import { Spinner } from './Spinner';

interface ForgotPasswordModalProps {
  flow: UseForgotPasswordFlowResult;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({ flow }) => {
  const {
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
    close,
    goToStep,
    setEmail,
    setOtp,
    setNewPassword,
    setConfirmPassword,
    toggleShowPassword,
    clearFieldError,
    sendOtp,
    resetPassword,
    resendOtp,
  } = flow;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      onRequestClose={close}
    >
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={darkColors.statusBarBg} />

        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => (step === 2 ? goToStep(1) : close())}
            style={styles.backBtn}
          >
            <Text style={styles.backText}>{step === 2 ? '← Quay lại' : '✕'}</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.iconWrap}>
            <LinearGradient colors={[Primary[700], Primary[500]]} style={styles.iconGradient}>
              <Text style={styles.icon}>{step === 1 ? '🔑' : '📩'}</Text>
            </LinearGradient>
          </View>

          <Text style={styles.title}>{step === 1 ? 'Quên mật khẩu?' : 'Nhập mã OTP'}</Text>
          <Text style={styles.subtitle}>
            {step === 1
              ? 'Nhập email đăng ký để nhận mã OTP đặt lại mật khẩu'
              : `Mã OTP đã được gửi đến\n${email}`}
          </Text>

          {errors.general ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errors.general}</Text>
            </View>
          ) : null}

          {successMessage ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          ) : null}

          {step === 1 && (
            <View style={styles.form}>
              <Text style={styles.label}>EMAIL</Text>
              <View style={[styles.inputWrap, errors.email && styles.inputError]}>
                <Text style={styles.inputIcon}>✉️</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Email đã đăng ký"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    clearFieldError('email');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                />
              </View>
              {errors.email ? <Text style={styles.fieldError}>{errors.email}</Text> : null}

              <TouchableOpacity
                style={styles.btn}
                onPress={() => void sendOtp()}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={Gradients.primaryTeal}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.btnGradient}
                >
                  {isLoading ? <Spinner /> : <Text style={styles.btnText}>Gửi mã OTP</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}

          {step === 2 && (
            <View style={styles.form}>
              <Text style={styles.label}>MÃ OTP</Text>
              <View style={[styles.inputWrap, errors.otp && styles.inputError]}>
                <Text style={styles.inputIcon}>🔢</Text>
                <TextInput
                  style={[styles.input, styles.otpInput]}
                  placeholder="6 ký tự"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={otp}
                  onChangeText={(t) => {
                    setOtp(t);
                    clearFieldError('otp');
                  }}
                  keyboardType="default"
                  autoCapitalize="characters"
                  maxLength={6}
                  autoFocus
                />
              </View>
              {errors.otp ? <Text style={styles.fieldError}>{errors.otp}</Text> : null}

              <Text style={[styles.label, { marginTop: 16 }]}>MẬT KHẨU MỚI</Text>
              <View style={[styles.inputWrap, errors.newpassword && styles.inputError]}>
                <Text style={styles.inputIcon}>🔒</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Tối thiểu 6 ký tự, chữ hoa, thường, số"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={newPassword}
                  onChangeText={(t) => {
                    setNewPassword(t);
                    clearFieldError('newPassword');
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={toggleShowPassword} style={styles.eye}>
                  <Text style={styles.eyeText}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
                </TouchableOpacity>
              </View>
              {errors.newPassword ? <Text style={styles.fieldError}>{errors.newPassword}</Text> : null}

              <Text style={[styles.label, { marginTop: 16 }]}>XÁC NHẬN MẬT KHẨU</Text>
              <View style={[styles.inputWrap, errors.confirmPassword && styles.inputError]}>
                <Text style={styles.inputIcon}>🔐</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Nhập lại mật khẩu mới"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={confirmPassword}
                  onChangeText={(t) => {
                    setConfirmPassword(t);
                    clearFieldError('confirmPassword');
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
              </View>
              {errors.confirmPassword ? (
                <Text style={styles.fieldError}>{errors.confirmPassword}</Text>
              ) : null}

              <TouchableOpacity
                style={styles.btn}
                onPress={() => void resetPassword()}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={Gradients.primaryTeal}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.btnGradient}
                >
                  {isLoading ? <Spinner /> : <Text style={styles.btnText}>Đặt lại mật khẩu</Text>}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.resendBtn}
                onPress={resendOtp}
                disabled={isLoading}
              >
                <Text style={styles.resendText}>Gửi lại mã OTP</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: darkColors.bgScreen,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[5],
    paddingTop: Platform.OS === 'ios' ? 56 : 36,
    paddingBottom: Spacing[3],
  },
  backBtn: {
    paddingVertical: Spacing[2],
    paddingRight: Spacing[4],
  },
  backText: {
    color: Primary[400],
    fontSize: 15,
    fontWeight: '600',
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing[6],
    paddingTop: Spacing[4],
    paddingBottom: 48,
  },
  iconWrap: {
    alignItems: 'center',
    marginBottom: Spacing[6],
  },
  iconGradient: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Neutral.white,
    textAlign: 'center',
    marginBottom: Spacing[2],
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(156,163,175,1)',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing[6],
  },
  errorBox: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
    borderRadius: BorderRadius.md,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  errorText: {
    color: Semantic.danger,
    fontSize: 13,
    textAlign: 'center',
  },
  successBox: {
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.3)',
    borderRadius: BorderRadius.md,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  successText: {
    color: Primary[400],
    fontSize: 13,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(16,185,129,0.8)',
    marginBottom: Spacing[2],
    letterSpacing: 1.5,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingHorizontal: Spacing[4],
    height: 56,
  },
  inputError: {
    borderColor: 'rgba(239,68,68,0.5)',
  },
  inputIcon: {
    fontSize: 18,
    opacity: 0.5,
    marginRight: Spacing[3],
    width: 22,
    textAlign: 'center',
  },
  input: {
    flex: 1,
    color: Neutral.white,
    fontSize: 14,
    height: '100%',
  },
  otpInput: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 4,
  },
  eye: {
    padding: Spacing[2],
    width: 40,
    alignItems: 'center',
  },
  eyeText: {
    fontSize: 18,
    opacity: 0.5,
  },
  fieldError: {
    color: Semantic.danger,
    fontSize: 12,
    marginTop: Spacing[1],
    marginLeft: Spacing[2],
    marginBottom: Spacing[1],
  },
  btn: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: Spacing[5],
    shadowColor: Primary[900],
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  btnGradient: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Neutral.white,
    letterSpacing: 0.5,
  },
  resendBtn: {
    marginTop: Spacing[5],
    alignItems: 'center',
    paddingVertical: Spacing[3],
  },
  resendText: {
    fontSize: 14,
    color: Primary[400],
    fontWeight: '600',
  },
});
