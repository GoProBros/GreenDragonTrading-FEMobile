/**
 * useWorkspaceModal — manages workspace picker modal state and CRUD handlers.
 */

import { useState, useCallback } from 'react';
import { Alert } from 'react-native';

export type WorkspacePickerMode = 'list' | 'create' | 'rename';

interface UseWorkspaceModalParams {
  createNewWorkspace: (name: string) => Promise<boolean>;
  renameWorkspace: (key: string, name: string) => Promise<boolean>;
  deleteCurrentWorkspace: (key: string) => Promise<boolean>;
}

export interface UseWorkspaceModalReturn {
  showWorkspacePicker: boolean;
  pickerMode: WorkspacePickerMode;
  workspaceInputName: string;
  editingWorkspaceKey: string | null;
  isCrudLoading: boolean;
  openPicker: () => void;
  closeWorkspacePicker: () => void;
  backToList: () => void;
  setWorkspaceInputName: (name: string) => void;
  handleStartCreate: () => void;
  handleStartRename: (key: string, currentName: string) => void;
  handleConfirmCreate: () => Promise<void>;
  handleConfirmRename: () => Promise<void>;
  handleDeleteWorkspace: (key: string, name: string) => void;
}

export function useWorkspaceModal({
  createNewWorkspace,
  renameWorkspace,
  deleteCurrentWorkspace,
}: UseWorkspaceModalParams): UseWorkspaceModalReturn {
  const [showWorkspacePicker, setShowWorkspacePicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<WorkspacePickerMode>('list');
  const [workspaceInputName, setWorkspaceInputName] = useState('');
  const [editingWorkspaceKey, setEditingWorkspaceKey] = useState<string | null>(null);
  const [isCrudLoading, setIsCrudLoading] = useState(false);

  const openPicker = useCallback(() => {
    setPickerMode('list');
    setShowWorkspacePicker(true);
  }, []);

  const closeWorkspacePicker = useCallback(() => {
    setShowWorkspacePicker(false);
    setPickerMode('list');
    setWorkspaceInputName('');
    setEditingWorkspaceKey(null);
  }, []);

  const backToList = useCallback(() => {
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

  const handleDeleteWorkspace = useCallback(
    (key: string, name: string) => {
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
        ],
      );
    },
    [deleteCurrentWorkspace],
  );

  return {
    showWorkspacePicker,
    pickerMode,
    workspaceInputName,
    editingWorkspaceKey,
    isCrudLoading,
    openPicker,
    closeWorkspacePicker,
    backToList,
    setWorkspaceInputName,
    handleStartCreate,
    handleStartRename,
    handleConfirmCreate,
    handleConfirmRename,
    handleDeleteWorkspace,
  };
}
