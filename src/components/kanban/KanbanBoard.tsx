"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { DragDropContext, Droppable, DropResult } from "@hello-pangea/dnd";
import {
  Flame,
  Kanban,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyStateGraphic } from "@/components/ui/EmptyStateGraphic";
import { fireTaskDoneConfetti } from "@/lib/confetti";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { Column, Task } from "@/types";
import { TaskCard } from "./TaskCard";
import { TaskModal } from "./TaskModal";

type BoardFilter = "all" | "mine" | "high_urgent" | "blocked";

const isDoneTitle = (title?: string | null): boolean =>
  (title ?? "").trim().toLowerCase() === "done";

const getColumnAccentDot = (title: string): string => {
  const normalized = title.trim().toLowerCase();
  if (normalized === "done") return "bg-emerald-400";
  if (normalized.includes("review")) return "bg-amber-400";
  if (normalized.includes("progress")) return "bg-[#6366F1]";
  return "bg-zinc-400 dark:bg-zinc-500";
};

export function KanbanBoard() {
  const currentUser = useAuthStore((state) => state.user);
  const {
    activeWorkspace,
    activeBoard,
    isLoadingBoard,
    fetchBoard,
    createColumn,
    moveTaskOptimistic,
  } = useWorkspaceStore();

  const [filter, setFilter] = useState<BoardFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [defaultColumnId, setDefaultColumnId] = useState<string | null>(null);

  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState("");
  const [isCreatingColumn, setIsCreatingColumn] = useState(false);

  const primaryBoardId = activeWorkspace?.boards?.[0]?.id ?? null;

  // Ensure active workspace's board is fetched via GET /api/boards/:boardId
  useEffect(() => {
    if (!primaryBoardId) return;
    if (activeBoard?.id === primaryBoardId || isLoadingBoard) return;

    void fetchBoard(primaryBoardId).catch((err) => {
      toast.error(err instanceof Error ? err.message : "Failed to load board");
    });
  }, [primaryBoardId, activeBoard?.id, isLoadingBoard, fetchBoard]);

  const canManageColumns =
    activeWorkspace?.role === "ADMIN" || activeWorkspace?.role === "MANAGER";

  // Map columnId -> title so blocked status reflects live drags into "Done" immediately
  const columnTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const col of activeBoard?.columns ?? []) {
      map.set(col.id, col.title);
    }
    return map;
  }, [activeBoard]);

  // Map taskId -> current columnId for live dependency resolution
  const taskColumnIdMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const col of activeBoard?.columns ?? []) {
      for (const task of col.tasks) {
        map.set(task.id, col.id);
      }
    }
    return map;
  }, [activeBoard]);

  const isTaskActivelyBlocked = useCallback(
    (task: Task): boolean => {
      if (!task.blockedByTask) return false;
      const liveBlockerColumnId =
        taskColumnIdMap.get(task.blockedByTask.id) ??
        task.blockedByTask.columnId;
      const liveBlockerTitle =
        columnTitleById.get(liveBlockerColumnId) ??
        task.blockedByTask.column?.title;
      return !isDoneTitle(liveBlockerTitle);
    },
    [taskColumnIdMap, columnTitleById]
  );

  const matchesFilter = useCallback(
    (task: Task): boolean => {
      switch (filter) {
        case "mine":
          return Boolean(currentUser && task.assigneeId === currentUser.id);
        case "high_urgent":
          return task.priority === "HIGH" || task.priority === "URGENT";
        case "blocked":
          return isTaskActivelyBlocked(task);
        case "all":
        default:
          return true;
      }
    },
    [filter, currentUser, isTaskActivelyBlocked]
  );

  const filterCounts = useMemo(() => {
    let all = 0;
    let mine = 0;
    let highUrgent = 0;
    let blocked = 0;

    for (const col of activeBoard?.columns ?? []) {
      for (const task of col.tasks) {
        all += 1;
        if (currentUser && task.assigneeId === currentUser.id) mine += 1;
        if (task.priority === "HIGH" || task.priority === "URGENT") {
          highUrgent += 1;
        }
        if (isTaskActivelyBlocked(task)) blocked += 1;
      }
    }

    return { all, mine, high_urgent: highUrgent, blocked };
  }, [activeBoard, currentUser, isTaskActivelyBlocked]);

  const visibleTasksByColumn = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const col of activeBoard?.columns ?? []) {
      map.set(col.id, col.tasks.filter(matchesFilter));
    }
    return map;
  }, [activeBoard, matchesFilter]);

  const handleOpenCreateTask = (columnId: string) => {
    setSelectedTask(null);
    setDefaultColumnId(columnId);
    setModalOpen(true);
  };

  const handleOpenEditTask = (task: Task) => {
    setSelectedTask(task);
    setDefaultColumnId(task.columnId);
    setModalOpen(true);
  };

  const handleCreateColumn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeBoard) return;
    const trimmed = newColumnTitle.trim();
    if (!trimmed) {
      toast.error("Column title cannot be empty.");
      return;
    }

    setIsCreatingColumn(true);
    try {
      await createColumn(activeBoard.id, trimmed);
      toast.success(`Column "${trimmed}" added`);
      setNewColumnTitle("");
      setIsAddingColumn(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create column"
      );
    } finally {
      setIsCreatingColumn(false);
    }
  };

  const computeRealDestinationIndex = (
    destCol: Column,
    taskId: string,
    visibleDestIndex: number
  ): number => {
    if (filter === "all") {
      return visibleDestIndex;
    }

    const fullWithoutMoved = destCol.tasks.filter((t) => t.id !== taskId);
    const visibleWithoutMoved = (visibleTasksByColumn.get(destCol.id) ?? []).filter(
      (t) => t.id !== taskId
    );

    if (visibleDestIndex <= 0 || visibleWithoutMoved.length === 0) {
      return 0;
    }

    const previousVisible =
      visibleWithoutMoved[
        Math.min(visibleDestIndex - 1, visibleWithoutMoved.length - 1)
      ];
    const realIndexOfPrev = fullWithoutMoved.findIndex(
      (t) => t.id === previousVisible.id
    );
    return realIndexOfPrev === -1 ? fullWithoutMoved.length : realIndexOfPrev + 1;
  };

  const handleDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination || !activeBoard) return;

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const sourceColumn = activeBoard.columns.find(
      (col) => col.id === source.droppableId
    );
    const destColumn = activeBoard.columns.find(
      (col) => col.id === destination.droppableId
    );
    if (!destColumn) return;

    const movedIntoDone =
      isDoneTitle(destColumn.title) && !isDoneTitle(sourceColumn?.title);

    const realDestinationIndex = computeRealDestinationIndex(
      destColumn,
      draggableId,
      destination.index
    );

    try {
      await moveTaskOptimistic({
        taskId: draggableId,
        sourceColumnId: source.droppableId,
        destinationColumnId: destination.droppableId,
        destinationIndex: realDestinationIndex,
      });
      if (movedIntoDone) {
        fireTaskDoneConfetti();
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to save task position. Changes reverted."
      );
    }
  };

  const handleRefreshBoard = async () => {
    if (!activeBoard) return;
    try {
      await fetchBoard(activeBoard.id);
      toast.success("Board synced");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to refresh board");
    }
  };

  const FILTER_PILLS: Array<{
    id: BoardFilter;
    label: string;
    count: number;
    icon?: typeof UserCheck;
  }> = [
    { id: "all", label: "All Tasks", count: filterCounts.all },
    { id: "mine", label: "My Tasks", count: filterCounts.mine, icon: UserCheck },
    {
      id: "high_urgent",
      label: "High / Urgent",
      count: filterCounts.high_urgent,
      icon: Flame,
    },
    { id: "blocked", label: "Blocked", count: filterCounts.blocked, icon: Lock },
  ];

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Board Header & Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Kanban className="h-4 w-4 text-[#6366F1]" />
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              {activeBoard?.title ?? "Main Board"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_PILLS.map((pill) => {
              const Icon = pill.icon;
              const isActive = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilter(pill.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
                    isActive
                      ? "border-[#6366F1]/50 bg-[#6366F1]/15 text-[#6366F1] shadow-[0_0_12px_rgba(99,102,241,0.18)] dark:text-indigo-300"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
                  )}
                >
                  {Icon && <Icon className="h-3 w-3" />}
                  <span>{pill.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 font-mono text-[10px]",
                      isActive
                        ? "bg-[#6366F1]/20 text-[#6366F1] dark:text-indigo-200"
                        : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                    )}
                  >
                    {pill.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRefreshBoard()}
            disabled={isLoadingBoard || !activeBoard}
            title="Refresh board"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isLoadingBoard && "animate-spin")}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {activeBoard && activeBoard.columns.length > 0 && (
            <button
              type="button"
              onClick={() => handleOpenCreateTask(activeBoard.columns[0].id)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#6366F1] px-3 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Board Columns Canvas */}
      {isLoadingBoard && !activeBoard ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#6366F1]" />
            <span>Loading board columns...</span>
          </div>
        </div>
      ) : !activeBoard ? (
        <div className="linear-card flex flex-1 items-center justify-center p-10 text-sm text-zinc-500 dark:text-zinc-400">
          No board found for this workspace.
        </div>
      ) : (
        <DragDropContext onDragEnd={(result) => void handleDragEnd(result)}>
          <div className="flex min-h-0 flex-1 items-start gap-4 overflow-x-auto pb-4">
            {activeBoard.columns.map((column) => {
              const visibleTasks = visibleTasksByColumn.get(column.id) ?? [];
              const columnIsDone = isDoneTitle(column.title);

              return (
                <div
                  key={column.id}
                  className="flex max-h-full w-80 shrink-0 flex-col rounded-xl border border-zinc-200 bg-zinc-50/75 dark:border-[#27272A] dark:bg-[#111114]"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between border-b border-zinc-200/80 px-3.5 py-3 dark:border-[#27272A]">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          getColumnAccentDot(column.title)
                        )}
                      />
                      <h3 className="truncate text-xs font-semibold tracking-tight text-zinc-800 dark:text-zinc-100">
                        {column.title}
                      </h3>
                      <span className="rounded-md bg-zinc-200/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                        {filter === "all"
                          ? column.tasks.length
                          : `${visibleTasks.length}/${column.tasks.length}`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenCreateTask(column.id)}
                      title={`Add task to ${column.title}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Droppable Task List */}
                  <Droppable droppableId={column.id}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={cn(
                          "min-h-[120px] flex-1 space-y-2.5 overflow-y-auto p-3 transition-colors",
                          snapshot.isDraggingOver &&
                            "bg-[#6366F1]/[0.07] ring-1 ring-inset ring-[#6366F1]/30"
                        )}
                      >
                        {visibleTasks.length === 0 && !snapshot.isDraggingOver && (
                          <EmptyStateGraphic
                            compact
                            title={
                              filter === "all"
                                ? `No tasks in ${column.title}`
                                : "No matching tasks"
                            }
                            subtitle={
                              filter === "all"
                                ? "Drag a card here or add a new task"
                                : "Try clearing your active filter"
                            }
                          />
                        )}

                        {visibleTasks.map((task, index) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            index={index}
                            isDoneColumn={columnIsDone}
                            isBlocked={isTaskActivelyBlocked(task)}
                            onClick={handleOpenEditTask}
                          />
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>

                  {/* Column Footer: + Add Task */}
                  <div className="border-t border-zinc-200/70 p-2 dark:border-[#27272A]/80">
                    <button
                      type="button"
                      onClick={() => handleOpenCreateTask(column.id)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Task</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {/* + Add Column (ADMIN & MANAGER only) */}
            {canManageColumns && (
              <div className="w-72 shrink-0">
                {isAddingColumn ? (
                  <form
                    onSubmit={handleCreateColumn}
                    className="linear-card space-y-3 p-3.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      maxLength={80}
                      value={newColumnTitle}
                      onChange={(e) => setNewColumnTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setIsAddingColumn(false);
                          setNewColumnTitle("");
                        }
                      }}
                      placeholder="Column title (e.g., QA Testing)"
                      className="linear-input py-2 text-xs"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingColumn(false);
                          setNewColumnTitle("");
                        }}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                        aria-label="Cancel"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="submit"
                        disabled={isCreatingColumn}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3 py-1.5 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6] disabled:opacity-60"
                      >
                        {isCreatingColumn && (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        )}
                        <span>Add Column</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAddingColumn(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-transparent px-4 py-3.5 text-xs font-medium text-zinc-500 transition-colors hover:border-[#6366F1]/60 hover:bg-[#6366F1]/5 hover:text-[#6366F1] dark:border-[#27272A] dark:text-zinc-400 dark:hover:border-[#6366F1]/60 dark:hover:text-indigo-300"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Column</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </DragDropContext>
      )}

      {/* Create / Edit Task Modal */}
      <TaskModal
        open={modalOpen}
        task={selectedTask}
        defaultColumnId={defaultColumnId}
        onClose={() => {
          setModalOpen(false);
          setSelectedTask(null);
        }}
      />
    </div>
  );
}

