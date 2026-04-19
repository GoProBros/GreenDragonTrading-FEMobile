/**
 * WorkspaceSwitcherModal — bottom-sheet modal for workspace picker.
 */

import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Accent, Neutral, Semantic } from '@/constants';
import { useTheme } from '@/context';
import type { UseWorkspaceModalReturn, WorkspacePickerMode } from '@/hooks/dashboard';

interface WorkspaceOption {
  id: string;
  name: string;
}

interface WorkspaceSwitcherModalProps extends UseWorkspaceModalReturn {
  workspaces: WorkspaceOption[];
  currentWorkspaceId: string | null;
  isAuthenticated: boolean;
  isWorkspaceLoading: boolean;
  selectWorkspace: (id: string) => Promise<void>;
}

const WorkspaceRow: React.FC<{
  workspace: WorkspaceOption;
  isActive: boolean;
  isAuthenticated: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onRename: () => void;
  onDelete: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
}> = ({ workspace, isActive, isAuthenticated, canDelete, onSelect, onRename, onDelete, colors }) => {
  const isLocal = workspace.id === 'local';
  const canModify = isAuthenticated && !isLocal;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.borderFaint }}>
      <TouchableOpacity
        onPress={onSelect}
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
          <TouchableOpacity onPress={onRename} style={{ padding: 14 }}>
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
              <Path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill={Neutral.gray500} />
            </Svg>
          </TouchableOpacity>
          {canDelete && (
            <TouchableOpacity onPress={onDelete} style={{ padding: 14, paddingRight: 20 }}>
              <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                <Path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill={Semantic.danger} />
              </Svg>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
};

export const WorkspaceSwitcherModal: React.FC<WorkspaceSwitcherModalProps> = ({
  showWorkspacePicker,
  pickerMode,
  workspaceInputName,
  isCrudLoading,
  workspaces,
  currentWorkspaceId,
  isAuthenticated,
  isWorkspaceLoading,
  closeWorkspacePicker,
  openPicker: _openPicker,
  setWorkspaceInputName,
  handleStartCreate,
  handleStartRename,
  handleConfirmCreate,
  handleConfirmRename,
  handleDeleteWorkspace,
  selectWorkspace,
}) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const nonLocalCount = workspaces.filter(w => w.id !== 'local').length;

  const renderWorkspaceItem = ({ item }: { item: WorkspaceOption }) => {
    const isActive = item.id === currentWorkspaceId;
    const canDelete = nonLocalCount > 1;
    return (
      <WorkspaceRow
        workspace={item}
        isActive={isActive}
        isAuthenticated={isAuthenticated}
        canDelete={canDelete}
        onSelect={async () => { await selectWorkspace(item.id); closeWorkspacePicker(); }}
        onRename={() => handleStartRename(item.id, item.name)}
        onDelete={() => handleDeleteWorkspace(item.id, item.name)}
        colors={colors}
      />
    );
  };

  return (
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
            <View style={{
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 12,
              paddingBottom: insets.bottom + 20,
              backgroundColor: colors.bgCard,
            }}>
              <View style={{ width: 48, height: 6, borderRadius: 3, backgroundColor: colors.handleBar, alignSelf: 'center', marginBottom: 16 }} />

              {pickerMode === 'list' && (
                <>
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
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, marginBottom: 20 }}>
                    <TouchableOpacity
                      onPress={() => { setWorkspaceInputName(''); handleStartCreate(); }}
                      onPressIn={() => {
                        // Go back to list
                      }}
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
                        <ActivityIndicator color="white" size="small" />
                      ) : (
                        <Text style={{ color: workspaceInputName.trim() ? 'white' : colors.textMuted, fontSize: 15, fontWeight: '700' }}>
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
  );
};
