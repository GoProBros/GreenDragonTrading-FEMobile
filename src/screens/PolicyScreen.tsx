/**
 * PolicyScreen - Chính sách & Điều khoản
 * Hiển thị nội dung chính sách quyền riêng tư, điều khoản sử dụng, bảo mật.
 */

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/context/ThemeContext';
import { Primary } from '@/constants';
import { POLICIES, PolicyType } from '@/constants/policies';
import { RootStackParamList } from '@/types';

type PolicyScreenRoute = RouteProp<RootStackParamList, 'Policy'>;

export const PolicyScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<PolicyScreenRoute>();
  const { colors } = useTheme();

  const policyType: PolicyType = route.params?.type ?? 'privacy';
  const policy = POLICIES[policyType];

  return (
    <>
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor={colors.statusBarBg}
        translucent={false}
      />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bgScreen }}>
        <LinearGradient colors={colors.gradientScreen} style={{ flex: 1 }}>

          {/* ── Header ── */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderSubtle,
          }}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
              style={{ marginRight: 12 }}
            >
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"
                  fill={colors.textSecondary}
                />
              </Svg>
            </TouchableOpacity>
            <Text style={{
              color: colors.textPrimary,
              fontSize: 18,
              fontWeight: '800',
              letterSpacing: -0.3,
              flex: 1,
            }} numberOfLines={1}>
              {policy.title}
            </Text>
          </View>

          {/* ── Content ── */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 48 }}
          >
            {/* Last updated */}
            <Text style={{
              color: colors.textMuted,
              fontSize: 12,
              marginBottom: 16,
            }}>
              Cập nhật lần cuối: {policy.lastUpdated}
            </Text>

            {/* Intro */}
            <View style={{
              backgroundColor: colors.bgCard,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.borderSubtle,
              padding: 16,
              marginBottom: 20,
            }}>
              <Text style={{
                color: colors.textSecondary,
                fontSize: 14,
                lineHeight: 22,
              }}>
                {policy.intro}
              </Text>
            </View>

            {/* Sections */}
            {policy.sections.map((section, si) => (
              <View key={si} style={{ marginBottom: 20 }}>
                {/* Section heading */}
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 10,
                }}>
                  <View style={{
                    width: 3,
                    height: 16,
                    backgroundColor: Primary[500],
                    borderRadius: 2,
                    marginRight: 10,
                  }} />
                  <Text style={{
                    color: colors.textPrimary,
                    fontSize: 15,
                    fontWeight: '700',
                    flex: 1,
                  }}>
                    {section.heading}
                  </Text>
                </View>

                {/* Section items */}
                <View style={{
                  backgroundColor: colors.bgCard,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                  overflow: 'hidden',
                }}>
                  {section.items.map((item, ii) => (
                    <View key={ii} style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      borderBottomWidth: ii < section.items.length - 1 ? 1 : 0,
                      borderBottomColor: colors.borderFaint,
                    }}>
                      <View style={{
                        width: 5,
                        height: 5,
                        borderRadius: 3,
                        backgroundColor: Primary[400],
                        marginTop: 8,
                        marginRight: 10,
                        flexShrink: 0,
                      }} />
                      <Text style={{
                        color: colors.textSecondary,
                        fontSize: 14,
                        lineHeight: 22,
                        flex: 1,
                      }}>
                        {item}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>

        </LinearGradient>
      </SafeAreaView>
    </>
  );
};
