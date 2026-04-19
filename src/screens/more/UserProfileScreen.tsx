/**
 * UserProfileScreen - Trang Người Dùng
 * Hiển thị thông tin và cài đặt tài khoản
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  TextInput,
  View,
  Text,
  StatusBar,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Primary, Neutral, Semantic, darkColors, Gradients } from '@/constants';
import Svg, { Path, Circle } from 'react-native-svg';
import { useAuth, useTheme } from '@/context';
import { useLanguage } from '@/context';
import { LogoutConfirmDialog } from '@/components/more';
import authService from '@/services/auth/authService';
import { userService } from '@/services/rest';
import { EXPO_PUBLIC_API_URL } from '@env';

const API_ORIGIN = EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro';

function avatarDownloadUrl(userId: string, bust: number): string {
  return `${API_ORIGIN}/api/v1/files/download?category=3&entityId=${userId}&t=${bust}`;
}

// ─── ChangePasswordModal ───────────────────────────────────────────────────────

interface ChangePasswordModalProps {
  visible: boolean;
  email: string;
  onClose: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ visible, email, onClose }) => {
  const { colors } = useTheme();
  const [step, setStep] = useState<1 | 2>(1);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const reset = useCallback(() => {
    setStep(1);
    setSending(false);
    setSaving(false);
    setOtpCode('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess(false);
  }, []);

  const handleClose = () => { reset(); onClose(); };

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

  const inputStyle = {
    backgroundColor: colors.bgSubtle,
    borderColor: colors.borderMedium,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.textPrimary,
    fontSize: 14,
    marginBottom: 12,
  } as const;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <View style={{ flex: 1, backgroundColor: colors.bgScreen }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12,
          borderBottomWidth: 1, borderBottomColor: colors.borderSubtle,
        }}>
          <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '700' }}>Đổi mật khẩu</Text>
          <TouchableOpacity onPress={handleClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path d="M6 18L18 6M6 6l12 12" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          {success ? (
            <View style={{ alignItems: 'center', paddingTop: 40, gap: 16 }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(34,197,94,0.15)', alignItems: 'center', justifyContent: 'center' }}>
                <Svg width={32} height={32} viewBox="0 0 24 24" fill="none">
                  <Path d="M5 13l4 4L19 7" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </View>
              <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '700' }}>Đổi mật khẩu thành công!</Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center' }}>
                Mật khẩu của bạn đã được cập nhật.
              </Text>
              <TouchableOpacity
                onPress={handleClose}
                style={{ marginTop: 8, backgroundColor: Primary[600], borderRadius: 12, paddingVertical: 13, paddingHorizontal: 32 }}
              >
                <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Đóng</Text>
              </TouchableOpacity>
            </View>
          ) : step === 1 ? (
            <>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 20, lineHeight: 20 }}>
                Mã OTP sẽ được gửi đến email của bạn. Sau khi nhận được mã, nhập mã cùng mật khẩu mới để xác nhận.
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6 }}>
                Email
              </Text>
              <View style={[inputStyle, { marginBottom: 20, opacity: 0.6 }]}>
                <Text style={{ color: colors.textPrimary, fontSize: 14 }}>{email}</Text>
              </View>
              {!!error && (
                <Text style={{ color: Semantic.danger, fontSize: 12, marginBottom: 12 }}>{error}</Text>
              )}
              <TouchableOpacity
                onPress={handleSendOtp}
                disabled={sending}
                style={{ backgroundColor: Primary[600], borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}
              >
                {sending
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Gửi mã OTP</Text>}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 20, lineHeight: 20 }}>
                Nhập mã OTP đã được gửi đến <Text style={{ fontWeight: '700', color: Primary[400] }}>{email}</Text> và mật khẩu mới.
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6 }}>
                Mã OTP
              </Text>
              <TextInput
                style={inputStyle}
                value={otpCode}
                onChangeText={setOtpCode}
                placeholder="Nhập mã OTP"
                placeholderTextColor={colors.textMuted}
                keyboardType="default"
                autoCapitalize="none"
              />
              <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6 }}>
                Mật khẩu mới
              </Text>
              <TextInput
                style={inputStyle}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Ít nhất 6 ký tự"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
              />
              <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6 }}>
                Xác nhận mật khẩu
              </Text>
              <TextInput
                style={inputStyle}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Nhập lại mật khẩu mới"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
              />
              {!!error && (
                <Text style={{ color: Semantic.danger, fontSize: 12, marginBottom: 12 }}>{error}</Text>
              )}
              <TouchableOpacity
                onPress={handleResetPassword}
                disabled={saving}
                style={{ backgroundColor: Primary[600], borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 12 }}
              >
                {saving
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Đặt lại mật khẩu</Text>}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setStep(1); setError(''); }} style={{ alignItems: 'center' }}>
                <Text style={{ color: colors.textMuted, fontSize: 13 }}>← Gửi lại OTP</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getRoleColors(role: string | undefined): readonly [string, string] {
  switch (role?.toLowerCase()) {
    case 'admin': return Gradients.dangerDeep;
    case 'premium': return [Semantic.warning, '#d97706'];
    default: return [Primary[600], Primary[700]];
  }
}

// ─── Info Row ─────────────────────────────────────────────────────────────────

interface InfoRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueColor?: string;
}

const InfoRow: React.FC<InfoRowProps> = ({ icon, label, value, valueColor }) => {
  const { colors } = useTheme();
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center',
      paddingVertical: 14, paddingHorizontal: 16,
      borderBottomWidth: 1, borderBottomColor: colors.borderFaint,
    }}>
      <View style={{
        width: 36, height: 36, borderRadius: 10,
        backgroundColor: colors.bgSubtle,
        alignItems: 'center', justifyContent: 'center',
        marginRight: 14,
      }}>
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 2 }}>
          {label}
        </Text>
        <Text style={{ color: valueColor ?? colors.textPrimary, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
};

// ─── Section Card ──────────────────────────────────────────────────────────────

interface SectionCardProps {
  title: string;
  children: React.ReactNode;
}

const SectionCard: React.FC<SectionCardProps> = ({ title, children }) => {
  const { colors } = useTheme();
  return (
    <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
      <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8, marginLeft: 4 }}>
        {title}
      </Text>
      <View style={{
        backgroundColor: colors.bgCard,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        overflow: 'hidden',
      }}>
        {children}
      </View>
    </View>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────

export const UserProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user, logout, isLoading, refreshUser } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const { strings, locale, setLocale } = useLanguage();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [avatarBust, setAvatarBust] = useState(Date.now());
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleLogout = async () => {
    setShowLogoutDialog(false);
    await logout();
  };

  const handlePickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập', 'Cần cấp quyền truy cập thư viện ảnh để đổi avatar.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const uri = asset.uri;
    const mimeType = asset.mimeType ?? 'image/jpeg';
    const fileName = asset.fileName ?? `avatar_${Date.now()}.jpg`;
    setUploadingAvatar(true);
    try {
      const res = await userService.uploadAvatar(uri, mimeType, fileName);
      if (res.isSuccess) {
        setAvatarFailed(false);
        setAvatarBust(Date.now());
        await refreshUser();
      } else {
        Alert.alert('Lỗi', res.message || 'Không thể cập nhật avatar');
      }
    } catch {
      Alert.alert('Lỗi', 'Đã xảy ra lỗi khi tải ảnh lên');
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Generate initials from fullName or email
  const initials = user?.fullName
    ? user.fullName.split(' ').filter(Boolean).slice(-2).map((w: string) => w[0].toUpperCase()).join('')
    : user?.email?.[0]?.toUpperCase() ?? '?';

  const roleKey = user?.role?.toLowerCase() as 'admin' | 'premium' | 'user' | undefined;
  const roleLabel = (roleKey && roleKey in strings.role) ? strings.role[roleKey as keyof typeof strings.role] : strings.role.user;
  const roleColors = getRoleColors(user?.role);

  const subKey = user?.subscriptionLevel?.toLowerCase() as 'premium' | 'pro' | 'free' | undefined;
  const subscriptionLabel = (subKey && subKey in strings.subscription) ? strings.subscription[subKey as keyof typeof strings.subscription] : strings.subscription.free;

  const displayName = user?.fullName ?? strings.profile.defaultUser;
  const displayEmail = user?.email ?? '';

  return (
    <>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.statusBarBg} translucent={false} />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bgScreen }}>
        <LinearGradient colors={colors.gradientScreen} style={{ flex: 1 }}>

          {/* Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: 16, paddingVertical: 14,
            borderBottomWidth: 1, borderBottomColor: colors.borderSubtle,
          }}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
              style={{ marginRight: 12 }}
            >
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill={colors.textSecondary} />
              </Svg>
            </TouchableOpacity>
            <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 }}>{strings.profile.title}</Text>

            {/* Language toggle */}
            <View style={{ marginLeft: 'auto', flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              {(['vi', 'en'] as const).map(lang => (
                <TouchableOpacity
                  key={lang}
                  onPress={() => setLocale(lang)}
                  hitSlop={{ top: 8, right: 4, bottom: 8, left: 4 }}
                  style={{ overflow: 'hidden', borderRadius: 8 }}
                >
                  {locale === lang ? (
                    <LinearGradient
                      colors={['#38bdf8', '#6366f1']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={{ paddingHorizontal: 9, paddingVertical: 5 }}
                    >
                      <Text style={{ color: 'white', fontSize: 11, fontWeight: '700' }}>
                        {lang.toUpperCase()}
                      </Text>
                    </LinearGradient>
                  ) : (
                    <View style={{
                      paddingHorizontal: 9, paddingVertical: 5,
                      backgroundColor: 'transparent',
                      borderWidth: 1, borderColor: colors.borderMedium,
                      borderRadius: 8,
                    }}>
                      <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '600' }}>
                        {lang.toUpperCase()}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}

            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

            {/* ── Avatar Hero ── */}
            <View style={{ alignItems: 'center', paddingTop: 32, paddingBottom: 28 }}>
              {/* Outer glow ring */}
              <TouchableOpacity
                onPress={handlePickAvatar}
                activeOpacity={0.8}
                style={{
                  width: 92, height: 92, borderRadius: 46,
                  borderWidth: 2, borderColor: colors.borderMedium,
                  padding: 3,
                  marginBottom: 16,
                }}
              >
                {!avatarFailed && user?.id ? (
                  <View style={{ flex: 1, borderRadius: 42, overflow: 'hidden' }}>
                    <Image
                      source={{ uri: avatarDownloadUrl(user.id, avatarBust) }}
                      style={{ flex: 1 }}
                      onError={() => setAvatarFailed(true)}
                    />
                    {/* Edit overlay */}
                    <View style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      backgroundColor: 'rgba(0,0,0,0.45)',
                      alignItems: 'center', paddingVertical: 5,
                    }}>
                      <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
                        <Path d="M15.232 5.232l3.536 3.536M9 13l-4 1 1-4L16.5 1.5a2.121 2.121 0 013 3L9 13z" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </Svg>
                    </View>
                  </View>
                ) : (
                  <LinearGradient
                    colors={[Primary[500], Gradients.primaryTeal[1]]}
                    style={{ flex: 1, borderRadius: 42, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ color: 'white', fontSize: 30, fontWeight: '800' }}>{initials}</Text>
                    {/* Edit icon */}
                    <View style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      backgroundColor: 'rgba(0,0,0,0.35)',
                      alignItems: 'center', paddingVertical: 5,
                      borderBottomLeftRadius: 42, borderBottomRightRadius: 42,
                    }}>
                      <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
                        <Path d="M15.232 5.232l3.536 3.536M9 13l-4 1 1-4L16.5 1.5a2.121 2.121 0 013 3L9 13z" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </Svg>
                    </View>
                  </LinearGradient>
                )}
                {uploadingAvatar && (
                  <View style={{
                    position: 'absolute', inset: 0, borderRadius: 46,
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <ActivityIndicator color={Primary[400]} />
                  </View>
                )}
              </TouchableOpacity>

              <Text style={{ color: colors.textPrimary, fontSize: 22, fontWeight: '800', letterSpacing: -0.5, marginBottom: 4 }}>
                {displayName}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 12 }}>{displayEmail}</Text>

              {/* Role + Subscription badges */}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <LinearGradient
                  colors={roleColors}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={{ borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 }}
                >
                  <Text style={{ color: 'white', fontSize: 11, fontWeight: '700' }}>
                    {roleLabel}
                  </Text>
                </LinearGradient>

                {user?.subscriptionLevel && (
                  <View style={{
                    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4,
                    backgroundColor: colors.bgSubtle,
                    borderWidth: 1, borderColor: colors.borderMedium,
                  }}>
                    <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '600' }}>
                      {subscriptionLabel}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* ── Personal Info ── */}
            <SectionCard title={strings.profile.sectionPersonal}>
              <InfoRow
                icon={
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" fill={Primary[400]} />
                  </Svg>
                }
                label={strings.profile.fullName}
                value={user?.fullName ?? strings.common.notSet}
                valueColor={user?.fullName ? colors.textPrimary : colors.textMuted}
              />
              <InfoRow
                icon={
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" fill={Primary[400]} />
                  </Svg>
                }
                label={strings.profile.email}
                value={displayEmail}
              />
              <InfoRow
                icon={
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z" fill={Primary[400]} />
                  </Svg>
                }
                label={strings.profile.phone}
                value={user?.phoneNumber ?? strings.common.notSet}
                valueColor={user?.phoneNumber ? colors.textPrimary : colors.textMuted}
              />
            </SectionCard>

            {/* ── Account ── */}
            <SectionCard title={strings.profile.sectionAccount}>
              {user?.subscriptionLevel && (
                <InfoRow
                  icon={
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                      <Path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm4.24 16L12 15.45 7.77 18l1.12-4.81-3.73-3.23 4.92-.42L12 5l1.92 4.53 4.92.42-3.73 3.23L16.23 18z" fill={Semantic.warning} />
                    </Svg>
                  }
                  label={strings.profile.subscription}
                  value={subscriptionLabel}
                  valueColor='#fbbf24'
                />
              )}
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 }}>
                <View style={{
                  width: 36, height: 36, borderRadius: 10,
                  backgroundColor: colors.bgSubtle,
                  alignItems: 'center', justifyContent: 'center',
                  marginRight: 14,
                }}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill={user?.isEmailVerified ? Primary[500] : Semantic.warning} />
                  </Svg>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 2 }}>
                    {strings.profile.emailVerification}
                  </Text>
                  <Text style={{ color: user?.isEmailVerified ? Primary[500] : Semantic.warning, fontSize: 14, fontWeight: '600' }}>
                    {user?.isEmailVerified ? strings.profile.verified : strings.profile.notVerified}
                  </Text>
                </View>
                {!user?.isEmailVerified && (
                  <View style={{
                    backgroundColor: 'rgba(245,158,11,0.15)',
                    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5,
                    borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)',
                  }}>
                    <Text style={{ color: Semantic.warning, fontSize: 11, fontWeight: '700' }}>{strings.profile.verify}</Text>
                  </View>
                )}
              </View>
            </SectionCard>

            {/* ── Bảo mật ── */}
            <SectionCard title="Bảo mật">
              <TouchableOpacity
                onPress={() => setShowChangePassword(true)}
                style={{
                  flexDirection: 'row', alignItems: 'center',
                  paddingVertical: 14, paddingHorizontal: 16,
                }}
                activeOpacity={0.7}
              >
                <View style={{
                  width: 36, height: 36, borderRadius: 10,
                  backgroundColor: colors.bgSubtle,
                  alignItems: 'center', justifyContent: 'center',
                  marginRight: 14,
                }}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" fill={Primary[400]} />
                  </Svg>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 2 }}>
                    Mật khẩu
                  </Text>
                  <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: '600' }}>
                    Đổi mật khẩu
                  </Text>
                </View>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                  <Path d="M9 18l6-6-6-6" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </TouchableOpacity>
            </SectionCard>

            {/* ── Đăng xuất ── */}
            <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
              <TouchableOpacity
                onPress={() => setShowLogoutDialog(true)}
                style={{
                  backgroundColor: 'rgba(239,68,68,0.08)',
                  borderRadius: 14, paddingVertical: 15,
                  alignItems: 'center',
                  borderWidth: 1, borderColor: 'rgba(239,68,68,0.25)',
                  flexDirection: 'row', justifyContent: 'center', gap: 8,
                }}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                  <Path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" fill={Semantic.danger} />
                </Svg>
                <Text style={{ color: Semantic.danger, fontSize: 15, fontWeight: '700' }}>{strings.profile.logout}</Text>
              </TouchableOpacity>
            </View>

          </ScrollView>
        </LinearGradient>
      </SafeAreaView>

      <LogoutConfirmDialog
        visible={showLogoutDialog}
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutDialog(false)}
        isLoading={isLoading}
      />

      <ChangePasswordModal
        visible={showChangePassword}
        email={user?.email ?? ''}
        onClose={() => setShowChangePassword(false)}
      />
    </>
  );
};
