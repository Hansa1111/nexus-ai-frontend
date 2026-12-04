"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  Clock,
  Link2,
  Loader2,
  Sparkles,
  Trash2,
  User as UserIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatShortId } from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { Task, TaskPriority } from "@/types";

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
    createTask,
    updateTask,
    deleteTask,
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
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

