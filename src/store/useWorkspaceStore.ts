import { create } from "zustand";
import { api, getApiErrorMessage } from "@/lib/api";
import type {
  ActivityLog,
  ApiSuccessResponse,
  BoardDetail,
  Column,
  DashboardTab,
  Task,
  WorkspaceDetail,
  WorkspaceMember,
  WorkspaceRole,
  WorkspaceSummary,
} from "@/types";

export interface CreateWorkspacePayload {
  name: string;
  description?: string;
}

export interface InviteMemberPayload {
  email: string;
  role: WorkspaceRole;
}

interface WorkspaceState {
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceDetail | null;
  activeBoard: BoardDetail | null;
  members: WorkspaceMember[];
  activityLogs: ActivityLog[];
  activeTab: DashboardTab;
  isLoadingWorkspaces: boolean;
  isLoadingWorkspaceDetail: boolean;
  isLoadingBoard: boolean;

  setActiveTab: (tab: DashboardTab) => void;
  fetchWorkspaces: () => Promise<WorkspaceSummary[]>;
  selectWorkspace: (workspaceId: string) => Promise<void>;
  fetchBoard: (boardId: string) => Promise<void>;
  createWorkspace: (payload: CreateWorkspacePayload) => Promise<WorkspaceSummary>;
  inviteMember: (
    workspaceId: string,
    payload: InviteMemberPayload
  ) => Promise<WorkspaceMember>;

  // Real-time Socket.io state updaters
  handleTaskCreated: (payload: { boardId: string; task: Task }) => void;
  handleTaskUpdated: (payload: {
    boardId: string;
    previousColumnId?: string;
    task: Task;
  }) => void;
  handleTaskDeleted: (payload: {
    boardId: string;
    columnId: string;
    taskId: string;
  }) => void;
  handleColumnUpdated: (payload: {
    action: string;
    boardId: string;
    column: Column;
  }) => void;
  handleBoardRefreshed: (payload: { boardId: string }) => void;
  handleActivityCreated: (activity: ActivityLog) => void;

  reset: () => void;
}

const sortTasks = (tasks: Task[]): Task[] =>
  [...tasks].sort((a, b) => a.order - b.order);

const sortColumns = (columns: Column[]): Column[] =>
  [...columns].sort((a, b) => a.order - b.order);

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaces: [],
  activeWorkspace: null,
  activeBoard: null,
  members: [],
  activityLogs: [],
  activeTab: "board",
  isLoadingWorkspaces: false,
  isLoadingWorkspaceDetail: false,
  isLoadingBoard: false,

  setActiveTab: (tab) => set({ activeTab: tab }),

  fetchWorkspaces: async () => {
    set({ isLoadingWorkspaces: true });
    try {
      const response = await api.get<
        ApiSuccessResponse<{ workspaces: WorkspaceSummary[] }>
      >("/workspaces");
      const workspaces = response.data.data.workspaces;
      set({ workspaces, isLoadingWorkspaces: false });

      const currentActiveId = get().activeWorkspace?.id;
      const stillExists = workspaces.some((ws) => ws.id === currentActiveId);

      if (workspaces.length > 0 && (!currentActiveId || !stillExists)) {
        await get().selectWorkspace(workspaces[0].id);
      } else if (workspaces.length === 0) {
        set({
          activeWorkspace: null,
          activeBoard: null,
          members: [],
          activityLogs: [],
        });
      }

      return workspaces;
    } catch (err) {
      set({ isLoadingWorkspaces: false });
      throw new Error(getApiErrorMessage(err, "Failed to load workspaces"));
    }
  },

  selectWorkspace: async (workspaceId) => {
    set({ isLoadingWorkspaceDetail: true });
    try {
      const response = await api.get<
        ApiSuccessResponse<{ workspace: WorkspaceDetail }>
      >(`/workspaces/${workspaceId}`);
      const workspace = response.data.data.workspace;

      set({
        activeWorkspace: workspace,
        members: workspace.members ?? [],
        activityLogs: workspace.activityLogs ?? [],
        isLoadingWorkspaceDetail: false,
      });

      const firstBoardId = workspace.boards?.[0]?.id;
      if (firstBoardId) {
        await get().fetchBoard(firstBoardId);
      } else {
        set({ activeBoard: null });
      }
    } catch (err) {
      set({ isLoadingWorkspaceDetail: false });
      throw new Error(
        getApiErrorMessage(err, "Failed to load workspace details")
      );
    }
  },

  fetchBoard: async (boardId) => {
    set({ isLoadingBoard: true });
    try {
      const response = await api.get<
        ApiSuccessResponse<{ board: BoardDetail }>
      >(`/boards/${boardId}`);
      set({
        activeBoard: response.data.data.board,
        isLoadingBoard: false,
      });
    } catch (err) {
      set({ isLoadingBoard: false });
      throw new Error(getApiErrorMessage(err, "Failed to load board"));
    }
  },

  createWorkspace: async (payload) => {
    try {
      const response = await api.post<
        ApiSuccessResponse<{ workspace: WorkspaceSummary }>
      >("/workspaces", payload);
      const created = response.data.data.workspace;

      set((state) => ({
        workspaces: [created, ...state.workspaces],
      }));

      await get().selectWorkspace(created.id);
      return created;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to create workspace"));
    }
  },

  inviteMember: async (workspaceId, payload) => {
    try {
      const response = await api.post<
        ApiSuccessResponse<{ member: WorkspaceMember }>
      >(`/workspaces/${workspaceId}/members`, payload);
      const member = response.data.data.member;

      set((state) => {
        const alreadyPresent = state.members.some((m) => m.id === member.id);
        const updatedMembers = alreadyPresent
          ? state.members
          : [...state.members, member];

        return {
          members: updatedMembers,
          workspaces: state.workspaces.map((ws) =>
            ws.id === workspaceId
              ? { ...ws, memberCount: updatedMembers.length }
              : ws
          ),
          activeWorkspace:
            state.activeWorkspace?.id === workspaceId
              ? {
                  ...state.activeWorkspace,
                  members: updatedMembers,
                  memberCount: updatedMembers.length,
                }
              : state.activeWorkspace,
        };
      });

      return member;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to invite member"));
    }
  },

  handleTaskCreated: ({ boardId, task }) => {
    set((state) => {
      if (!state.activeBoard || state.activeBoard.id !== boardId) {
        return state;
      }

      const columns = state.activeBoard.columns.map((column) => {
        if (column.id !== task.columnId) return column;
        const exists = column.tasks.some((t) => t.id === task.id);
        const nextTasks = exists
          ? column.tasks.map((t) => (t.id === task.id ? task : t))
          : [...column.tasks, task];
        return { ...column, tasks: sortTasks(nextTasks) };
      });

      return { activeBoard: { ...state.activeBoard, columns } };
    });
  },

  handleTaskUpdated: ({ boardId, task }) => {
    set((state) => {
      if (!state.activeBoard || state.activeBoard.id !== boardId) {
        return state;
      }

      const columns = state.activeBoard.columns.map((column) => {
        const filtered = column.tasks.filter((t) => t.id !== task.id);
        if (column.id === task.columnId) {
          return { ...column, tasks: sortTasks([...filtered, task]) };
        }
        return filtered.length === column.tasks.length
          ? column
          : { ...column, tasks: filtered };
      });

      return { activeBoard: { ...state.activeBoard, columns } };
    });
  },

  handleTaskDeleted: ({ boardId, columnId, taskId }) => {
    set((state) => {
      if (!state.activeBoard || state.activeBoard.id !== boardId) {
        return state;
      }

      const columns = state.activeBoard.columns.map((column) => {
        if (column.id !== columnId) return column;
        return {
          ...column,
          tasks: column.tasks.filter((t) => t.id !== taskId),
        };
      });

      return { activeBoard: { ...state.activeBoard, columns } };
    });
  },

  handleColumnUpdated: ({ boardId, column }) => {
    set((state) => {
      if (!state.activeBoard || state.activeBoard.id !== boardId) {
        return state;
      }

      const exists = state.activeBoard.columns.some((c) => c.id === column.id);
      const nextColumns = exists
        ? state.activeBoard.columns.map((c) =>
            c.id === column.id ? { ...c, ...column } : c
          )
        : [...state.activeBoard.columns, { ...column, tasks: column.tasks ?? [] }];

      return {
        activeBoard: {
          ...state.activeBoard,
          columns: sortColumns(nextColumns),
        },
      };
    });
  },

  handleBoardRefreshed: ({ boardId }) => {
    const activeBoard = get().activeBoard;
    if (activeBoard && activeBoard.id === boardId) {
      void get().fetchBoard(boardId);
    }
  },

  handleActivityCreated: (activity) => {
    set((state) => {
      if (
        state.activeWorkspace &&
        state.activeWorkspace.id !== activity.workspaceId
      ) {
        return state;
      }
      if (state.activityLogs.some((log) => log.id === activity.id)) {
        return state;
      }
      const nextLogs = [activity, ...state.activityLogs].slice(0, 50);
      return {
        activityLogs: nextLogs,
        activeWorkspace: state.activeWorkspace
          ? { ...state.activeWorkspace, activityLogs: nextLogs }
          : null,
      };
    });
  },

  reset: () =>
    set({
      workspaces: [],
      activeWorkspace: null,
      activeBoard: null,
      members: [],
      activityLogs: [],
      activeTab: "board",
      isLoadingWorkspaces: false,
      isLoadingWorkspaceDetail: false,
      isLoadingBoard: false,
    }),
}));

