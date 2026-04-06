/**
 * UserProfileScreen - Trang Người Dùng
 * Hiển thị thông tin và cài đặt tài khoản
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StatusBar,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary, Neutral } from '@/constants';
import Svg, { Path, Circle } from 'react-native-svg';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context';
import { LogoutConfirmDialog } from '@/components/ui';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getRoleColors(role: string | undefined): [string, string] {
  switch (role?.toLowerCase()) {
    case 'admin': return ['#ef4444', '#dc2626'];
    case 'premium': return ['#f59e0b', '#d97706'];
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
  const { user, logout, isLoading } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const { strings, locale, setLocale } = useLanguage();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const handleLogout = async () => {
    setShowLogoutDialog(false);
    await logout();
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
                      <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>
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

              {/* Theme toggle */}
              <TouchableOpacity
                onPress={toggleTheme}
                hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                style={{ marginLeft: 2, width: 36, height: 36, borderRadius: 18, overflow: 'hidden' }}
              >
                <LinearGradient
                  colors={isDark ? ['#38bdf8', '#6366f1'] : ['#e2e8f0', '#cbd5e1']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    {isDark ? (
                      <Path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" fill="#fff" />
                    ) : (
                      <>
                        <Path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="#0d0d0d" strokeWidth={2} strokeLinecap="round" />
                        <Path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" fill="#0d0d0d" />
                      </>
                    )}
                  </Svg>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

            {/* ── Avatar Hero ── */}
            <View style={{ alignItems: 'center', paddingTop: 32, paddingBottom: 28 }}>
              {/* Outer glow ring */}
              <View style={{
                width: 92, height: 92, borderRadius: 46,
                borderWidth: 2, borderColor: colors.borderMedium,
                padding: 3,
                marginBottom: 16,
              }}>
                <LinearGradient
                  colors={[Primary[500], '#14b8a6']}
                  style={{ flex: 1, borderRadius: 42, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800' }}>{initials}</Text>
                </LinearGradient>
              </View>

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
                  <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>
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
                      <Path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm4.24 16L12 15.45 7.77 18l1.12-4.81-3.73-3.23 4.92-.42L12 5l1.92 4.53 4.92.42-3.73 3.23L16.23 18z" fill='#f59e0b' />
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
                    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill={user?.isEmailVerified ? '#22c55e' : '#f59e0b'} />
                  </Svg>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 2 }}>
                    {strings.profile.emailVerification}
                  </Text>
                  <Text style={{ color: user?.isEmailVerified ? '#22c55e' : '#f59e0b', fontSize: 14, fontWeight: '600' }}>
                    {user?.isEmailVerified ? strings.profile.verified : strings.profile.notVerified}
                  </Text>
                </View>
                {!user?.isEmailVerified && (
                  <View style={{
                    backgroundColor: 'rgba(245,158,11,0.15)',
                    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5,
                    borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)',
                  }}>
                    <Text style={{ color: '#f59e0b', fontSize: 11, fontWeight: '700' }}>{strings.profile.verify}</Text>
                  </View>
                )}
              </View>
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
                  <Path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" fill="#ef4444" />
                </Svg>
                <Text style={{ color: '#ef4444', fontSize: 15, fontWeight: '700' }}>{strings.profile.logout}</Text>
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
