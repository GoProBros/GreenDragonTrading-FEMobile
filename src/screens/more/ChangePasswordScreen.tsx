/**
 * ChangePasswordScreen — Đổi mật khẩu
 * Flow: Gửi OTP → Nhập OTP + mật khẩu mới → Thành công
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Primary, Neutral, Semantic } from '@/constants';
import { useAuth, useTheme } from '@/context';
import authService from '@/services/auth/authService';

export const ChangePasswordScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { colors } = useTheme();

  const email = user?.email ?? '';

  const [step, setStep] = useState<1 | 2>(1);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSendOtp = async () => {
    setError('');
    setSending(true);
    try {
      const res = await authService.forgotPassword({ email });
      if (res.isSuccess) {
        setStep(2);
      } else {
        setError(res.message || 'Không thể gửi mã OTP');
      }
    } catch {
      setError('Lỗi kết nối. Vui lòng thử lại.');
    } finally {
      setSending(false);
    }
  };

  const handleResetPassword = async () => {
    setError('');
    if (!otpCode.trim()) { setError('Vui lòng nhập mã OTP'); return; }
    if (newPassword.length < 6) { setError('Mật khẩu mới phải có ít nhất 6 ký tự'); return; }
    if (newPassword !== confirmPassword) { setError('Mật khẩu xác nhận không khớp'); return; }
    setSaving(true);
    try {
      const res = await authService.resetPassword({ email, resetToken: otpCode.trim(), newPassword });
      if (res.isSuccess) {
        setSuccess(true);
      } else {
        setError(res.message || 'Đặt lại mật khẩu thất bại');
      }
    } catch {
      setError('Lỗi kết nối. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleBack = useCallback(() => navigation.goBack(), [navigation]);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={colors.statusBarBg} translucent={false} />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bgScreen }}>
        <LinearGradient colors={colors.gradientScreen} style={{ flex: 1 }}>

          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.borderFaint }]}>
            <TouchableOpacity
              onPress={handleBack}
              hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
              style={styles.backBtn}
            >
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"
                  fill={colors.textSecondary}
                />
              </Svg>
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Đổi mật khẩu</Text>
            <View style={styles.headerRight} />
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {success ? (
              /* ── Success ── */
              <View style={styles.successContainer}>
                <View style={styles.successIcon}>
                  <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M5 13l4 4L19 7"
                      stroke="#22c55e"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
                <Text style={[styles.successTitle, { color: colors.textPrimary }]}>
                  Đổi mật khẩu thành công!
                </Text>
                <Text style={[styles.successSubtitle, { color: colors.textMuted }]}>
                  Mật khẩu của bạn đã được cập nhật.
                </Text>
                <TouchableOpacity
                  onPress={handleBack}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryBtnText}>Quay lại</Text>
                </TouchableOpacity>
              </View>

            ) : step === 1 ? (
              /* ── Bước 1: Gửi OTP ── */
              <>
                <View style={[styles.stepIndicator, { backgroundColor: colors.bgSubtle, borderColor: colors.borderFaint }]}>
                  <View style={[styles.stepDot, { backgroundColor: Primary[600] }]} />
                  <View style={[styles.stepDot, { backgroundColor: colors.borderMedium }]} />
                </View>

                <Text style={[styles.stepLabel, { color: colors.textMuted }]}>Bước 1 / 2</Text>
                <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>Xác minh danh tính</Text>
                <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                  Mã OTP sẽ được gửi đến email của bạn. Sau khi nhận được mã, nhập mã cùng mật khẩu mới để xác nhận.
                </Text>

                <View style={[styles.fieldCard, { backgroundColor: colors.bgCard, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>EMAIL</Text>
                  <Text style={[styles.fieldValue, { color: colors.textPrimary }]}>{email}</Text>
                </View>

                {!!error && (
                  <Text style={styles.errorText}>{error}</Text>
                )}

                <TouchableOpacity
                  onPress={handleSendOtp}
                  disabled={sending}
                  style={styles.primaryBtn}
                  activeOpacity={0.85}
                >
                  {sending
                    ? <ActivityIndicator color="#fff" size="small" />
                    : <Text style={styles.primaryBtnText}>Gửi mã OTP</Text>}
                </TouchableOpacity>
              </>

            ) : (
              /* ── Bước 2: Nhập OTP + mật khẩu mới ── */
              <>
                <View style={[styles.stepIndicator, { backgroundColor: colors.bgSubtle, borderColor: colors.borderFaint }]}>
                  <View style={[styles.stepDot, { backgroundColor: Primary[600] }]} />
                  <View style={[styles.stepDot, { backgroundColor: Primary[600] }]} />
                </View>

                <Text style={[styles.stepLabel, { color: colors.textMuted }]}>Bước 2 / 2</Text>
                <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>Đặt mật khẩu mới</Text>
                <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                  Nhập mã OTP đã được gửi đến{' '}
                  <Text style={{ fontWeight: '700', color: Primary[400] }}>{email}</Text>{' '}
                  và mật khẩu mới.
                </Text>

                {/* OTP */}
                <Text style={[styles.inputLabel, { color: colors.textMuted }]}>MÃ OTP</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.bgSubtle, borderColor: colors.borderMedium, color: colors.textPrimary }]}
                  value={otpCode}
                  onChangeText={setOtpCode}
                  placeholder="Nhập mã OTP"
                  placeholderTextColor={Neutral.gray500}
                  keyboardType="default"
                  autoCapitalize="none"
                />

                {/* New password */}
                <Text style={[styles.inputLabel, { color: colors.textMuted }]}>MẬT KHẨU MỚI</Text>
                <View style={[styles.passwordRow, { backgroundColor: colors.bgSubtle, borderColor: colors.borderMedium }]}>
                  <TextInput
                    style={[styles.passwordInput, { color: colors.textPrimary }]}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="Ít nhất 6 ký tự"
                    placeholderTextColor={Neutral.gray500}
                    secureTextEntry={!showNewPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowNewPassword(v => !v)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                      {showNewPassword ? (
                        <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22" stroke={Neutral.gray400} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      ) : (
                        <>
                          <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke={Neutral.gray400} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          <Path d="M12 9a3 3 0 100 6 3 3 0 000-6z" stroke={Neutral.gray400} strokeWidth="2" />
                        </>
                      )}
                    </Svg>
                  </TouchableOpacity>
                </View>

                {/* Confirm password */}
                <Text style={[styles.inputLabel, { color: colors.textMuted }]}>XÁC NHẬN MẬT KHẨU</Text>
                <View style={[styles.passwordRow, { backgroundColor: colors.bgSubtle, borderColor: colors.borderMedium }]}>
                  <TextInput
                    style={[styles.passwordInput, { color: colors.textPrimary }]}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Nhập lại mật khẩu mới"
                    placeholderTextColor={Neutral.gray500}
                    secureTextEntry={!showConfirmPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(v => !v)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                      {showConfirmPassword ? (
                        <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22" stroke={Neutral.gray400} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      ) : (
                        <>
                          <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke={Neutral.gray400} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          <Path d="M12 9a3 3 0 100 6 3 3 0 000-6z" stroke={Neutral.gray400} strokeWidth="2" />
                        </>
                      )}
                    </Svg>
                  </TouchableOpacity>
                </View>

                {!!error && (
                  <Text style={styles.errorText}>{error}</Text>
                )}

                <TouchableOpacity
                  onPress={handleResetPassword}
                  disabled={saving}
                  style={[styles.primaryBtn, { marginBottom: 12 }]}
                  activeOpacity={0.85}
                >
                  {saving
                    ? <ActivityIndicator color="#fff" size="small" />
                    : <Text style={styles.primaryBtnText}>Đặt lại mật khẩu</Text>}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => { setStep(1); setError(''); }}
                  style={{ alignItems: 'center', paddingVertical: 8 }}
                >
                  <Text style={{ color: colors.textMuted, fontSize: 13 }}>← Gửi lại OTP</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: {
    marginRight: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerRight: {
    width: 36,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  stepIndicator: {
    flexDirection: 'row',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 20,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  stepDesc: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 24,
  },
  fieldCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 20,
    opacity: 0.7,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
    marginBottom: 16,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 16,
    gap: 8,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  errorText: {
    color: Semantic.danger,
    fontSize: 12,
    marginBottom: 12,
  },
  primaryBtn: {
    backgroundColor: Primary[600],
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  successContainer: {
    alignItems: 'center',
    paddingTop: 40,
    gap: 16,
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(34,197,94,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
});
