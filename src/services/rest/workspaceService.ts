import apiService from '../api';
import type { Workspace, MyWorkspacesDto, CreateWorkspaceRequest, UpdateWorkspaceRequest } from '@/types/workspace';
import type { ApiResponse } from '@/types/auth';

const WORKSPACE_BASE = '/workspace';

// Normalize a raw workspace object from backend (handles PascalCase and camelCase)
function normalizeWorkspace(raw: Record<string, unknown>): Workspace {
  return {
    id: (raw.id ?? raw.Id ?? 0) as number,
    workspaceName: (raw.workspaceName ?? raw.WorkspaceName ?? '') as string,
    type: (raw.type ?? raw.Type ?? 2) as 1 | 2,
    layoutJson: (raw.layoutJson ?? raw.LayoutJson ?? { modules: [] }) as Workspace['layoutJson'],
    isDefault: (raw.isDefault ?? raw.IsDefault ?? false) as boolean,
    shareCode: (raw.shareCode ?? raw.ShareCode) as string | undefined,
  };
}

function normalizeWorkspaceArray(arr: unknown): Workspace[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map(normalizeWorkspace);
}

// Extract MobileWorkspaces from the MyWorkspacesDto response
function extractMobileWorkspaces(payload: unknown): Workspace[] {
  if (!payload || typeof payload !== 'object') return [];
  const data = payload as Record<string, unknown>;

  // Backend returns { mobileWorkspaces: [...], webWorkspaces: [...] }
  // Handle both camelCase and PascalCase
  const mobileList = data.mobileWorkspaces ?? data.MobileWorkspaces;
  if (Array.isArray(mobileList)) return normalizeWorkspaceArray(mobileList);

  return [];
}

export async function getMyWorkspaces(): Promise<ApiResponse<Workspace[]>> {
  const response = await apiService.get<unknown>(`${WORKSPACE_BASE}/my-workspaces`);

  return {
    ...response,
    data: extractMobileWorkspaces(response.data),
  } as ApiResponse<Workspace[]>;
}

export async function createWorkspace(data: CreateWorkspaceRequest): Promise<ApiResponse<Workspace>> {
  const raw = await apiService.post<Record<string, unknown>>(WORKSPACE_BASE, data);
  return {
    ...raw,
    data: raw.data ? normalizeWorkspace(raw.data) : undefined,
  } as ApiResponse<Workspace>;
}

export async function updateWorkspace(id: number, data: UpdateWorkspaceRequest): Promise<ApiResponse<Workspace>> {
  const raw = await apiService.put<Record<string, unknown>>(`${WORKSPACE_BASE}/${id}`, data);
  return {
    ...raw,
    data: raw.data ? normalizeWorkspace(raw.data) : undefined,
  } as ApiResponse<Workspace>;
}

export async function deleteWorkspace(id: number): Promise<ApiResponse<void>> {
  return apiService.delete<void>(`${WORKSPACE_BASE}/${id}`);
}
