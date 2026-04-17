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
  TextInput,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary, Neutral, Accent, Semantic } from '@/constants';
import { useTheme } from '@/context/ThemeContext';
import Svg, { Path, Rect } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useModules, useLanguage } from '@/context';
import { useAuth } from '@/context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderInsets } from '@/hooks/useHeaderInsets';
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
        colors={['rgba(168,85,247,0.16)', 'rgba(236,72,153,0.08)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="flex-1 rounded-lg items-center justify-center"
      >
        <Text className="text-[16px] font-bold" style={{ color: Accent[500] }}>Sắp ra mắt</Text>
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
    createNewWorkspace,
    renameWorkspace,
    deleteCurrentWorkspace,
  } = useModules();
  const { isAuthenticated } = useAuth();
  const [showWorkspacePicker, setShowWorkspacePicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'list' | 'create' | 'rename'>('list');
  const [workspaceInputName, setWorkspaceInputName] = useState('');
  const [editingWorkspaceKey, setEditingWorkspaceKey] = useState<string | null>(null);
  const [isCrudLoading, setIsCrudLoading] = useState(false);

  const { colors } = useTheme();
  const { strings } = useLanguage();
  const insets = useSafeAreaInsets();
  const headerTop = useHeaderInsets();

  const selectedWorkspaceName =
    workspaces.find((workspace) => workspace.id === currentWorkspaceId)?.name ?? 'Chọn workspace';

  const closeWorkspacePicker = useCallback(() => {
    setShowWorkspacePicker(false);
    setPickerMode('list');
    setWorkspaceInputName('');
    setEditingWorkspaceKey(null);
  }, []);

  const handleStartCreate = useCallback(() => {
    setWorkspaceInputName('');
    setPickerMode('create');
  }, []);

  const handleStartRename = useCallback((key: string, currentName: string) => {
    setEditingWorkspaceKey(key);
    setWorkspaceInputName(currentName);
    setPickerMode('rename');
  }, []);

  const handleConfirmCreate = useCallback(async () => {
    if (!workspaceInputName.trim()) return;
    setIsCrudLoading(true);
    const ok = await createNewWorkspace(workspaceInputName.trim());
    setIsCrudLoading(false);
    if (ok) {
      setPickerMode('list');
      setWorkspaceInputName('');
    } else {
      Alert.alert('Lỗi', 'Không thể tạo workspace. Vui lòng thử lại.');
    }
  }, [workspaceInputName, createNewWorkspace]);

  const handleConfirmRename = useCallback(async () => {
    if (!editingWorkspaceKey || !workspaceInputName.trim()) return;
    setIsCrudLoading(true);
    const ok = await renameWorkspace(editingWorkspaceKey, workspaceInputName.trim());
    setIsCrudLoading(false);
    if (ok) {
      setPickerMode('list');
      setWorkspaceInputName('');
      setEditingWorkspaceKey(null);
    } else {
      Alert.alert('Lỗi', 'Không thể đổi tên workspace. Vui lòng thử lại.');
    }
  }, [editingWorkspaceKey, workspaceInputName, renameWorkspace]);

  const handleDeleteWorkspace = useCallback((key: string, name: string) => {
    Alert.alert(
      'Xóa workspace',
      `Bạn có chắc muốn xóa "${name}"? Thao tác này không thể hoàn tác.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            setIsCrudLoading(true);
            const ok = await deleteCurrentWorkspace(key);
            setIsCrudLoading(false);
            if (!ok) Alert.alert('Lỗi', 'Không thể xóa workspace. Vui lòng thử lại.');
          },
        },
      ]
    );
  }, [deleteCurrentWorkspace]);

  const handleNavigateToNews = useCallback((article: { id: number }) => {
    navigation.navigate('NewsDetail', { newsId: article.id });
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
              stroke={Semantic.danger}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Svg>
        </TouchableOpacity>
      </View>
      <View className="px-3 pb-3">
        {item.id === 'global-stock-chart' ? (
          <GlobalStockChartModule />
        ) : item.id === 'session-info' ? (
          <SessionInfoModule />
        ) : item.id === 'order-matching' ? (
          <OrderMatchingModule />
        ) : item.id === 'heatmap' ? (
          <HeatmapModule />
        ) : item.id === 'news' ? (
          <NewsModule onNewsPress={handleNavigateToNews} />
        ) : (
          <ComingSoonModule moduleName={item.name} />
        )}
      </View>
    </View>
  ), [handleNavigateToNews, removeModule]);

  const renderWorkspaceItem = useCallback(({ item: workspace }: { item: { id: string; name: string } }) => {
    const isActive = workspace.id === currentWorkspaceId;
    const isLocal = workspace.id === 'local';
    const canModify = isAuthenticated && !isLocal;
    const nonLocalCount = workspaces.filter(w => w.id !== 'local').length;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.borderFaint }}>
        <TouchableOpacity
          onPress={async () => { await selectWorkspace(workspace.id); closeWorkspacePicker(); }}
          style={{ flex: 1, paddingHorizontal: 20, paddingVertical: 14, backgroundColor: isActive ? colors.bgSubtle : 'transparent' }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {isActive ? (
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill={Accent[500]} />
              </Svg>
            ) : (
              <View style={{ width: 18 }} />
            )}
            <Text style={{ fontSize: 15, fontWeight: isActive ? '700' : '500', color: isActive ? Accent[500] : colors.textPrimary }}>
              {workspace.name}
            </Text>
          </View>
        </TouchableOpacity>
        {canModify && (
          <>
            <TouchableOpacity onPress={() => handleStartRename(workspace.id, workspace.name)} style={{ padding: 14 }}>
              <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                <Path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill={Neutral.gray500} />
              </Svg>
            </TouchableOpacity>
            {nonLocalCount > 1 && (
              <TouchableOpacity onPress={() => handleDeleteWorkspace(workspace.id, workspace.name)} style={{ padding: 14, paddingRight: 20 }}>
                <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                  <Path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill={Semantic.danger} />
                </Svg>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
    );
  }, [currentWorkspaceId, isAuthenticated, workspaces, colors, selectWorkspace, closeWorkspacePicker, handleStartRename, handleDeleteWorkspace]);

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
            style={{ paddingHorizontal: 20, paddingTop: headerTop, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.borderFaint }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 }}>{strings.dashboard.title}</Text>
              <TouchableOpacity
                onPress={() => {
                  setPickerMode('list');
                  setShowWorkspacePicker(true);
                  void refreshWorkspace();
                }}
                className="px-3 py-2 rounded-lg flex-row items-center"
                style={{ backgroundColor: colors.bgSubtle }}
              >
                <Text className="text-[12px] font-semibold mr-1" style={{ color: Accent[500] }}>
                  {isWorkspaceLoading ? strings.common.loading : selectedWorkspaceName}
                </Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                  <Path d="M6 9l6 6 6-6" stroke={Accent[500]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
                colors={[Accent[500], '#ec4899']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="flex-row items-center justify-center py-4 px-6"
              >
                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" style={{ marginRight: 10 }}>
                  <Path
                    d="M12 5v14m-7-7h14"
                    stroke={Neutral.white}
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
              paddingBottom: 130,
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
        animationType="slide"
        onRequestClose={closeWorkspacePicker}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={pickerMode === 'list' ? closeWorkspacePicker : undefined}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }}
        >
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
              <View style={{ borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12, paddingBottom: insets.bottom + 20, backgroundColor: colors.bgCard }}>

                {/* Handle bar */}
                <View style={{ width: 48, height: 6, borderRadius: 3, backgroundColor: colors.handleBar, alignSelf: 'center', marginBottom: 16 }} />

                {pickerMode === 'list' && (
                  <>
                    {/* Header */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 8 }}>
                      <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>Workspace</Text>
                      {isAuthenticated && (
                        <TouchableOpacity
                          onPress={handleStartCreate}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Accent[500] + '22', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: Accent[500] + '55' }}
                        >
                          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                            <Path d="M12 5v14m-7-7h14" stroke={Accent[500]} strokeWidth="2.5" strokeLinecap="round" />
                          </Svg>
                          <Text style={{ color: Accent[500], fontSize: 12, fontWeight: '600' }}>Tạo mới</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Workspace list */}
                    {isWorkspaceLoading || isCrudLoading ? (
                      <View style={{ paddingVertical: 30, alignItems: 'center' }}>
                        <ActivityIndicator color={Accent[500]} />
                      </View>
                    ) : (
                      <FlatList
                        style={{ maxHeight: 360 }}
                        data={workspaces}
                        keyExtractor={(item) => item.id}
                        renderItem={renderWorkspaceItem}
                        scrollEnabled={workspaces.length > 6}
                      />
                    )}
                  </>
                )}

                {(pickerMode === 'create' || pickerMode === 'rename') && (
                  <>
                    {/* Back header */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, marginBottom: 20 }}>
                      <TouchableOpacity
                        onPress={() => { setPickerMode('list'); setWorkspaceInputName(''); setEditingWorkspaceKey(null); }}
                        style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                          <Path d="M19 12H5m0 0l7 7m-7-7l7-7" stroke={colors.textPrimary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </Svg>
                      </TouchableOpacity>
                      <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '700' }}>
                        {pickerMode === 'create' ? 'Tạo workspace mới' : 'Đổi tên workspace'}
                      </Text>
                    </View>

                    {/* Input */}
                    <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
                      <TextInput
                        value={workspaceInputName}
                        onChangeText={setWorkspaceInputName}
                        placeholder="Tên workspace..."
                        placeholderTextColor={Neutral.gray600}
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={pickerMode === 'create' ? handleConfirmCreate : handleConfirmRename}
                        style={{
                          backgroundColor: colors.bgSubtle,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: Accent[500] + '55',
                          paddingHorizontal: 14,
                          paddingVertical: 12,
                          fontSize: 15,
                          color: colors.textPrimary,
                        }}
                      />
                    </View>

                    {/* Confirm button */}
                    <View style={{ paddingHorizontal: 20 }}>
                      <TouchableOpacity
                        onPress={pickerMode === 'create' ? handleConfirmCreate : handleConfirmRename}
                        disabled={!workspaceInputName.trim() || isCrudLoading}
                        style={{
                          backgroundColor: workspaceInputName.trim() ? Accent[700] : colors.bgSubtle,
                          borderRadius: 10,
                          paddingVertical: 14,
                          alignItems: 'center',
                        }}
                      >
                        {isCrudLoading ? (
                          <ActivityIndicator color="#fff" size="small" />
                        ) : (
                          <Text style={{ color: workspaceInputName.trim() ? '#fff' : colors.textMuted, fontSize: 15, fontWeight: '700' }}>
                            {pickerMode === 'create' ? 'Tạo workspace' : 'Lưu thay đổi'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </>
                )}

              </View>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </TouchableOpacity>
      </Modal>
    </>
  );
};
