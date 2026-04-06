/**
 * DashboardScreen - Trang Dashboard
 * Quản lý và hiển thị các module phân tích
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StatusBar,
  FlatList,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary, Neutral } from '@/constants';
import { useTheme } from '@/context/ThemeContext';
import Svg, { Path, Rect } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useModules, useLanguage } from '@/context';
import { GlobalStockChartModule } from '@/components/modules/GlobalStockChartModule';
import { NewsModule } from '@/components/modules/NewsModule';
import { SessionInfoModule } from '@/components/modules/SessionInfoModule';
import { OrderMatchingModule } from '@/components/modules/OrderMatchingModule';
import { HeatmapModule } from '@/components/modules/HeatmapModule';

interface Module {
  id: string;
  name: string;
  image: number;
}

const ComingSoonModule: React.FC<{ moduleName: string }> = ({ moduleName }) => {
  const { colors } = useTheme();
  return (
    <View className="rounded-lg p-4" style={{ height: 180, backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.borderFaint }}>
      <LinearGradient
        colors={['rgba(34,197,94,0.16)', 'rgba(20,184,166,0.08)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="flex-1 rounded-lg items-center justify-center"
      >
        <Text className="text-[16px] font-bold" style={{ color: Primary[400] }}>Sắp ra mắt</Text>
        <Text className="text-[13px] mt-2 text-center px-4" style={{ color: colors.textMuted }}>
          Module {moduleName} đang được hoàn thiện dữ liệu
        </Text>
      </LinearGradient>
    </View>
  );
};

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<any>>();
  const {
    modules,
    removeModule,
    isWorkspaceLoading,
    workspaces,
    currentWorkspaceId,
    selectWorkspace,
    refreshWorkspace,
  } = useModules();
  const [showWorkspacePicker, setShowWorkspacePicker] = useState(false);

  const { colors } = useTheme();
  const { strings } = useLanguage();

  const selectedWorkspaceName =
    workspaces.find((workspace) => workspace.id === currentWorkspaceId)?.name ?? 'Chọn workspace';

  const handleNavigateToNews = useCallback((newsItem: any) => {
    navigation.navigate('NewsDetail', { newsItem });
  }, [navigation]);

  const renderModuleItem = useCallback(({ item }: { item: Module }) => (
    <View className="rounded-xl overflow-hidden mb-3" style={{ backgroundColor: colors.bgSubtle, borderWidth: 1, borderColor: colors.borderSubtle }}>
      <View className="flex-row items-center justify-between p-3" style={{ borderBottomWidth: 1, borderBottomColor: colors.borderFaint }}>
        <Text className="text-[15px] font-semibold" style={{ color: colors.textPrimary }}>{item.name}</Text>
        <TouchableOpacity
          onPress={() => removeModule(item.id)}
          className="w-8 h-8 items-center justify-center"
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M6 18L18 6M6 6l12 12"
              stroke="#ef4444"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Svg>
        </TouchableOpacity>
      </View>
      <View className="px-3 pb-3">
        {item.id === 'global-stock-chart' ? (
          <GlobalStockChartModule />
        ) : item.id === 'news' ? (
          <NewsModule onNewsPress={handleNavigateToNews} />
        ) : item.id === 'session-info' ? (
          <SessionInfoModule />
        ) : item.id === 'order-matching' ? (
          <OrderMatchingModule />
        ) : item.id === 'heatmap' ? (
          <HeatmapModule />
        ) : (
          <ComingSoonModule moduleName={item.name} />
        )}
      </View>
    </View>
  ), [handleNavigateToNews, removeModule]);

  const renderWorkspaceItem = useCallback(({ item: workspace }: { item: { id: string; name: string } }) => {
    const isActive = workspace.id === currentWorkspaceId;

    return (
      <TouchableOpacity
        onPress={async () => {
          await selectWorkspace(workspace.id);
          setShowWorkspacePicker(false);
        }}
        className="px-6 py-4"
        style={{ borderBottomWidth: 1, borderBottomColor: colors.borderFaint, backgroundColor: isActive ? colors.bgSubtle : 'transparent' }}
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-[15px] font-semibold" style={{ color: isActive ? Primary[400] : colors.textPrimary }}>
            {workspace.name}
          </Text>
          {isActive && (
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
                fill={Primary[400]}
              />
            </Svg>
          )}
        </View>
      </TouchableOpacity>
    );
  }, [currentWorkspaceId, selectWorkspace]);

  return (
    <>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.statusBarBg} translucent={false} />
      <View className="flex-1" style={{ backgroundColor: colors.bgScreen }}>
        <LinearGradient
          colors={colors.gradientScreen}
          className="flex-1"
        >
          {/* Header */}
          <LinearGradient
            colors={colors.gradientHeader}
            style={{ paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.borderFaint }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 }}>{strings.dashboard.title}</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowWorkspacePicker(true);
                  void refreshWorkspace();
                }}
                className="px-3 py-2 rounded-lg flex-row items-center"
                style={{ backgroundColor: colors.bgSubtle }}
              >
                <Text className="text-[12px] font-semibold mr-1" style={{ color: Primary[400] }}>
                  {isWorkspaceLoading ? strings.common.loading : selectedWorkspaceName}
                </Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                  <Path d="M6 9l6 6 6-6" stroke={Primary[400]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {/* Add Module Button */}
          <View className="px-4 pt-4">
            <TouchableOpacity
              onPress={() => navigation.getParent()?.navigate('AddModule' as never)}
              className="overflow-hidden rounded-xl"
            >
              <LinearGradient
                colors={['#a855f7', '#ec4899']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="flex-row items-center justify-center py-4 px-6"
              >
                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" style={{ marginRight: 10 }}>
                  <Path
                    d="M12 5v14m-7-7h14"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </Svg>
                <Text className="text-[16px] font-bold text-white">{strings.dashboard.addModule}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <FlatList
            className="flex-1 px-4 pt-6"
            data={modules}
            keyExtractor={(item) => item.id}
            renderItem={renderModuleItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: 100,
              flexGrow: modules.length === 0 ? 1 : undefined,
            }}
            ListEmptyComponent={
              <View className="items-center justify-center py-20">
                <View className="w-20 h-20 rounded-full items-center justify-center mb-4" style={{ backgroundColor: colors.bgSubtle }}>
                  <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
                    <Rect x="3" y="3" width="7" height="7" rx="1.5" stroke={Neutral.gray400} strokeWidth="2" />
                    <Rect x="14" y="3" width="7" height="7" rx="1.5" stroke={Neutral.gray400} strokeWidth="2" />
                    <Rect x="3" y="14" width="7" height="7" rx="1.5" stroke={Neutral.gray400} strokeWidth="2" />
                    <Rect x="14" y="14" width="7" height="7" rx="1.5" stroke={Neutral.gray400} strokeWidth="2" />
                  </Svg>
                </View>
                <Text className="text-[16px] font-semibold mb-2" style={{ color: colors.textSecondary }}>{strings.dashboard.emptyTitle}</Text>
                <Text className="text-[14px] text-center px-8" style={{ color: colors.textMuted }}>
                  {strings.dashboard.emptySubtitle}
                </Text>
              </View>
            }
          />
        </LinearGradient>
      </View>

      <Modal
        visible={showWorkspacePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowWorkspacePicker(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowWorkspacePicker(false)}
          className="flex-1 bg-black/70 justify-end"
        >
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View className="rounded-t-3xl pt-3 pb-8" style={{ backgroundColor: colors.bgCard }}>
              <View className="w-12 h-1.5 rounded-full self-center mb-4" style={{ backgroundColor: colors.handleBar }} />
              <Text className="text-xl font-bold px-6 mb-3" style={{ color: colors.textPrimary }}>Chọn workspace</Text>

              <FlatList
                className="max-h-96"
                data={workspaces}
                keyExtractor={(item) => item.id}
                renderItem={renderWorkspaceItem}
              />
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
};
