import apiService from './api';
import type { Workspace, CreateWorkspaceRequest, UpdateWorkspaceRequest } from '../types/workspace';
import type { ApiResponse } from '../types/auth';

const WORKSPACE_BASE = '/workspace';

function isWorkspaceArray(value: unknown): value is Workspace[] {
  return Array.isArray(value);
}

function extractWorkspaceList(payload: unknown): Workspace[] {
  if (!payload) return [];
  if (isWorkspaceArray(payload)) return payload;

  if (typeof payload === 'object') {
    const dataObj = payload as Record<string, unknown>;

    const candidates = [
      dataObj.items,
      dataObj.workspaces,
      dataObj.data,
      typeof dataObj.data === 'object' && dataObj.data ? (dataObj.data as Record<string, unknown>).items : undefined,
      typeof dataObj.data === 'object' && dataObj.data ? (dataObj.data as Record<string, unknown>).workspaces : undefined,
    ];

    for (const candidate of candidates) {
      if (isWorkspaceArray(candidate)) {
        return candidate;
      }
    }
  }

  return [];
}

export async function getMyWorkspaces(): Promise<ApiResponse<Workspace[]>> {
  const response = await apiService.get<unknown>(`${WORKSPACE_BASE}/my-workspaces`);

  return {
    ...response,
    data: extractWorkspaceList(response.data),
  } as ApiResponse<Workspace[]>;
}

export async function createWorkspace(data: CreateWorkspaceRequest): Promise<ApiResponse<Workspace>> {
  return apiService.post<Workspace>(WORKSPACE_BASE, data);
}

export async function updateWorkspace(id: number, data: UpdateWorkspaceRequest): Promise<ApiResponse<Workspace>> {
  return apiService.put<Workspace>(`${WORKSPACE_BASE}/${id}`, data);
}
