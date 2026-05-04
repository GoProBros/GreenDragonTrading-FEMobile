/**
 * DashboardScreen - Dashboard tab screen (thin shell).
 */

import React, { useCallback } from 'react';
import { View, Text, StatusBar, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { StackNavigationProp } from '@react-navigation/stack';
import { Primary, Neutral, Accent, Semantic, Gradients } from '@/constants';
import { useTheme, useAuth, useWatchlist } from '@/context';
import type { Module } from '@/context';

import { useModules } from '@/context';

import { useHeaderInsets } from '@/hooks/shared';
import { useWorkspaceModal } from '@/hooks/dashboard';
import {
  GlobalStockChartModule,
  VNStockChartModule,
  NewsModule,
  SessionInfoModule,
  OrderMatchingModule,
  HeatmapModule,
  FinancialReportModule,
  AnalysisReportModule,
} from '@/components/dashboard/modules';
import { WorkspaceSwitcherModal } from '@/components/dashboard';
import type { RootStackParamList, MainTabParamList } from '@/types';


type DashboardNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Dashboard'>,
  StackNavigationProp<RootStackParamList>
>;

const ComingSoonModule: React.FC<{ moduleName: string }> = ({ moduleName }) => {
  const { colors } = useTheme();
  return (
    <View className="rounded-lg p-4" style={{ height: 180, backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.borderFaint }}>
      <LinearGradient
        colors={['rgba(168,85,247,0.16)', 'rgba(236,72,153,0.08)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="flex-1 rounded-lg items-center justify-center"
      >
        <Text className="text-[16px] font-bold" style={{ color: Accent[500] }}>Sap ra mat</Text>
        <Text className="text-[13px] mt-2 text-center px-4" style={{ color: colors.textMuted }}>
          Module {moduleName} dang duoc hoan thien du lieu
        </Text>
      </LinearGradient>
    </View>
  );
};

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<DashboardNavProp>();
  const {
    modules, removeModule, isWorkspaceLoading,
    workspaces, currentWorkspaceId, selectWorkspace,
    refreshWorkspace, createNewWorkspace, renameWorkspace, deleteCurrentWorkspace,
  } = useModules();
  const { isAuthenticated } = useAuth();
  const { colors } = useTheme();
  const { fetchWatchlists } = useWatchlist();
  const headerTop = useHeaderInsets();

  useFocusEffect(
    useCallback(() => {
      void fetchWatchlists();
    }, [fetchWatchlists]),
  );

  const modal = useWorkspaceModal({ createNewWorkspace, renameWorkspace, deleteCurrentWorkspace });

  const selectedWorkspaceName =
    workspaces.find((w) => w.id === currentWorkspaceId)?.name ?? 'Chon workspace';

  const handleNavigateToNews = useCallback(
    (article: { id: number }) => navigation.navigate('NewsDetail', { newsId: article.id }),
    [navigation],
  );

  const renderModuleItem = useCallback((item: Module) => (
    <View key={item.id} className="rounded-xl overflow-hidden mb-3" style={{ backgroundColor: colors.bgSubtle, borderWidth: 1, borderColor: colors.borderSubtle }}>
      <View className="flex-row items-center justify-between p-3" style={{ borderBottomWidth: 1, borderBottomColor: colors.borderFaint }}>
        <Text className="text-[15px] font-semibold" style={{ color: colors.textPrimary }}>{item.name}</Text>
        <TouchableOpacity onPress={() => removeModule(item.id)} className="w-8 h-8 items-center justify-center">
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path d="M6 18L18 6M6 6l12 12" stroke={Semantic.danger} strokeWidth="2" strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>
      </View>
      <View className="px-3 pb-3">
        {item.id === 'global-stock-chart' ? <GlobalStockChartModule />
          : item.id === 'vn-stock-chart' ? <VNStockChartModule />
          : item.id === 'session-info' ? <SessionInfoModule />
          : item.id === 'order-matching' ? <OrderMatchingModule />
          : item.id === 'heatmap' ? <HeatmapModule />
          : item.id === 'financial-report' ? <FinancialReportModule />
          : item.id === 'analysis-report' ? (
            <View style={{ height: 560 }}>
              <AnalysisReportModule />
            </View>
          )
          : item.id === 'news' ? (
            <View style={{ height: 480 }}>
              <NewsModule embedded onNewsPress={handleNavigateToNews} />
            </View>
          )
          : <ComingSoonModule moduleName={item.name} />}
      </View>
    </View>
  ), [colors, handleNavigateToNews, removeModule]);

  return (
    <>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.statusBarBg} translucent={false} />
      <View className="flex-1" style={{ backgroundColor: colors.bgScreen }}>
        <LinearGradient colors={colors.gradientScreen} className="flex-1">
          <LinearGradient
            colors={colors.gradientHeader}
            style={{ paddingHorizontal: 20, paddingTop: headerTop, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.borderFaint }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 }}>{'Dashboard'}</Text>
              <TouchableOpacity
                onPress={() => { modal.openPicker(); void refreshWorkspace(); }}
                className="px-3 py-2 rounded-lg flex-row items-center"
                style={{ backgroundColor: colors.bgSubtle }}
              >
                <Text className="text-[12px] font-semibold mr-1" style={{ color: Accent[500] }}>
                  {isWorkspaceLoading ? 'Đang tải...' : selectedWorkspaceName}
                </Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                  <Path d="M6 9l6 6 6-6" stroke={Accent[500]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </TouchableOpacity>
            </View>
          </LinearGradient>

          <View className="px-4 pt-4">
            <TouchableOpacity onPress={() => navigation.navigate('AddModule')} className="overflow-hidden rounded-xl">
              <LinearGradient colors={Gradients.accentPink} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="flex-row items-center justify-center py-4 px-6">
                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" style={{ marginRight: 10 }}>
                  <Path d="M12 5v14m-7-7h14" stroke={Neutral.white} strokeWidth="2.5" strokeLinecap="round" />
                </Svg>
                <Text className="text-[16px] font-bold text-white">{'Thêm Module'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <ScrollView
            className="flex-1 px-4 pt-6"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 130, flexGrow: modules.length === 0 ? 1 : undefined }}
          >
            {modules.length === 0 ? (
              <View className="items-center justify-center py-20">
                <View className="w-20 h-20 rounded-full items-center justify-center mb-4" style={{ backgroundColor: colors.bgSubtle }}>
                  <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
                    <Rect x="3" y="3" width="7" height="7" rx="1.5" stroke={Neutral.gray400} strokeWidth="2" />
                    <Rect x="14" y="3" width="7" height="7" rx="1.5" stroke={Neutral.gray400} strokeWidth="2" />
                    <Rect x="3" y="14" width="7" height="7" rx="1.5" stroke={Neutral.gray400} strokeWidth="2" />
                    <Rect x="14" y="14" width="7" height="7" rx="1.5" stroke={Neutral.gray400} strokeWidth="2" />
                  </Svg>
                </View>
                <Text className="text-[16px] font-semibold mb-2" style={{ color: colors.textSecondary }}>{'Chưa có module'}</Text>
                <Text className="text-[14px] text-center px-8" style={{ color: colors.textMuted }}>{'Nhấn "Thêm Module" để bắt đầu tuỳ chỉnh trang chủ của bạn'}</Text>
              </View>
            ) : (
              modules.map(renderModuleItem)
            )}
          </ScrollView>
        </LinearGradient>
      </View>

      <WorkspaceSwitcherModal
        {...modal}
        workspaces={workspaces}
        currentWorkspaceId={currentWorkspaceId}
        isAuthenticated={isAuthenticated}
        isWorkspaceLoading={isWorkspaceLoading}
        selectWorkspace={selectWorkspace}
        onBackToList={modal.backToList}
      />
    </>
  );
};
