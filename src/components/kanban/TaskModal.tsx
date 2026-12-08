"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  Clock,
  Link2,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
  User as UserIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { api, getApiErrorMessage } from "@/lib/api";
import { fireTaskDoneConfetti } from "@/lib/confetti";
import { cn, formatRelativeTime, formatShortId } from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type {
  ApiSuccessResponse,
  Task,
  TaskComment,
  TaskPriority,
} from "@/types";

interface TaskModalProps {
  open: boolean;
  task: Task | null;
  defaultColumnId: string | null;
  onClose: () => void;
}

const PRIORITIES: Array<{
  value: TaskPriority;
  label: string;
  activeClass: string;
}> = [
  {
    value: "LOW",
    label: "Low",
    activeClass:
      "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  {
    value: "MEDIUM",
    label: "Medium",
    activeClass:
      "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  {
    value: "HIGH",
    label: "High",
    activeClass:
      "border-orange-500/50 bg-orange-500/15 text-orange-700 dark:text-orange-300",
  },
  {
    value: "URGENT",
    label: "Urgent",
    activeClass:
      "border-rose-500/50 bg-rose-500/15 text-rose-600 dark:text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.22)]",
  },
];

const toDateInputValue = (isoDate: string | null | undefined): string => {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

export function TaskModal({
  open,
  task,
  defaultColumnId,
  onClose,
}: TaskModalProps) {
  const currentUser = useAuthStore((state) => state.user);
  const {
    activeWorkspace,
    activeBoard,
    members,
    taskCommentsByTaskId,
    createTask,
    updateTask,
    deleteTask,
    logTaskTime,
    setTaskComments,
    handleTaskCommented,
  } = useWorkspaceStore();

  const isEditMode = Boolean(task);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [estimatedHours, setEstimatedHours] = useState("2");
  const [dueDate, setDueDate] = useState("");
  const [columnId, setColumnId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [blockedByTaskId, setBlockedByTaskId] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [isQuickLogging, setIsQuickLogging] = useState(false);

  // Live hydrated task from board (keeps loggedHours in sync without closing modal)
  const liveTask = useMemo(() => {
    if (!task) return null;
    for (const col of activeBoard?.columns ?? []) {
      const found = col.tasks.find((t) => t.id === task.id);
      if (found) return found;
    }
    return task;
  }, [task, activeBoard]);

  const comments = task ? (taskCommentsByTaskId[task.id] ?? []) : [];

  // Load progress comments whenever modal opens in edit mode
  useEffect(() => {
    if (!open || !task) return;

    let cancelled = false;
    setIsLoadingComments(true);
    setCommentInput("");

    api
      .get<ApiSuccessResponse<{ comments: TaskComment[] }>>(
        `/tasks/${task.id}/comments`
      )
      .then((res) => {
        if (!cancelled) {
          setTaskComments(task.id, res.data.data.comments);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            getApiErrorMessage(err, "Failed to load task comments")
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingComments(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, task, setTaskComments]);

  const handleQuickLogTime = async (hours: number) => {
    if (!task) return;
    setIsQuickLogging(true);
    try {
      await logTaskTime(task.id, hours);
      toast.success(`Logged +${hours}h`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to log time");
    } finally {
      setIsQuickLogging(false);
    }
  };

  const handlePostComment = async () => {
    if (!task) return;
    const trimmed = commentInput.trim();
    if (!trimmed) return;

    setIsPostingComment(true);
    try {
      const response = await api.post<
        ApiSuccessResponse<{ comment: TaskComment }>
      >(`/tasks/${task.id}/comments`, { content: trimmed });
      handleTaskCommented({
        taskId: task.id,
        comment: response.data.data.comment,
      });
      setCommentInput("");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to post comment"));
    } finally {
      setIsPostingComment(false);
    }
  };

  // Sync form state whenever modal opens or target task changes
  useEffect(() => {
    if (!open) return;

    setConfirmDelete(false);
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? "");
      setPriority(task.priority);
      setEstimatedHours(String(task.estimatedHours ?? 0));
      setDueDate(toDateInputValue(task.dueDate));
      setColumnId(task.columnId);
      setAssigneeId(task.assigneeId ?? "");
      setBlockedByTaskId(task.blockedByTaskId ?? "");
    } else {
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      setEstimatedHours("2");
      setDueDate("");
      setColumnId(defaultColumnId ?? activeBoard?.columns[0]?.id ?? "");
      setAssigneeId("");
      setBlockedByTaskId("");
    }
  }, [open, task, defaultColumnId, activeBoard]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const otherBoardTasks = useMemo(() => {
    if (!activeBoard) return [];
    const list: Array<{ id: string; title: string; columnTitle: string }> = [];
    for (const col of activeBoard.columns) {
      for (const item of col.tasks) {
        if (task && item.id === task.id) continue;
        list.push({
          id: item.id,
          title: item.title,
          columnTitle: col.title,
        });
      }
    }
    return list;
  }, [activeBoard, task]);

  const canDelete = useMemo(() => {
    if (!task || !activeWorkspace || !currentUser) return false;
    return (
      activeWorkspace.role === "ADMIN" ||
      activeWorkspace.role === "MANAGER" ||
      task.assigneeId === currentUser.id
    );
  }, [task, activeWorkspace, currentUser]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error("Task title is required.");
      return;
    }

    const parsedHours = Number(estimatedHours);
    if (Number.isNaN(parsedHours) || parsedHours < 0) {
      toast.error("Estimated hours must be a non-negative number.");
      return;
    }

    if (!columnId) {
      toast.error("Please select a column.");
      return;
    }

    const normalizedDueDate = dueDate
      ? new Date(`${dueDate}T23:59:59.000Z`).toISOString()
      : null;

    setIsSaving(true);
    try {
      if (task) {
        const previousCol = activeBoard?.columns.find(
          (col) => col.id === task.columnId
        );
        const nextCol = activeBoard?.columns.find((col) => col.id === columnId);
        const movedIntoDone =
          nextCol?.title.trim().toLowerCase() === "done" &&
          previousCol?.title.trim().toLowerCase() !== "done";

        await updateTask(task.id, {
          title: trimmedTitle,
          description: description.trim() || null,
          priority,
          estimatedHours: parsedHours,
          dueDate: normalizedDueDate,
          columnId,
          assigneeId: assigneeId || null,
          blockedByTaskId: blockedByTaskId || null,
        });
        if (movedIntoDone) {
          fireTaskDoneConfetti();
        }
        toast.success("Task updated");
      } else {
        await createTask({
          title: trimmedTitle,
          description: description.trim() || null,
          priority,
          estimatedHours: parsedHours,
          dueDate: normalizedDueDate,
          columnId,
          assigneeId: assigneeId || null,
          blockedByTaskId: blockedByTaskId || null,
        });
        toast.success("Task created");
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save task");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!task) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    setIsDeleting(true);
    try {
      await deleteTask(task.id, task.columnId);
      toast.success("Task deleted");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete task");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.18 }}
            className="glass-panel relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 shadow-card"
          >
            {/* Header */}
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2
                    id="task-modal-title"
                    className="text-base font-semibold text-zinc-900 dark:text-zinc-50"
                  >
                    {isEditMode ? "Edit Task" : "Create Task"}
                  </h2>
                  {task && (
                    <span className="rounded-md border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-[#27272A] dark:bg-zinc-900 dark:text-zinc-400">
                      {formatShortId(task.id)}
                    </span>
                  )}
                  {task?.isAiGenerated && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#6366F1]/35 bg-[#6366F1]/12 px-1.5 py-0.5 font-mono text-[10px] text-[#6366F1] dark:text-indigo-300">
                      <Sparkles className="h-2.5 w-2.5" />
                      AI
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {isEditMode
                    ? "Update task properties, assignment, or dependencies."
                    : "Add a new task directly to your board."}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Title */}
              <div>
                <label
                  htmlFor="task-title"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Title
                </label>
                <input
                  id="task-title"
                  type="text"
                  autoFocus={!isEditMode}
                  required
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Implement OAuth token rotation"
                  className="linear-input"
                />
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="task-description"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Description
                </label>
                <textarea
                  id="task-description"
                  rows={3}
                  maxLength={5000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Acceptance criteria, technical notes, or links..."
                  className="linear-input resize-none"
                />
              </div>

              {/* Priority Pills */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Priority
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {PRIORITIES.map((item) => {
                    const active = priority === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setPriority(item.value)}
                        className={cn(
                          "rounded-lg border px-2.5 py-2 font-mono text-[11px] font-medium uppercase tracking-wider transition-all",
                          active
                            ? item.activeClass
                            : "border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#09090B]/60 dark:text-zinc-400 dark:hover:border-zinc-700"
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Column, Estimated Hours, Due Date */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="task-column"
                    className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Status Column
                  </label>
                  <select
                    id="task-column"
                    value={columnId}
                    onChange={(e) => setColumnId(e.target.value)}
                    className="linear-input"
                  >
                    {activeBoard?.columns.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-hours"
                    className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    <Clock className="h-3 w-3 text-zinc-400" />
                    <span>Est. Hours</span>
                  </label>
                  <input
                    id="task-hours"
                    type="number"
                    min={0}
                    max={10000}
                    step={0.5}
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    className="linear-input font-mono"
                  />
                </div>

                <div>
                  <label
                    htmlFor="task-due"
                    className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    <Calendar className="h-3 w-3 text-zinc-400" />
                    <span>Due Date</span>
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="linear-input font-mono text-xs"
                  />
                </div>
              </div>

              {/* Assignee & Dependency */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="task-assignee"
                    className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    <UserIcon className="h-3 w-3 text-zinc-400" />
                    <span>Assignee</span>
                  </label>
                  <select
                    id="task-assignee"
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="linear-input"
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => (
                      <option key={member.user.id} value={member.user.id}>
                        {member.user.name} ({member.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-dependency"
                    className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    <Link2 className="h-3 w-3 text-zinc-400" />
                    <span>Blocked By</span>
                  </label>
                  <select
                    id="task-dependency"
                    value={blockedByTaskId}
                    onChange={(e) => setBlockedByTaskId(e.target.value)}
                    className="linear-input"
                  >
                    <option value="">None (Unblocked)</option>
                    {otherBoardTasks.map((other) => (
                      <option key={other.id} value={other.id}>
                        [{other.columnTitle}] {other.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Time Logged Progress Bar (Edit Mode) */}
              {isEditMode && liveTask && (
                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-[#27272A] dark:bg-[#09090B]/60">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <Clock className="h-3.5 w-3.5 text-cyan-400" />
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        Time Tracking
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-zinc-900 dark:text-zinc-100">
                        {Math.round((liveTask.loggedHours ?? 0) * 10) / 10}h /{" "}
                        {Number(estimatedHours) || liveTask.estimatedHours}h
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {[0.5, 1].map((hrs) => (
                        <button
                          key={hrs}
                          type="button"
                          disabled={isQuickLogging}
                          onClick={() => void handleQuickLogTime(hrs)}
                          className="rounded-md border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-cyan-700 transition-colors hover:bg-cyan-500/20 disabled:opacity-50 dark:text-cyan-300"
                        >
                          +{hrs}h
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        (liveTask.loggedHours ?? 0) >
                          (Number(estimatedHours) || liveTask.estimatedHours) &&
                          (Number(estimatedHours) || liveTask.estimatedHours) > 0
                          ? "bg-gradient-to-r from-amber-500 to-rose-500"
                          : "bg-gradient-to-r from-cyan-400 to-[#6366F1]"
                      )}
                      style={{
                        width: `${
                          (Number(estimatedHours) || liveTask.estimatedHours) > 0
                            ? Math.min(
                                100,
                                Math.round(
                                  ((liveTask.loggedHours ?? 0) /
                                    (Number(estimatedHours) ||
                                      liveTask.estimatedHours)) *
                                    100
                                )
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center justify-between border-t border-zinc-200/80 pt-4 dark:border-[#27272A]">
                <div>
                  {canDelete && (
                    <button
                      type="button"
                      disabled={isDeleting || isSaving}
                      onClick={() => void handleDelete()}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors disabled:opacity-60",
                        confirmDelete
                          ? "border-rose-500 bg-rose-500 text-white hover:bg-rose-600"
                          : "border-rose-500/35 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                      )}
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {confirmDelete ? "Confirm Delete?" : "Delete Task"}
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-[#27272A] dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving || isDeleting}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6] disabled:opacity-60"
                  >
                    {isSaving && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>{isEditMode ? "Save Changes" : "Create Task"}</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Real-Time Progress Comments Thread (Edit Mode) */}
            {isEditMode && task && (
              <div className="mt-5 border-t border-zinc-200/80 pt-5 dark:border-[#27272A]">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    <MessageSquare className="h-3.5 w-3.5 text-[#6366F1]" />
                    <span>Progress Comments ({comments.length})</span>
                  </div>
                  <span className="font-mono text-[10px] text-zinc-400">
                    Real-time
                  </span>
                </div>

                <div className="mb-3 max-h-48 space-y-2.5 overflow-y-auto pr-1">
                  {isLoadingComments && comments.length === 0 ? (
                    <div className="flex items-center justify-center py-4 text-xs text-zinc-400">
                      <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-[#6366F1]" />
                      Loading comments...
                    </div>
                  ) : comments.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-zinc-200 py-4 text-center text-xs text-zinc-400 dark:border-[#27272A] dark:text-zinc-500">
                      No progress updates yet. Post the first update below.
                    </p>
                  ) : (
                    comments.map((comment) => (
                      <div
                        key={comment.id}
                        className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-[#27272A] dark:bg-[#09090B]/60"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Avatar
                              name={comment.user.name}
                              avatarUrl={comment.user.avatarUrl}
                              size="xs"
                            />
                            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {comment.user.name}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-zinc-400">
                            {formatRelativeTime(comment.createdAt)}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                          {comment.content}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={commentInput}
                    maxLength={2000}
                    onChange={(e) => setCommentInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void handlePostComment();
                      }
                    }}
                    placeholder="Post a progress update or blocker note..."
                    className="linear-input py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={isPostingComment || commentInput.trim().length === 0}
                    onClick={() => void handlePostComment()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#6366F1] px-3.5 py-2 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6] disabled:opacity-50"
                  >
                    {isPostingComment ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Post</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

