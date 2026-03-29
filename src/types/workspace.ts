export interface Workspace {
  id: number;
  workspaceName: string;
  layoutJson: {
    modules?: Array<{
      i?: string;
      type?: string;
      title?: string;
      x?: number;
      y?: number;
      w?: number;
      h?: number;
      activeLayoutId?: number;
    }>;
  };
  isDefault: boolean;
  shareCode?: string;
}

export interface CreateWorkspaceRequest {
  workspaceName: string;
  layoutJson: {
    modules: Array<{
      i: string;
      type: string;
      title: string;
      x: number;
      y: number;
      w: number;
      h: number;
    }>;
  };
  isDefault: boolean;
}

export interface UpdateWorkspaceRequest {
  workspaceId: string;
  workspaceName: string;
  layoutJson: {
    modules: Array<{
      i: string;
      type: string;
      title: string;
      x: number;
      y: number;
      w: number;
      h: number;
    }>;
  };
  isDefault: boolean;
}
