/**
 * UserProfileScreen - Trang Người Dùng
 * Hiển thị thông tin và cài đặt tài khoản
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  RefreshControl,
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
import * as Linking from 'expo-linking';
import { Primary, Neutral, Semantic, darkColors, Gradients } from '@/constants';

import Svg, { Path, Circle } from 'react-native-svg';
import { useAuth, useTheme } from '@/context';
import { useLanguage } from '@/context';
import { LogoutConfirmDialog } from '@/components/more';
import { userService } from '@/services/rest';
import { getTelegramStartLink, buildTelegramUrl } from '@/services/rest/telegramService';
import { EXPO_PUBLIC_API_URL } from '@env';

const API_ORIGIN = EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro';

function avatarDownloadUrl(userId: string, bust: number): string {
  return `${API_ORIGIN}/api/v1/files/download?category=3&entityId=${userId}&t=${bust}`;
}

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
  const [avatarBust, setAvatarBust] = useState(Date.now());
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [connectingTelegram, setConnectingTelegram] = useState(false);
  const [refreshingProfile, setRefreshingProfile] = useState(false);
  const telegramPendingRef = useRef(false);

  const handlePullRefresh = async () => {
    setRefreshingProfile(true);
    await refreshUser();
    setRefreshingProfile(false);
  };

  // Re-fetch user when returning from Telegram after linking
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && telegramPendingRef.current) {
        telegramPendingRef.current = false;
        void refreshUser();
      }
    });
    return () => sub.remove();
  }, [refreshUser]);

  const handleLogout = async () => {
    setShowLogoutDialog(false);
    await logout();
  };

  const handleConnectTelegram = async () => {
    setConnectingTelegram(true);
    try {
      const dto = await getTelegramStartLink();
      const url = buildTelegramUrl(dto);
      if (!url) {
        Alert.alert('Lỗi', 'Không tìm thấy liên kết Telegram hợp lệ');
        return;
      }
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        telegramPendingRef.current = true;
        await Linking.openURL(url);
      } else {
        Alert.alert('Lỗi', 'Không thể mở Telegram. Vui lòng cài đặt ứng dụng Telegram và thử lại.');
      }
    } catch (error) {
      Alert.alert('Lỗi', error instanceof Error ? error.message : 'Không thể kết nối Telegram');
    } finally {
      setConnectingTelegram(false);
    }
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

  const subscriptionKey = user?.subscriptionLevel?.toLowerCase();
  const subscriptionLabel = subscriptionKey
    ? ((strings.subscription as Record<string, string>)[subscriptionKey] ?? user.subscriptionLevel)
    : strings.subscription.free;

  const displayName = user?.fullName ?? strings.profile.defaultUser;
  const displayEmail = user?.email ?? '';
  const isTelegramLinked = Boolean(user?.isTelegramLinked && user?.telegramChatId);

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
                  style={{ borderRadius: 8 }}
                >
                  {locale === lang ? (
                    <LinearGradient
                      colors={Gradients.primaryTeal}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 }}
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

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshingProfile}
                onRefresh={() => void handlePullRefresh()}
                tintColor={Primary[500]}
                colors={[Primary[500]]}
              />
            }
          >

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

            {/* ── Liên kết ── */}
            <SectionCard title={strings.profile.sectionIntegrations}>
              <View style={{
                flexDirection: 'row', alignItems: 'center',
                paddingVertical: 14, paddingHorizontal: 16,
              }}>
                {/* Icon */}
                <View style={{
                  width: 36, height: 36, borderRadius: 10,
                  backgroundColor: 'rgba(34,197,94,0.12)',
                  alignItems: 'center', justifyContent: 'center',
                  marginRight: 14,
                }}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.14-.07-.2-.08-.06-.19-.04-.27-.02-.12.02-1.96 1.25-5.54 3.69-.52.36-1 .53-1.42.52-.47-.01-1.37-.26-2.03-.48-.82-.27-1.47-.42-1.42-.88.03-.25.38-.51 1.07-.78 4.19-1.82 6.98-3.02 8.38-3.6 3.99-1.66 4.82-1.95 5.36-1.96.12 0 .38.03.55.17.14.12.18.28.2.45-.02.07-.02.16-.03.21z" fill="#22c55e" />
                  </Svg>
                </View>

                {/* Info */}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: '600', marginBottom: 2 }}>
                    {strings.profile.telegram}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {isTelegramLinked
                      ? `${strings.profile.telegramChatId}: ${user?.telegramChatId}`
                      : strings.profile.telegramDesc}
                  </Text>
                </View>

                {/* Status + action */}
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <View style={{
                    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3,
                    backgroundColor: isTelegramLinked ? 'rgba(34,197,94,0.15)' : 'rgba(245,158,11,0.15)',
                    borderWidth: 1,
                    borderColor: isTelegramLinked ? 'rgba(34,197,94,0.4)' : 'rgba(245,158,11,0.4)',
                  }}>
                    <Text style={{
                      fontSize: 11, fontWeight: '700',
                      color: isTelegramLinked ? '#22c55e' : '#f59e0b',
                    }}>
                      {isTelegramLinked ? strings.profile.telegramLinked : strings.profile.telegramNotLinked}
                    </Text>
                  </View>

                  {!isTelegramLinked && (
                    <TouchableOpacity
                      onPress={handleConnectTelegram}
                      disabled={connectingTelegram}
                      activeOpacity={0.7}
                      style={{ borderRadius: 8, opacity: connectingTelegram ? 0.5 : 1 }}
                    >
                      <LinearGradient
                        colors={Gradients.primaryTeal}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={{ borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}
                      >
                        <Text style={{ color: 'white', fontSize: 11, fontWeight: '700' }}>
                          {connectingTelegram ? strings.profile.telegramConnecting : strings.profile.telegramConnect}
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </SectionCard>

            {/* ── Bảo mật ── */}
            <SectionCard title="Bảo mật">
              <TouchableOpacity
                onPress={() => navigation.navigate('ChangePassword')}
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
                activeOpacity={0.8}
                style={{ borderRadius: 14 }}
              >
                <LinearGradient
                  colors={Gradients.dangerDeep}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={{
                    borderRadius: 14, paddingVertical: 15,
                    flexDirection: 'row', alignItems: 'center',
                    justifyContent: 'center', gap: 8,
                  }}
                >
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" fill="white" />
                  </Svg>
                  <Text style={{ color: 'white', fontSize: 15, fontWeight: '700' }}>{strings.profile.logout}</Text>
                </LinearGradient>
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
    </>
  );
};
