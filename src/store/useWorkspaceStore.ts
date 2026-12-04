import { create } from "zustand";
import { api, getApiErrorMessage } from "@/lib/api";
import type {
  ActivityLog,
  ApiSuccessResponse,
  BoardDetail,
  Column,
  DashboardTab,
  Task,
  TaskPriority,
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
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceDetail | null;
  activeBoard: BoardDetail | null;
  members: WorkspaceMember[];
  activityLogs: ActivityLog[];
  activeTab: DashboardTab;
  isLoadingWorkspaces: boolean;
  isLoadingWorkspaceDetail: boolean;
  isLoadingBoard: boolean;
  inFlightTaskIds: string[];

  setActiveTab: (tab: DashboardTab) => void;
  fetchWorkspaces: () => Promise<WorkspaceSummary[]>;
  selectWorkspace: (workspaceId: string) => Promise<void>;
  fetchBoard: (boardId: string) => Promise<void>;
  createWorkspace: (payload: CreateWorkspacePayload) => Promise<WorkspaceSummary>;
  inviteMember: (
    workspaceId: string,
    payload: InviteMemberPayload
  ) => Promise<WorkspaceMember>;

  // Board, Column & Task CRUD + Optimistic DnD
  createColumn: (boardId: string, title: string) => Promise<Column>;
  createTask: (payload: CreateTaskPayload) => Promise<Task>;
  updateTask: (taskId: string, payload: UpdateTaskPayload) => Promise<Task>;
  deleteTask: (taskId: string, columnId: string) => Promise<void>;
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
        existingInCol.columnId === task.columnId
      ) {
        return column;
      }

      changed = true;
      const withoutTask = column.tasks.filter((t) => t.id !== task.id);
      const nextTasks = sortTasks([...withoutTask, task]);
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

    // Clear blockedByTask reference on any dependent cards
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
  inFlightTaskIds: [],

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

    // Optimistically remove task from board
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
      // Rollback on failure
      set((state) => ({
        inFlightTaskIds: state.inFlightTaskIds.filter((id) => id !== taskId),
        activeBoard: previousBoard ?? state.activeBoard,
      }));
      throw new Error(getApiErrorMessage(err, "Failed to delete task"));
    }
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

    // Recompute contiguous order values in affected columns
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

    // Also update blockedByTask column status references optimistically across board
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
      // Roll back to exact previous state on API failure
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

      // Avoid overwriting an active optimistic drag/edit initiated by this client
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

  handleColumnUpdated: ({ boardId, column }) => {
    set((state) => {
      if (!state.activeBoard || state.activeBoard.id !== boardId) {
        return state;
      }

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
      inFlightTaskIds: [],
    }),
}));
