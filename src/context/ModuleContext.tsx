/**
 * ModuleContext - Quản lý modules trong Dashboard
 */

import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo, useRef, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ImageSourcePropType } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { createWorkspace, getMyWorkspaces, updateWorkspace, deleteWorkspace as deleteWorkspaceAPI } from '@/services/workspaceService';
import type { Workspace } from '@/types/workspace';

const MODULE_STORAGE_KEY = 'dashboard_modules';
const DEFAULT_WORKSPACE_NAME = 'Workspace của tôi';
const LOCAL_WORKSPACE_ID = 'local';
const LOCAL_WORKSPACE_NAME = 'Thiết bị của tôi';

const MODULE_CATALOG: Record<string, { name: string; image: ImageSourcePropType }> = {
  'global-stock-chart': {
    name: 'Biểu đồ cổ phiếu quốc tế',
    image: require('../../assets/images/ModulePreviews/global-stock-chart.png'),
  },
  'financial-report': {
    name: 'Báo cáo tài chính',
    image: require('../../assets/images/ModulePreviews/financial-report.png'),
  },
  'financial-report-pro': {
    name: 'Báo cáo tài chính Pro',
    image: require('../../assets/images/ModulePreviews/financial-report-pro.png'),
  },
  news: {
    name: 'Tin tức',
    image: require('../../assets/images/ModulePreviews/news.png'),
  },
  'session-info': {
    name: 'Thông tin phiên',
    image: require('../../assets/images/ModulePreviews/session-info.png'),
  },
  'order-matching': {
    name: 'Khớp lệnh',
    image: require('../../assets/images/ModulePreviews/order-matching.png'),
  },
  canslim: {
    name: 'CANSLIM',
    image: require('../../assets/images/ModulePreviews/canslim.png'),
  },
  'stock-screener': {
    name: 'Bộ lọc cổ phiếu',
    image: require('../../assets/images/ModulePreviews/stock-screener.png'),
  },
  'trading-map': {
    name: 'Bản đồ giao dịch',
    image: require('../../assets/images/ModulePreviews/trading-map.png'),
  },
  heatmap: {
    name: 'Bản đồ nhiệt',
    image: require('../../assets/images/ModulePreviews/heatmap.png'),
  },
  'analysis-report': {
    name: 'Báo cáo phân tích',
    image: require('../../assets/images/ModulePreviews/analysis-report.png'),
  },
};

interface WorkspaceModuleLayout {
  i: string;
  type: string;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Module {
  id: string;
  name: string;
  image: ImageSourcePropType;
}

interface WorkspaceOption {
  id: string;
  name: string;
}

interface ModuleContextType {
  modules: Module[];
  addModule: (module: Module) => void;
  removeModule: (moduleId: string) => void;
  isWorkspaceLoading: boolean;
  workspaces: WorkspaceOption[];
  currentWorkspaceId: string | null;
  selectWorkspace: (workspaceId: string) => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  createNewWorkspace: (name: string) => Promise<boolean>;
  renameWorkspace: (workspaceKey: string, newName: string) => Promise<boolean>;
  deleteCurrentWorkspace: (workspaceKey: string) => Promise<boolean>;
}

const ModuleContext = createContext<ModuleContextType | undefined>(undefined);

export const ModuleProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [modules, setModules] = useState<Module[]>([]);
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(false);
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(null);
  const workspaceIdRef = useRef<number | null>(null);
  const workspaceNameRef = useRef<string>(DEFAULT_WORKSPACE_NAME);
  const workspaceDefaultRef = useRef<boolean>(true);
  const workspaceEntityMapRef = useRef<Record<string, Workspace>>({});
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const buildLayoutJson = useCallback((items: Module[]) => {
    const layouts: WorkspaceModuleLayout[] = items.map((item, index) => ({
      i: `${item.id}-${index}`,
      type: item.id,
      title: item.name,
      x: 0,
      y: index * 18,
      w: 96,
      h: 18,
    }));

    return { modules: layouts };
  }, []);

  const mapWorkspaceToModules = useCallback((workspace: Workspace): Module[] => {
    const rawModules = workspace.layoutJson?.modules ?? [];
    const ids = Array.from(
      new Set(
        rawModules
          .map((item) => item.type)
          .filter((id): id is string => typeof id === 'string' && id.length > 0)
      )
    );

    return ids.map((id) => {
      const catalog = MODULE_CATALOG[id];
      if (catalog) {
        return { id, name: catalog.name, image: catalog.image };
      }

      return {
        id,
        name: id,
        image: require('../../assets/images/ModulePreviews/overview-chart.png'),
      };
    });
  }, []);

  const loadModulesFromStorage = useCallback(async (): Promise<Module[]> => {
    try {
      const raw = await AsyncStorage.getItem(MODULE_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Module[];
      if (!Array.isArray(parsed)) return [];
      return parsed;
    } catch (error) {
      console.error('[ModuleContext] Failed to load local modules:', error);
      return [];
    }
  }, []);

  const saveModulesToStorage = useCallback(async (items: Module[]) => {
    try {
      await AsyncStorage.setItem(MODULE_STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('[ModuleContext] Failed to save local modules:', error);
    }
  }, []);

  const syncWorkspace = useCallback(
    async (items: Module[]) => {
      if (!isAuthenticated || !workspaceIdRef.current) return;

      try {
        await updateWorkspace(workspaceIdRef.current, {
          workspaceId: workspaceIdRef.current,
          workspaceName: workspaceNameRef.current,
          layoutJson: buildLayoutJson(items),
          isDefault: workspaceDefaultRef.current,
        });
      } catch (error) {
        console.error('[ModuleContext] Failed to sync workspace:', error);
      }
    },
    [buildLayoutJson, isAuthenticated]
  );

  const scheduleWorkspaceSync = useCallback(
    (items: Module[]) => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }

      syncTimeoutRef.current = setTimeout(() => {
        syncWorkspace(items);
      }, 600);
    },
    [syncWorkspace]
  );

  const hydrateWorkspace = useCallback(async () => {
    setIsWorkspaceLoading(true);

    try {
      if (!isAuthenticated) {
        workspaceIdRef.current = null;
        workspaceEntityMapRef.current = {};
        const localModules = await loadModulesFromStorage();
        setModules(localModules);
        setWorkspaces([{ id: LOCAL_WORKSPACE_ID, name: LOCAL_WORKSPACE_NAME }]);
        setCurrentWorkspaceId(LOCAL_WORKSPACE_ID);
        return;
      }

      const response = await getMyWorkspaces();
      if (!response.isSuccess) {
        throw new Error(response.message || 'Không thể tải workspace');
      }

      const workspaces = response.data ?? [];
      let selectedWorkspace = workspaces.find((item) => item.isDefault) ?? workspaces[0];

      if (!selectedWorkspace) {
        const localModules = await loadModulesFromStorage();
        const createRes = await createWorkspace({
          workspaceName: DEFAULT_WORKSPACE_NAME,
          layoutJson: buildLayoutJson(localModules),
          type: 2, // Mobile
          isDefault: true,
        });

        if (createRes.isSuccess && createRes.data) {
          selectedWorkspace = createRes.data;
        }
      }

      if (!selectedWorkspace) {
        setModules([]);
        setWorkspaces([]);
        setCurrentWorkspaceId(null);
        return;
      }

      const workspaceOptions = (workspaces.length > 0 ? workspaces : [selectedWorkspace]).map((item) => ({
        id: `workspace-${item.id}`,
        name: item.workspaceName,
      }));
      setWorkspaces(workspaceOptions);

      const entityMap: Record<string, Workspace> = {};
      workspaces.forEach((item) => {
        entityMap[`workspace-${item.id}`] = item;
      });
      if (!entityMap[`workspace-${selectedWorkspace.id}`]) {
        entityMap[`workspace-${selectedWorkspace.id}`] = selectedWorkspace;
      }
      workspaceEntityMapRef.current = entityMap;

      workspaceIdRef.current = selectedWorkspace.id;
      workspaceNameRef.current = selectedWorkspace.workspaceName;
      workspaceDefaultRef.current = selectedWorkspace.isDefault;
      setCurrentWorkspaceId(`workspace-${selectedWorkspace.id}`);

      const workspaceModules = mapWorkspaceToModules(selectedWorkspace);
      setModules(workspaceModules);
      await saveModulesToStorage(workspaceModules);
    } catch (error: any) {
      if (!error?.message?.includes('401')) {
        console.error('[ModuleContext] Failed to hydrate workspace:', error);
      }
      const localModules = await loadModulesFromStorage();
      setModules(localModules);
      setWorkspaces([{ id: LOCAL_WORKSPACE_ID, name: LOCAL_WORKSPACE_NAME }]);
      setCurrentWorkspaceId(LOCAL_WORKSPACE_ID);
      workspaceIdRef.current = null;
      workspaceNameRef.current = DEFAULT_WORKSPACE_NAME;
      workspaceDefaultRef.current = true;
      workspaceEntityMapRef.current = {};
    } finally {
      setIsWorkspaceLoading(false);
    }
  }, [
    isAuthenticated,
    loadModulesFromStorage,
    saveModulesToStorage,
    buildLayoutJson,
    mapWorkspaceToModules,
  ]);

  const selectWorkspace = useCallback(async (workspaceKey: string) => {
    if (workspaceKey === currentWorkspaceId) return;

    if (workspaceKey === LOCAL_WORKSPACE_ID || !isAuthenticated) {
      const localModules = await loadModulesFromStorage();
      setModules(localModules);
      setCurrentWorkspaceId(LOCAL_WORKSPACE_ID);
      workspaceIdRef.current = null;
      workspaceNameRef.current = DEFAULT_WORKSPACE_NAME;
      workspaceDefaultRef.current = true;
      return;
    }

    const workspace = workspaceEntityMapRef.current[workspaceKey];
    if (!workspace) return;

    setCurrentWorkspaceId(workspaceKey);
    workspaceIdRef.current = workspace.id;
    workspaceNameRef.current = workspace.workspaceName;
    workspaceDefaultRef.current = workspace.isDefault;

    const workspaceModules = mapWorkspaceToModules(workspace);
    setModules(workspaceModules);
    await saveModulesToStorage(workspaceModules);
  }, [
    currentWorkspaceId,
    isAuthenticated,
    loadModulesFromStorage,
    mapWorkspaceToModules,
    saveModulesToStorage,
  ]);

  const createNewWorkspace = useCallback(async (name: string): Promise<boolean> => {
    try {
      const res = await createWorkspace({
        workspaceName: name.trim(),
        layoutJson: { modules: [] },
        type: 2,
        isDefault: false,
      });
      if (!res.isSuccess || !res.data) return false;
      const newWs = res.data;
      const newKey = `workspace-${newWs.id}`;
      workspaceEntityMapRef.current = { ...workspaceEntityMapRef.current, [newKey]: newWs };
      setWorkspaces(prev => [...prev, { id: newKey, name: newWs.workspaceName }]);
      return true;
    } catch {
      return false;
    }
  }, []);

  const renameWorkspace = useCallback(async (workspaceKey: string, newName: string): Promise<boolean> => {
    const ws = workspaceEntityMapRef.current[workspaceKey];
    if (!ws) return false;
    try {
      const res = await updateWorkspace(ws.id, {
        workspaceId: ws.id,
        workspaceName: newName.trim(),
        layoutJson: ws.layoutJson as any,
        isDefault: ws.isDefault,
      });
      if (!res.isSuccess || !res.data) return false;
      const updated = res.data;
      workspaceEntityMapRef.current = { ...workspaceEntityMapRef.current, [workspaceKey]: updated };
      if (workspaceIdRef.current === ws.id) workspaceNameRef.current = updated.workspaceName;
      setWorkspaces(prev => prev.map(w => w.id === workspaceKey ? { ...w, name: updated.workspaceName } : w));
      return true;
    } catch {
      return false;
    }
  }, []);

  const deleteCurrentWorkspace = useCallback(async (workspaceKey: string): Promise<boolean> => {
    const ws = workspaceEntityMapRef.current[workspaceKey];
    if (!ws) return false;
    try {
      const res = await deleteWorkspaceAPI(ws.id);
      if (!res.isSuccess) return false;
      const newMap = { ...workspaceEntityMapRef.current };
      delete newMap[workspaceKey];
      workspaceEntityMapRef.current = newMap;
      const isCurrent = currentWorkspaceId === workspaceKey;
      setWorkspaces(prev => prev.filter(w => w.id !== workspaceKey));
      if (isCurrent) {
        const remaining = Object.entries(workspaceEntityMapRef.current);
        if (remaining.length > 0) {
          const [newKey, newWs] = remaining[0];
          workspaceIdRef.current = newWs.id;
          workspaceNameRef.current = newWs.workspaceName;
          workspaceDefaultRef.current = newWs.isDefault;
          setCurrentWorkspaceId(newKey);
          const mods = mapWorkspaceToModules(newWs);
          setModules(mods);
          void saveModulesToStorage(mods);
        } else {
          workspaceIdRef.current = null;
          setCurrentWorkspaceId(null);
          setModules([]);
        }
      }
      return true;
    } catch {
      return false;
    }
  }, [currentWorkspaceId, mapWorkspaceToModules, saveModulesToStorage]);

  useEffect(() => {
    hydrateWorkspace();

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [hydrateWorkspace]);

  const addModule = (module: Module) => {
    setModules(prev => {
      // Check if module already exists
      if (prev.find(m => m.id === module.id)) {
        return prev;
      }
      const next = [...prev, module];
      saveModulesToStorage(next);
      scheduleWorkspaceSync(next);
      return next;
    });
  };

  const removeModule = (moduleId: string) => {
    setModules(prev => {
      const next = prev.filter(m => m.id !== moduleId);
      saveModulesToStorage(next);
      scheduleWorkspaceSync(next);
      return next;
    });
  };

  const value = useMemo(
    () => ({
      modules,
      addModule,
      removeModule,
      isWorkspaceLoading,
      workspaces,
      currentWorkspaceId,
      selectWorkspace,
      refreshWorkspace: hydrateWorkspace,
      createNewWorkspace,
      renameWorkspace,
      deleteCurrentWorkspace,
    }),
    [modules, isWorkspaceLoading, workspaces, currentWorkspaceId, selectWorkspace, hydrateWorkspace, createNewWorkspace, renameWorkspace, deleteCurrentWorkspace]
  );

  return (
    <ModuleContext.Provider value={value}>
      {children}
    </ModuleContext.Provider>
  );
};

export const useModules = () => {
  const context = useContext(ModuleContext);
  if (context === undefined) {
    throw new Error('useModules must be used within a ModuleProvider');
  }
  return context;
};
