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
import { Primary } from '@/constants';
import Svg, { Path } from 'react-native-svg';
import { useAuth } from '@/context/AuthContext';
import { LogoutConfirmDialog } from '@/components/ui';

export const UserProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user, logout, isLoading } = useAuth();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const handleLogout = async () => {
    setShowLogoutDialog(false);
    await logout();
  };

  // Generate initials from fullName or email
  const initials = user?.fullName
    ? user.fullName.split(' ').filter(Boolean).slice(-2).map((w: string) => w[0].toUpperCase()).join('')
    : user?.email?.[0]?.toUpperCase() ?? '?';

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0d0d0d" translucent={false} />
      <SafeAreaView className="flex-1 bg-[#0d0d0d]">
        <LinearGradient
          colors={['#0d0d0d', '#1a1a1a']}
          className="flex-1"
        >
          {/* Header */}
          <View className="flex-row items-center px-4 py-3 border-b border-white/[0.05]">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
              style={{ marginRight: 12 }}
            >
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M15 18l-6-6 6-6"
                  stroke="#fff"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
            <Text className="text-xl font-bold text-white">Tài khoản</Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Profile Card */}
            <View className="mx-4 mt-4 mb-6">
              <View className="bg-white/[0.05] rounded-2xl p-4 border border-white/[0.08]">
                <View className="flex-row items-center">
                  <LinearGradient
                    colors={[Primary[500], '#14b8a6']}
                    className="w-16 h-16 rounded-full items-center justify-center"
                  >
                    <Text className="text-2xl font-bold text-white">{initials}</Text>
                  </LinearGradient>
                  <View className="flex-1 ml-4">
                    <Text className="text-lg font-bold text-white">{user?.fullName ?? 'Người dùng'}</Text>
                    <Text className="text-[14px] text-gray-400 mt-1">{user?.email ?? ''}</Text>
                  </View>
                </View>
                <TouchableOpacity className="mt-4 bg-white/[0.08] rounded-lg py-3 items-center">
                  <Text className="text-[15px] font-semibold text-primary-400">Chỉnh sửa hồ sơ</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Logout Button */}
            <View className="px-4 py-6">
              <TouchableOpacity
                onPress={() => setShowLogoutDialog(true)}
                className="bg-red-500/10 rounded-lg py-3 items-center border border-red-500/30"
              >
                <Text className="text-[15px] font-semibold text-red-500">Đăng xuất</Text>
              </TouchableOpacity>
            </View>

            <View className="pb-4" />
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
