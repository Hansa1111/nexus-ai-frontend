import { create } from "zustand";
import { api, getApiErrorMessage } from "@/lib/api";
import type {
  ActivityLog,
  ApiSuccessResponse,
  BoardDetail,
  Column,
  DashboardTab,
  Task,
  TaskComment,
  TaskPriority,
  WorkspaceDetail,
  WorkspaceMember,
  WorkspaceRole,
  WorkspaceSummary,
} from "@/types";

export type AiCoPilotSubTab = "notes" | "radar";

export const getDefaultTabForRole = (role: WorkspaceRole): DashboardTab => {
  switch (role) {
    case "ADMIN":
      return "admin-control";
    case "MANAGER":
      return "manager-hub";
    case "MEMBER":
    default:
      return "member-focus";
  }
};

export const isTabAllowedForRole = (
  tab: DashboardTab,
  role: WorkspaceRole
): boolean => {
  switch (role) {
    case "ADMIN":
      return (
        tab === "admin-control" ||
        tab === "board" ||
        tab === "ai-copilot" ||
        tab === "analytics"
      );
    case "MANAGER":
      return (
        tab === "manager-hub" ||
        tab === "board" ||
        tab === "ai-copilot" ||
        tab === "analytics"
      );
    case "MEMBER":
      return tab === "member-focus" || tab === "board";
  }
};

export interface CreateWorkspacePayload {
  name: string;
  description?: string;
}

export interface UpdateWorkspacePayload {
  name?: string;
  description?: string | null;
}

export interface InviteMemberPayload {
  email: string;
  role: WorkspaceRole;
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  priority: TaskPriority;
  estimatedHours: number;
  dueDate?: string | null;
  columnId: string;
  assigneeId?: string | null;
  blockedByTaskId?: string | null;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  priority?: TaskPriority;
  estimatedHours?: number;
  dueDate?: string | null;
  columnId?: string;
  order?: number;
  assigneeId?: string | null;
  blockedByTaskId?: string | null;
}

export interface MoveTaskOptimisticPayload {
  taskId: string;
  sourceColumnId: string;
  destinationColumnId: string;
  destinationIndex: number;
}

interface WorkspaceState {
  cacheOwnerUserId: string | null;
  workspaces: WorkspaceSummary[];
  activeWorkspaceId: string | null;
  activeWorkspace: WorkspaceDetail | null;
  activeBoard: BoardDetail | null;
  members: WorkspaceMember[];
  onlineUserIds: string[];
  activityLogs: ActivityLog[];
  taskCommentsByTaskId: Record<string, TaskComment[]>;
  activeTab: DashboardTab;
  aiCoPilotSubTab: AiCoPilotSubTab;
  isFetchingWorkspaces: boolean;
  hasFetchedWorkspaces: boolean;
  isHydratedFromCache: boolean;
  isLoadingWorkspaces: boolean;
  isLoadingWorkspaceDetail: boolean;
  isLoadingBoard: boolean;
  inFlightTaskIds: string[];

  hydrateFromCache: (explicitUserId?: string | null) => boolean;
  setActiveTab: (tab: DashboardTab) => void;
  setAiCoPilotSubTab: (subTab: AiCoPilotSubTab) => void;
  openAiCoPilot: (subTab: AiCoPilotSubTab) => void;
  fetchWorkspaces: (options?: { silent?: boolean }) => Promise<WorkspaceSummary[]>;
  selectWorkspace: (
    workspaceId: string,
    options?: {
      knownBoardId?: string | null;
      silent?: boolean;
      preserveTab?: boolean;
    }
  ) => Promise<void>;
  fetchBoard: (boardId: string, options?: { silent?: boolean }) => Promise<void>;
  createWorkspace: (payload: CreateWorkspacePayload) => Promise<WorkspaceSummary>;
  updateWorkspace: (
    workspaceId: string,
    payload: UpdateWorkspacePayload
  ) => Promise<WorkspaceSummary>;
  deleteWorkspace: (workspaceId: string) => Promise<void>;
  inviteMember: (
    workspaceId: string,
    payload: InviteMemberPayload
  ) => Promise<WorkspaceMember>;
  updateMemberRole: (
    workspaceId: string,
    memberId: string,
    role: WorkspaceRole
  ) => Promise<WorkspaceMember>;
  removeMember: (workspaceId: string, memberId: string) => Promise<void>;
  setActivityLogs: (workspaceId: string, logs: ActivityLog[]) => void;
  deleteActivity: (workspaceId: string, activityId: string) => Promise<void>;
  clearActivities: (workspaceId: string) => Promise<void>;
  setOnlineUserIds: (workspaceId: string | undefined, userIds: string[]) => void;

  // Board, Column & Task CRUD + Optimistic DnD + Time & Comments
  createColumn: (boardId: string, title: string) => Promise<Column>;
  deleteColumn: (boardId: string, columnId: string) => Promise<void>;
  createTask: (payload: CreateTaskPayload) => Promise<Task>;
  updateTask: (taskId: string, payload: UpdateTaskPayload) => Promise<Task>;
  deleteTask: (taskId: string, columnId: string) => Promise<void>;
  logTaskTime: (taskId: string, hours: number) => Promise<Task>;
  setTaskComments: (taskId: string, comments: TaskComment[]) => void;
  moveTaskOptimistic: (payload: MoveTaskOptimisticPayload) => Promise<void>;

  // Real-time Socket.io state updaters (idempotent / deduplicated)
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
  handleTaskCommented: (payload: {
    workspaceId?: string;
    boardId?: string;
    taskId: string;
    comment: TaskComment;
  }) => void;
  handleColumnUpdated: (payload: {
    action: string;
    boardId: string;
    column?: Column;
    columnId?: string;
  }) => void;
  handleBoardRefreshed: (payload: { boardId: string }) => void;
  handleActivityCreated: (activity: ActivityLog) => void;
  handleActivityDeleted: (payload: {
    workspaceId: string;
    activityId: string;
  }) => void;
  handleActivitiesCleared: (payload: { workspaceId: string }) => void;
  handleWorkspaceUpdated: (payload: {
    workspaceId: string;
    workspace: Partial<WorkspaceSummary>;
  }) => void;
  handleWorkspaceDeleted: (payload: {
    workspaceId: string;
    workspaceName?: string;
  }) => void;
  handleMemberRoleUpdated: (payload: {
    workspaceId: string;
    member: WorkspaceMember;
  }) => void;
  handleMemberRemoved: (payload: {
    workspaceId: string;
    memberId: string;
    userId: string;
  }) => void;

  reset: (
    userIdToClear?: string | null,
    options?: { clearPersistedCache?: boolean }
  ) => void;
}

const sortTasks = (tasks: Task[]): Task[] =>
  [...tasks].sort((a, b) => a.order - b.order);

const sortColumns = (columns: Column[]): Column[] =>
  [...columns].sort((a, b) => a.order - b.order);

const cloneBoard = (board: BoardDetail): BoardDetail => ({
  ...board,
  columns: board.columns.map((col) => ({
    ...col,
    tasks: col.tasks.map((task) => ({ ...task })),
  })),
});

const reconcileTaskIntoBoard = (board: BoardDetail, task: Task): BoardDetail => {
  let changed = false;

  const columns = board.columns.map((column) => {
    const existingInCol = column.tasks.find((t) => t.id === task.id);

    if (column.id === task.columnId) {
      if (
        existingInCol &&
        existingInCol.updatedAt === task.updatedAt &&
        existingInCol.order === task.order &&
        existingInCol.columnId === task.columnId &&
        existingInCol.loggedHours === task.loggedHours
      ) {
        return column;
      }

      changed = true;
      const withoutTask = column.tasks.filter((t) => t.id !== task.id);
      const mergedTask: Task = {
        ...existingInCol,
        ...task,
        _count: task._count ?? existingInCol?._count,
      };
      const nextTasks = sortTasks([...withoutTask, mergedTask]);
      return { ...column, tasks: nextTasks };
    }

    if (existingInCol) {
      changed = true;
      return {
        ...column,
        tasks: column.tasks.filter((t) => t.id !== task.id),
      };
    }

    return column;
  });

  // Also refresh any task cards whose `blockedByTask` references this updated task
  const syncedColumns = columns.map((column) => {
    let colChanged = false;
    const nextTasks = column.tasks.map((t) => {
      if (t.blockedByTask && t.blockedByTask.id === task.id) {
        const destCol = columns.find((c) => c.id === task.columnId);
        if (
          t.blockedByTask.title !== task.title ||
          t.blockedByTask.columnId !== task.columnId ||
          t.blockedByTask.priority !== task.priority
        ) {
          colChanged = true;
          changed = true;
          return {
            ...t,
            blockedByTask: {
              ...t.blockedByTask,
              title: task.title,
              priority: task.priority,
              columnId: task.columnId,
              column: destCol
                ? { id: destCol.id, title: destCol.title }
                : t.blockedByTask.column,
            },
          };
        }
      }
      return t;
    });
    return colChanged ? { ...column, tasks: nextTasks } : column;
  });

  return changed ? { ...board, columns: syncedColumns } : board;
};

const removeTaskFromBoard = (
  board: BoardDetail,
  taskId: string,
  columnId?: string
): BoardDetail => {
  let changed = false;

  const columns = board.columns.map((column) => {
    const shouldCheckDelete = !columnId || column.id === columnId;
    const hasTask = shouldCheckDelete && column.tasks.some((t) => t.id === taskId);

    let nextTasks = hasTask
      ? column.tasks
          .filter((t) => t.id !== taskId)
          .map((t, index) => ({ ...t, order: index }))
      : column.tasks;

    if (hasTask) changed = true;

    let depCleared = false;
    nextTasks = nextTasks.map((t) => {
      if (t.blockedByTaskId === taskId || t.blockedByTask?.id === taskId) {
        depCleared = true;
        changed = true;
        return {
          ...t,
          blockedByTaskId: null,
          blockedByTask: null,
        };
      }
      return t;
    });

    return hasTask || depCleared ? { ...column, tasks: nextTasks } : column;
  });

  return changed ? { ...board, columns } : board;
};

const AUTH_SESSION_STORAGE_KEY = "nexusai-auth";

const getCurrentSessionUserId = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    const rawUser = window.sessionStorage.getItem("user");
    if (rawUser) {
      const parsedUser = JSON.parse(rawUser) as { id?: string } | null;
      if (parsedUser?.id) return parsedUser.id;
    }

    const raw = window.sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      state?: { user?: { id?: string } | null };
    };
    return parsed?.state?.user?.id ?? null;
  } catch {
    return null;
  }
};

const getActiveWorkspaceKey = (userId: string): string =>
  `nexus_active_workspace_${userId}`;

const getWorkspaceCacheKey = (userId: string): string =>
  `nexus_workspace_cache_${userId}`;

interface WorkspaceCacheSnapshot {
  userId: string;
  workspaces: WorkspaceSummary[];
  activeWorkspaceId: string | null;
  activeWorkspace: WorkspaceDetail | null;
  activeBoard: BoardDetail | null;
  members: WorkspaceMember[];
  activityLogs: ActivityLog[];
  cachedAt: number;
}

const readSavedWorkspaceId = (userId: string | null): string | null => {
  if (typeof window === "undefined" || !userId) return null;
  try {
    return window.localStorage.getItem(getActiveWorkspaceKey(userId));
  } catch {
    return null;
  }
};

const saveActiveWorkspaceId = (
  userId: string | null,
  workspaceId: string | null
): void => {
  if (typeof window === "undefined" || !userId) return;
  try {
    const key = getActiveWorkspaceKey(userId);
    if (workspaceId) {
      window.localStorage.setItem(key, workspaceId);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

const readWorkspaceCache = (
  userId: string | null
): WorkspaceCacheSnapshot | null => {
  if (typeof window === "undefined" || !userId) return null;
  try {
    const raw = window.localStorage.getItem(getWorkspaceCacheKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkspaceCacheSnapshot>;
    if (parsed.userId !== userId || !Array.isArray(parsed.workspaces)) {
      return null;
    }
    return {
      userId,
      workspaces: parsed.workspaces,
      activeWorkspaceId: parsed.activeWorkspaceId ?? null,
      activeWorkspace: parsed.activeWorkspace ?? null,
      activeBoard: parsed.activeBoard ?? null,
      members: Array.isArray(parsed.members) ? parsed.members : [],
      activityLogs: Array.isArray(parsed.activityLogs)
        ? parsed.activityLogs
        : [],
      cachedAt: typeof parsed.cachedAt === "number" ? parsed.cachedAt : 0,
    };
  } catch {
    return null;
  }
};

const writeWorkspaceCache = (snapshot: WorkspaceCacheSnapshot): void => {
  if (typeof window === "undefined" || !snapshot.userId) return;
  try {
    window.localStorage.setItem(
      getWorkspaceCacheKey(snapshot.userId),
      JSON.stringify(snapshot)
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

const clearWorkspaceCache = (userId: string | null): void => {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      window.localStorage.removeItem(getWorkspaceCacheKey(userId));
      window.localStorage.removeItem(getActiveWorkspaceKey(userId));
    }
    // Remove legacy unscoped keys so stale data never bleeds across users
    window.localStorage.removeItem("nexus_active_workspace_id");
    window.localStorage.removeItem("nexus_workspace_cache_v1");
  } catch {
    // Ignore storage errors
  }
};

// Module-level in-flight deduplication to prevent React StrictMode double-fetches
let inFlightWorkspacesRequest: Promise<WorkspaceSummary[]> | null = null;
const inFlightSelectRequests = new Map<string, Promise<void>>();
const inFlightBoardRequests = new Map<string, Promise<void>>();

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  cacheOwnerUserId: null,
  workspaces: [],
  activeWorkspaceId: null,
  activeWorkspace: null,
  activeBoard: null,
  members: [],
  onlineUserIds: [],
  activityLogs: [],
  taskCommentsByTaskId: {},
  activeTab: "board",
  aiCoPilotSubTab: "notes",
  isFetchingWorkspaces: true,
  hasFetchedWorkspaces: false,
  isHydratedFromCache: false,
  isLoadingWorkspaces: true,
  isLoadingWorkspaceDetail: false,
  isLoadingBoard: false,
  inFlightTaskIds: [],

  hydrateFromCache: (explicitUserId) => {
    const currentUserId = explicitUserId ?? getCurrentSessionUserId();
    if (!currentUserId) {
      return false;
    }

    // If the logged-in user changed in this tab, discard stale in-memory state immediately
    if (
      get().cacheOwnerUserId &&
      get().cacheOwnerUserId !== currentUserId
    ) {
      set({
        cacheOwnerUserId: currentUserId,
        workspaces: [],
        activeWorkspaceId: readSavedWorkspaceId(currentUserId),
        activeWorkspace: null,
        activeBoard: null,
        members: [],
        onlineUserIds: [],
        activityLogs: [],
        taskCommentsByTaskId: {},
        isHydratedFromCache: false,
        hasFetchedWorkspaces: false,
        isFetchingWorkspaces: true,
        isLoadingWorkspaces: true,
      });
    }

    if (
      get().isHydratedFromCache &&
      get().cacheOwnerUserId === currentUserId
    ) {
      return Boolean(get().activeWorkspace && get().activeBoard);
    }

    const cached = readWorkspaceCache(currentUserId);
    if (!cached || cached.workspaces.length === 0) {
      set({
        cacheOwnerUserId: currentUserId,
        activeWorkspaceId: readSavedWorkspaceId(currentUserId),
        isHydratedFromCache: true,
      });
      return false;
    }

    const hasFullActiveState = Boolean(
      cached.activeWorkspace && cached.activeBoard
    );

    const roleDefaultTab = cached.activeWorkspace
      ? getDefaultTabForRole(cached.activeWorkspace.role)
      : "board";

    set({
      cacheOwnerUserId: currentUserId,
      workspaces: cached.workspaces,
      activeWorkspaceId:
        cached.activeWorkspaceId ?? cached.activeWorkspace?.id ?? null,
      activeWorkspace: cached.activeWorkspace,
      activeBoard: cached.activeBoard,
      members: cached.members,
      activityLogs: cached.activityLogs,
      activeTab: roleDefaultTab,
      isHydratedFromCache: true,
      hasFetchedWorkspaces: hasFullActiveState,
      isFetchingWorkspaces: !hasFullActiveState,
      isLoadingWorkspaces: !hasFullActiveState,
    });

    return hasFullActiveState;
  },

  setActiveTab: (tab) => {
    const role = get().activeWorkspace?.role;
    if (role && !isTabAllowedForRole(tab, role)) {
      set({ activeTab: getDefaultTabForRole(role) });
      return;
    }
    set({ activeTab: tab });
  },

  setAiCoPilotSubTab: (subTab) => set({ aiCoPilotSubTab: subTab }),

  openAiCoPilot: (subTab) => {
    const role = get().activeWorkspace?.role;
    if (role && !isTabAllowedForRole("ai-copilot", role)) {
      return;
    }
    set({ aiCoPilotSubTab: subTab, activeTab: "ai-copilot" });
  },

  fetchWorkspaces: async (options) => {
    if (inFlightWorkspacesRequest) {
      return inFlightWorkspacesRequest;
    }

    const hasCachedWorkspace = Boolean(
      get().activeWorkspace && get().activeBoard
    );
    const silent = options?.silent ?? hasCachedWorkspace;

    if (!silent) {
      set({ isFetchingWorkspaces: true, isLoadingWorkspaces: true });
    }

    const request = (async (): Promise<WorkspaceSummary[]> => {
      try {
        const currentUserId = getCurrentSessionUserId();
        const response = await api.get<
          ApiSuccessResponse<{ workspaces: WorkspaceSummary[] }>
        >("/workspaces");
        const workspaces = response.data.data.workspaces;
        set({
          workspaces,
          ...(currentUserId ? { cacheOwnerUserId: currentUserId } : {}),
        });

        if (workspaces.length === 0) {
          saveActiveWorkspaceId(currentUserId, null);
          clearWorkspaceCache(currentUserId);
          set({
            activeWorkspaceId: null,
            activeWorkspace: null,
            activeBoard: null,
            members: [],
            onlineUserIds: [],
            activityLogs: [],
          });
          return workspaces;
        }

        const preferredId =
          get().activeWorkspace?.id ??
          get().activeWorkspaceId ??
          readSavedWorkspaceId(currentUserId);

        const targetWorkspace =
          (preferredId
            ? workspaces.find((ws) => ws.id === preferredId)
            : undefined) ?? workspaces[0];

        const sameWorkspaceAsLoaded =
          get().activeWorkspace?.id === targetWorkspace.id;

        await get().selectWorkspace(targetWorkspace.id, {
          knownBoardId:
            targetWorkspace.primaryBoardId ??
            (get().activeBoard?.workspaceId === targetWorkspace.id
              ? get().activeBoard?.id
              : null),
          silent,
          preserveTab: sameWorkspaceAsLoaded,
        });

        return workspaces;
      } catch (err) {
        throw new Error(getApiErrorMessage(err, "Failed to load workspaces"));
      } finally {
        inFlightWorkspacesRequest = null;
        set({
          isFetchingWorkspaces: false,
          isLoadingWorkspaces: false,
          hasFetchedWorkspaces: true,
        });
      }
    })();

    inFlightWorkspacesRequest = request;
    return request;
  },

  selectWorkspace: async (workspaceId, options) => {
    const existingInFlight = inFlightSelectRequests.get(workspaceId);
    if (existingInFlight) {
      return existingInFlight;
    }

    const previousWorkspaceId = get().activeWorkspace?.id ?? null;
    const isSwitchingWorkspace =
      previousWorkspaceId !== null && previousWorkspaceId !== workspaceId;

    const currentUserId = getCurrentSessionUserId();
    saveActiveWorkspaceId(currentUserId, workspaceId);

    const silent =
      options?.silent ??
      Boolean(
        get().activeWorkspace?.id === workspaceId &&
          get().activeBoard?.workspaceId === workspaceId
      );

    if (!silent) {
      set({
        activeWorkspaceId: workspaceId,
        isLoadingWorkspaceDetail: true,
        ...(isSwitchingWorkspace ? { onlineUserIds: [] } : {}),
      });
    } else {
      set({
        activeWorkspaceId: workspaceId,
        ...(isSwitchingWorkspace ? { onlineUserIds: [] } : {}),
      });
    }

    const knownBoardId =
      options?.knownBoardId ??
      get().workspaces.find((ws) => ws.id === workspaceId)?.primaryBoardId ??
      null;

    const resolveNextTab = (role: WorkspaceRole): DashboardTab => {
      const currentTab = get().activeTab;
      if (
        options?.preserveTab &&
        !isSwitchingWorkspace &&
        isTabAllowedForRole(currentTab, role)
      ) {
        return currentTab;
      }
      return getDefaultTabForRole(role);
    };

    const request = (async (): Promise<void> => {
      try {
        if (knownBoardId) {
          const [workspaceRes, boardRes] = await Promise.all([
            api.get<ApiSuccessResponse<{ workspace: WorkspaceDetail }>>(
              `/workspaces/${workspaceId}`
            ),
            api
              .get<ApiSuccessResponse<{ board: BoardDetail }>>(
                `/boards/${knownBoardId}`
              )
              .catch(() => null),
          ]);

          const workspace = workspaceRes.data.data.workspace;
          const board = boardRes?.data.data.board ?? null;

          set({
            activeWorkspaceId: workspace.id,
            activeWorkspace: workspace,
            members: workspace.members ?? [],
            activityLogs: workspace.activityLogs ?? [],
            activeTab: resolveNextTab(workspace.role),
            ...(board ? { activeBoard: board } : {}),
            isLoadingWorkspaceDetail: false,
            isLoadingBoard: false,
          });

          if (!board) {
            const fallbackBoardId = workspace.boards?.[0]?.id;
            if (fallbackBoardId) {
              await get().fetchBoard(fallbackBoardId, { silent });
            } else {
              set({ activeBoard: null });
            }
          }
          return;
        }

        const response = await api.get<
          ApiSuccessResponse<{ workspace: WorkspaceDetail }>
        >(`/workspaces/${workspaceId}`);
        const workspace = response.data.data.workspace;

        set({
          activeWorkspaceId: workspace.id,
          activeWorkspace: workspace,
          members: workspace.members ?? [],
          activityLogs: workspace.activityLogs ?? [],
          activeTab: resolveNextTab(workspace.role),
          isLoadingWorkspaceDetail: false,
        });

        const firstBoardId = workspace.boards?.[0]?.id;
        if (firstBoardId) {
          await get().fetchBoard(firstBoardId, { silent });
        } else {
          set({ activeBoard: null });
        }
      } catch (err) {
        set({ isLoadingWorkspaceDetail: false });
        throw new Error(
          getApiErrorMessage(err, "Failed to load workspace details")
        );
      } finally {
        inFlightSelectRequests.delete(workspaceId);
      }
    })();

    inFlightSelectRequests.set(workspaceId, request);
    return request;
  },

  fetchBoard: async (boardId, options) => {
    const existingInFlight = inFlightBoardRequests.get(boardId);
    if (existingInFlight) {
      return existingInFlight;
    }

    const silent = options?.silent ?? get().activeBoard?.id === boardId;
    if (!silent) {
      set({ isLoadingBoard: true });
    }

    const request = (async (): Promise<void> => {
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
      } finally {
        inFlightBoardRequests.delete(boardId);
      }
    })();

    inFlightBoardRequests.set(boardId, request);
    return request;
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

  updateWorkspace: async (workspaceId, payload) => {
    try {
      const response = await api.patch<
        ApiSuccessResponse<{ workspace: WorkspaceSummary }>
      >(`/workspaces/${workspaceId}`, payload);
      const updated = response.data.data.workspace;
      get().handleWorkspaceUpdated({ workspaceId, workspace: updated });
      return updated;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to update workspace"));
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

  updateMemberRole: async (workspaceId, memberId, role) => {
    try {
      const response = await api.patch<
        ApiSuccessResponse<{ member: WorkspaceMember }>
      >(`/workspaces/${workspaceId}/members/${memberId}/role`, { role });
      const updatedMember = response.data.data.member;
      get().handleMemberRoleUpdated({ workspaceId, member: updatedMember });
      return updatedMember;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to update member role"));
    }
  },

  removeMember: async (workspaceId, memberId) => {
    try {
      const response = await api.delete<
        ApiSuccessResponse<{ removedMemberId: string; removedUserId: string }>
      >(`/workspaces/${workspaceId}/members/${memberId}`);
      const { removedMemberId, removedUserId } = response.data.data;
      get().handleMemberRemoved({
        workspaceId,
        memberId: removedMemberId,
        userId: removedUserId,
      });
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to remove member"));
    }
  },

  setOnlineUserIds: (workspaceId, userIds) => {
    set((state) => {
      if (
        workspaceId &&
        state.activeWorkspaceId &&
        workspaceId !== state.activeWorkspaceId
      ) {
        return state;
      }
      return { onlineUserIds: Array.from(new Set(userIds)) };
    });
  },

  setActivityLogs: (workspaceId, logs) => {
    set((state) => {
      if (
        state.activeWorkspace &&
        state.activeWorkspace.id !== workspaceId
      ) {
        return state;
      }
      return {
        activityLogs: logs,
        activeWorkspace: state.activeWorkspace
          ? { ...state.activeWorkspace, activityLogs: logs }
          : null,
      };
    });
  },

  deleteWorkspace: async (workspaceId) => {
    try {
      await api.delete(`/workspaces/${workspaceId}`);
      get().handleWorkspaceDeleted({ workspaceId });
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to delete workspace"));
    }
  },

  deleteActivity: async (workspaceId, activityId) => {
    const prevLogs = get().activityLogs;
    const prevWsLogs = get().activeWorkspace?.activityLogs;

    // Optimistic removal
    const nextLogs = prevLogs.filter((log) => log.id !== activityId);
    set((state) => ({
      activityLogs: nextLogs,
      activeWorkspace:
        state.activeWorkspace?.id === workspaceId
          ? { ...state.activeWorkspace, activityLogs: nextLogs }
          : state.activeWorkspace,
    }));

    try {
      await api.delete(`/workspaces/${workspaceId}/activities/${activityId}`);
    } catch (err) {
      // Roll back on failure
      set((state) => ({
        activityLogs: prevLogs,
        activeWorkspace:
          state.activeWorkspace?.id === workspaceId && prevWsLogs
            ? { ...state.activeWorkspace, activityLogs: prevWsLogs }
            : state.activeWorkspace,
      }));
      throw new Error(getApiErrorMessage(err, "Failed to delete activity"));
    }
  },

  clearActivities: async (workspaceId) => {
    const prevLogs = get().activityLogs;
    const prevWsLogs = get().activeWorkspace?.activityLogs;

    // Optimistic clear
    set((state) => ({
      activityLogs: [],
      activeWorkspace:
        state.activeWorkspace?.id === workspaceId
          ? { ...state.activeWorkspace, activityLogs: [] }
          : state.activeWorkspace,
    }));

    try {
      await api.delete(`/workspaces/${workspaceId}/activities`);
    } catch (err) {
      // Roll back on failure
      set((state) => ({
        activityLogs: prevLogs,
        activeWorkspace:
          state.activeWorkspace?.id === workspaceId && prevWsLogs
            ? { ...state.activeWorkspace, activityLogs: prevWsLogs }
            : state.activeWorkspace,
      }));
      throw new Error(getApiErrorMessage(err, "Failed to clear activity log"));
    }
  },

  createColumn: async (boardId, title) => {
    try {
      const response = await api.post<ApiSuccessResponse<{ column: Column }>>(
        `/boards/${boardId}/columns`,
        { title }
      );
      const column = response.data.data.column;
      get().handleColumnUpdated({ action: "created", boardId, column });
      return column;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to create column"));
    }
  },

  deleteColumn: async (boardId, columnId) => {
    try {
      await api.delete(`/boards/${boardId}/columns/${columnId}`);
      get().handleColumnUpdated({ action: "deleted", boardId, columnId });
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to delete column"));
    }
  },

  createTask: async (payload) => {
    try {
      const response = await api.post<ApiSuccessResponse<{ task: Task }>>(
        "/tasks",
        payload
      );
      const task = response.data.data.task;
      const activeBoardId = get().activeBoard?.id;
      if (activeBoardId) {
        get().handleTaskCreated({ boardId: activeBoardId, task });
      }
      return task;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to create task"));
    }
  },

  updateTask: async (taskId, payload) => {
    set((state) => ({
      inFlightTaskIds: state.inFlightTaskIds.includes(taskId)
        ? state.inFlightTaskIds
        : [...state.inFlightTaskIds, taskId],
    }));

    try {
      const response = await api.patch<ApiSuccessResponse<{ task: Task }>>(
        `/tasks/${taskId}`,
        payload
      );
      const task = response.data.data.task;

      set((state) => ({
        inFlightTaskIds: state.inFlightTaskIds.filter((id) => id !== taskId),
        activeBoard: state.activeBoard
          ? reconcileTaskIntoBoard(state.activeBoard, task)
          : null,
      }));

      return task;
    } catch (err) {
      set((state) => ({
        inFlightTaskIds: state.inFlightTaskIds.filter((id) => id !== taskId),
      }));
      throw new Error(getApiErrorMessage(err, "Failed to update task"));
    }
  },

  deleteTask: async (taskId, columnId) => {
    const previousBoard = get().activeBoard
      ? cloneBoard(get().activeBoard!)
      : null;

    set((state) => ({
      inFlightTaskIds: state.inFlightTaskIds.includes(taskId)
        ? state.inFlightTaskIds
        : [...state.inFlightTaskIds, taskId],
      activeBoard: state.activeBoard
        ? removeTaskFromBoard(state.activeBoard, taskId, columnId)
        : null,
    }));

    try {
      await api.delete(`/tasks/${taskId}`);
      set((state) => ({
        inFlightTaskIds: state.inFlightTaskIds.filter((id) => id !== taskId),
      }));
    } catch (err) {
      set((state) => ({
        inFlightTaskIds: state.inFlightTaskIds.filter((id) => id !== taskId),
        activeBoard: previousBoard ?? state.activeBoard,
      }));
      throw new Error(getApiErrorMessage(err, "Failed to delete task"));
    }
  },

  logTaskTime: async (taskId, hours) => {
    try {
      const response = await api.post<ApiSuccessResponse<{ task: Task }>>(
        `/tasks/${taskId}/log-time`,
        { hours }
      );
      const task = response.data.data.task;

      set((state) => ({
        activeBoard: state.activeBoard
          ? reconcileTaskIntoBoard(state.activeBoard, task)
          : null,
      }));

      return task;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, "Failed to log time"));
    }
  },

  setTaskComments: (taskId, comments) => {
    set((state) => ({
      taskCommentsByTaskId: {
        ...state.taskCommentsByTaskId,
        [taskId]: comments,
      },
    }));
  },

  moveTaskOptimistic: async ({
    taskId,
    sourceColumnId,
    destinationColumnId,
    destinationIndex,
  }) => {
    const currentBoard = get().activeBoard;
    if (!currentBoard) return;

    const previousBoard = cloneBoard(currentBoard);
    const optimisticBoard = cloneBoard(currentBoard);

    const sourceCol = optimisticBoard.columns.find(
      (col) => col.id === sourceColumnId
    );
    const destCol = optimisticBoard.columns.find(
      (col) => col.id === destinationColumnId
    );
    if (!sourceCol || !destCol) return;

    const currentIndex = sourceCol.tasks.findIndex((t) => t.id === taskId);
    if (currentIndex === -1) return;

    const [movedTask] = sourceCol.tasks.splice(currentIndex, 1);
    const clampedIndex = Math.max(
      0,
      Math.min(destinationIndex, destCol.tasks.length)
    );

    movedTask.columnId = destinationColumnId;
    destCol.tasks.splice(clampedIndex, 0, movedTask);

    sourceCol.tasks = sourceCol.tasks.map((task, idx) => ({
      ...task,
      order: idx,
    }));
    if (destinationColumnId !== sourceColumnId) {
      destCol.tasks = destCol.tasks.map((task, idx) => ({
        ...task,
        order: idx,
      }));
    }

    for (const col of optimisticBoard.columns) {
      for (const t of col.tasks) {
        if (t.blockedByTask && t.blockedByTask.id === taskId) {
          t.blockedByTask = {
            ...t.blockedByTask,
            columnId: destinationColumnId,
            column: { id: destCol.id, title: destCol.title },
          };
        }
      }
    }

    set((state) => ({
      activeBoard: optimisticBoard,
      inFlightTaskIds: state.inFlightTaskIds.includes(taskId)
        ? state.inFlightTaskIds
        : [...state.inFlightTaskIds, taskId],
    }));

    try {
      const response = await api.patch<ApiSuccessResponse<{ task: Task }>>(
        `/tasks/${taskId}`,
        {
          columnId: destinationColumnId,
          order: clampedIndex,
        }
      );
      const updatedTask = response.data.data.task;

      set((state) => ({
        inFlightTaskIds: state.inFlightTaskIds.filter((id) => id !== taskId),
        activeBoard: state.activeBoard
          ? reconcileTaskIntoBoard(state.activeBoard, updatedTask)
          : null,
      }));
    } catch (err) {
      set((state) => ({
        inFlightTaskIds: state.inFlightTaskIds.filter((id) => id !== taskId),
        activeBoard: previousBoard,
      }));
      throw new Error(getApiErrorMessage(err, "Failed to move task"));
    }
  },

  handleTaskCreated: ({ boardId, task }) => {
    set((state) => {
      if (!state.activeBoard || state.activeBoard.id !== boardId) {
        return state;
      }

      const nextBoard = reconcileTaskIntoBoard(state.activeBoard, task);
      return nextBoard === state.activeBoard ? state : { activeBoard: nextBoard };
    });
  },

  handleTaskUpdated: ({ boardId, task }) => {
    set((state) => {
      if (!state.activeBoard || state.activeBoard.id !== boardId) {
        return state;
      }

      if (state.inFlightTaskIds.includes(task.id)) {
        return state;
      }

      const nextBoard = reconcileTaskIntoBoard(state.activeBoard, task);
      return nextBoard === state.activeBoard ? state : { activeBoard: nextBoard };
    });
  },

  handleTaskDeleted: ({ boardId, columnId, taskId }) => {
    set((state) => {
      if (!state.activeBoard || state.activeBoard.id !== boardId) {
        return state;
      }

      const nextBoard = removeTaskFromBoard(state.activeBoard, taskId, columnId);
      return nextBoard === state.activeBoard ? state : { activeBoard: nextBoard };
    });
  },

  handleTaskCommented: ({ taskId, comment }) => {
    set((state) => {
      const existingList = state.taskCommentsByTaskId[taskId] ?? [];
      if (existingList.some((c) => c.id === comment.id)) {
        return state;
      }

      const nextComments = [...existingList, comment];
      const nextBoard = state.activeBoard
        ? {
            ...state.activeBoard,
            columns: state.activeBoard.columns.map((col) => ({
              ...col,
              tasks: col.tasks.map((task) =>
                task.id === taskId
                  ? {
                      ...task,
                      _count: {
                        comments: (task._count?.comments ?? 0) + 1,
                      },
                    }
                  : task
              ),
            })),
          }
        : null;

      return {
        taskCommentsByTaskId: {
          ...state.taskCommentsByTaskId,
          [taskId]: nextComments,
        },
        activeBoard: nextBoard,
      };
    });
  },

  handleColumnUpdated: ({ action, boardId, column, columnId }) => {
    set((state) => {
      if (!state.activeBoard || state.activeBoard.id !== boardId) {
        return state;
      }

      if (action === "deleted" && columnId) {
        const remaining = state.activeBoard.columns
          .filter((c) => c.id !== columnId)
          .map((c, idx) => ({ ...c, order: idx }));
        return {
          activeBoard: {
            ...state.activeBoard,
            columns: remaining,
          },
        };
      }

      if (!column) return state;

      const exists = state.activeBoard.columns.some((c) => c.id === column.id);
      const nextColumns = exists
        ? state.activeBoard.columns.map((c) =>
            c.id === column.id
              ? { ...c, ...column, tasks: column.tasks ?? c.tasks }
              : c
          )
        : [
            ...state.activeBoard.columns,
            { ...column, tasks: column.tasks ?? [] },
          ];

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

  handleActivityDeleted: ({ workspaceId, activityId }) => {
    set((state) => {
      if (
        state.activeWorkspace &&
        state.activeWorkspace.id !== workspaceId
      ) {
        return state;
      }
      if (!state.activityLogs.some((log) => log.id === activityId)) {
        return state;
      }
      const nextLogs = state.activityLogs.filter((log) => log.id !== activityId);
      return {
        activityLogs: nextLogs,
        activeWorkspace: state.activeWorkspace
          ? { ...state.activeWorkspace, activityLogs: nextLogs }
          : null,
      };
    });
  },

  handleActivitiesCleared: ({ workspaceId }) => {
    set((state) => {
      if (
        state.activeWorkspace &&
        state.activeWorkspace.id !== workspaceId
      ) {
        return state;
      }
      return {
        activityLogs: [],
        activeWorkspace: state.activeWorkspace
          ? { ...state.activeWorkspace, activityLogs: [] }
          : null,
      };
    });
  },

  handleWorkspaceUpdated: ({ workspaceId, workspace }) => {
    set((state) => ({
      workspaces: state.workspaces.map((ws) =>
        ws.id === workspaceId
          ? {
              ...ws,
              name: workspace.name ?? ws.name,
              description:
                workspace.description !== undefined
                  ? workspace.description
                  : ws.description,
            }
          : ws
      ),
      activeWorkspace:
        state.activeWorkspace?.id === workspaceId
          ? {
              ...state.activeWorkspace,
              name: workspace.name ?? state.activeWorkspace.name,
              description:
                workspace.description !== undefined
                  ? workspace.description
                  : state.activeWorkspace.description,
            }
          : state.activeWorkspace,
    }));
  },

  handleWorkspaceDeleted: ({ workspaceId }) => {
    const state = get();
    const remainingWorkspaces = state.workspaces.filter(
      (ws) => ws.id !== workspaceId
    );
    const wasActive =
      state.activeWorkspace?.id === workspaceId ||
      state.activeWorkspaceId === workspaceId;
    const ownerUserId = state.cacheOwnerUserId ?? getCurrentSessionUserId();

    if (!wasActive) {
      set({ workspaces: remainingWorkspaces });
      if (ownerUserId) {
        writeWorkspaceCache({
          userId: ownerUserId,
          workspaces: remainingWorkspaces,
          activeWorkspaceId: state.activeWorkspaceId,
          activeWorkspace: state.activeWorkspace,
          activeBoard: state.activeBoard,
          members: state.members,
          activityLogs: state.activityLogs,
          cachedAt: Date.now(),
        });
      }
      return;
    }

    const nextWorkspace = remainingWorkspaces[0] ?? null;
    if (!nextWorkspace) {
      clearWorkspaceCache(ownerUserId);
      set({
        workspaces: [],
        activeWorkspaceId: null,
        activeWorkspace: null,
        activeBoard: null,
        members: [],
        onlineUserIds: [],
        activityLogs: [],
        taskCommentsByTaskId: {},
        hasFetchedWorkspaces: true,
        isFetchingWorkspaces: false,
        isLoadingWorkspaces: false,
      });
      return;
    }

    saveActiveWorkspaceId(ownerUserId, nextWorkspace.id);
    set({
      workspaces: remainingWorkspaces,
      activeWorkspaceId: nextWorkspace.id,
      activeWorkspace: null,
      activeBoard: null,
      members: [],
      onlineUserIds: [],
      activityLogs: [],
      taskCommentsByTaskId: {},
      hasFetchedWorkspaces: true,
      isFetchingWorkspaces: false,
    });

    void get()
      .selectWorkspace(nextWorkspace.id, {
        knownBoardId: nextWorkspace.primaryBoardId ?? null,
      })
      .catch(() => {});
  },

  handleMemberRoleUpdated: ({ workspaceId, member }) => {
    set((state) => {
      const isCurrentWs =
        state.activeWorkspace?.id === workspaceId ||
        state.activeWorkspaceId === workspaceId;
      if (!isCurrentWs) {
        return state;
      }

      const updatedMembers = state.members.map((m) =>
        m.id === member.id ? { ...m, role: member.role } : m
      );

      return {
        members: updatedMembers,
        activeWorkspace: state.activeWorkspace
          ? {
              ...state.activeWorkspace,
              members: updatedMembers,
            }
          : null,
      };
    });
  },

  handleMemberRemoved: ({ workspaceId, memberId, userId }) => {
    set((state) => {
      const isCurrentWs =
        state.activeWorkspace?.id === workspaceId ||
        state.activeWorkspaceId === workspaceId;
      if (!isCurrentWs) {
        return state;
      }

      const updatedMembers = state.members.filter((m) => m.id !== memberId);
      const nextBoard = state.activeBoard
        ? {
            ...state.activeBoard,
            columns: state.activeBoard.columns.map((col) => ({
              ...col,
              tasks: col.tasks.map((t) =>
                t.assigneeId === userId
                  ? { ...t, assigneeId: null, assignee: null }
                  : t
              ),
            })),
          }
        : null;

      return {
        members: updatedMembers,
        onlineUserIds: state.onlineUserIds.filter((id) => id !== userId),
        workspaces: state.workspaces.map((ws) =>
          ws.id === workspaceId
            ? { ...ws, memberCount: updatedMembers.length }
            : ws
        ),
        activeWorkspace: state.activeWorkspace
          ? {
              ...state.activeWorkspace,
              members: updatedMembers,
              memberCount: updatedMembers.length,
            }
          : null,
        activeBoard: nextBoard,
      };
    });
  },

  reset: (userIdToClear, options) => {
    const resolvedUserId =
      userIdToClear ?? get().cacheOwnerUserId ?? getCurrentSessionUserId();
    if (options?.clearPersistedCache !== false) {
      clearWorkspaceCache(resolvedUserId);
    }
    inFlightWorkspacesRequest = null;
    inFlightSelectRequests.clear();
    inFlightBoardRequests.clear();
    set({
      cacheOwnerUserId: null,
      workspaces: [],
      activeWorkspaceId: null,
      activeWorkspace: null,
      activeBoard: null,
      members: [],
      onlineUserIds: [],
      activityLogs: [],
      taskCommentsByTaskId: {},
      activeTab: "board",
      aiCoPilotSubTab: "notes",
      isFetchingWorkspaces: true,
      hasFetchedWorkspaces: false,
      isHydratedFromCache: false,
      isLoadingWorkspaces: true,
      isLoadingWorkspaceDetail: false,
      isLoadingBoard: false,
      inFlightTaskIds: [],
    });
  },
}));

// Persist latest loaded workspace/board snapshot scoped strictly to the active userId
if (typeof window !== "undefined") {
  useWorkspaceStore.subscribe((state, prevState) => {
    const dataChanged =
      state.workspaces !== prevState.workspaces ||
      state.activeWorkspace !== prevState.activeWorkspace ||
      state.activeBoard !== prevState.activeBoard ||
      state.members !== prevState.members ||
      state.activityLogs !== prevState.activityLogs;

    if (!dataChanged || state.workspaces.length === 0) return;

    const currentUserId = state.cacheOwnerUserId ?? getCurrentSessionUserId();
    if (!currentUserId) return;

    writeWorkspaceCache({
      userId: currentUserId,
      workspaces: state.workspaces,
      activeWorkspaceId: state.activeWorkspaceId,
      activeWorkspace: state.activeWorkspace,
      activeBoard: state.activeBoard,
      members: state.members,
      activityLogs: state.activityLogs,
      cachedAt: Date.now(),
    });
  });
}
