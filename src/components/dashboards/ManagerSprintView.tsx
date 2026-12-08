"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Flame,
  Loader2,
  Lock,
  Radar,
  Target,
  Users,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { PriorityBadge, RoleBadge } from "@/components/ui/Badge";
import { EmptyStateGraphic } from "@/components/ui/EmptyStateGraphic";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import { cn, formatShortId } from "@/lib/utils";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { Task, TaskPriority } from "@/types";

const OVERLOAD_THRESHOLD_HOURS = 20;
const PRIORITY_OPTIONS: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const isDoneTitle = (title?: string | null): boolean =>
  (title ?? "").trim().toLowerCase() === "done";

export function ManagerSprintView() {
  const {
    activeWorkspace,
    activeBoard,
    members,
    onlineUserIds,
    updateTask,
    openAiCoPilot,
  } = useWorkspaceStore();

  const [updatingTaskIds, setUpdatingTaskIds] = useState<string[]>([]);

  const onlineUserSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds]);

  const { memberCapacity, blockedTasks } = useMemo(() => {
    const columnTitleById = new Map<string, string>();
    const taskColumnIdMap = new Map<string, string>();
    const allTasks: Array<Task & { columnTitle: string; isDone: boolean }> = [];

    for (const col of activeBoard?.columns ?? []) {
      columnTitleById.set(col.id, col.title);
      const colIsDone = isDoneTitle(col.title);
      for (const task of col.tasks) {
        taskColumnIdMap.set(task.id, col.id);
        allTasks.push({
          ...task,
          columnTitle: col.title,
          isDone: colIsDone,
        });
      }
    }

    const capacityMap = new Map<
      string,
      {
        userId: string;
        name: string;
        avatarUrl: string | null;
        role: (typeof members)[number]["role"];
        assignedHours: number;
        loggedHours: number;
        activeTasks: number;
        completedTasks: number;
        highUrgentCount: number;
      }
    >();

    for (const member of members) {
      capacityMap.set(member.user.id, {
        userId: member.user.id,
        name: member.user.name,
        avatarUrl: member.user.avatarUrl,
        role: member.role,
        assignedHours: 0,
        loggedHours: 0,
        activeTasks: 0,
        completedTasks: 0,
        highUrgentCount: 0,
      });
    }

    const blocked: Array<
      Task & { columnTitle: string; blockerColumnTitle: string }
    > = [];

    for (const task of allTasks) {
      if (task.assigneeId && capacityMap.has(task.assigneeId)) {
        const entry = capacityMap.get(task.assigneeId)!;
        if (task.isDone) {
          entry.completedTasks += 1;
        } else {
          entry.activeTasks += 1;
          entry.assignedHours =
            Math.round((entry.assignedHours + (task.estimatedHours ?? 0)) * 10) /
            10;
          if (task.priority === "HIGH" || task.priority === "URGENT") {
            entry.highUrgentCount += 1;
          }
        }
        entry.loggedHours =
          Math.round((entry.loggedHours + (task.loggedHours ?? 0)) * 10) / 10;
      }

      if (!task.isDone && task.blockedByTask) {
        const liveBlockerColId =
          taskColumnIdMap.get(task.blockedByTask.id) ??
          task.blockedByTask.columnId;
        const liveBlockerTitle =
          columnTitleById.get(liveBlockerColId) ??
          task.blockedByTask.column?.title ??
          "Active";
        if (!isDoneTitle(liveBlockerTitle)) {
          blocked.push({
            ...task,
            blockerColumnTitle: liveBlockerTitle,
          });
        }
      }
    }

    const sortedCapacity = Array.from(capacityMap.values()).sort(
      (a, b) => b.assignedHours - a.assignedHours
    );

    return { memberCapacity: sortedCapacity, blockedTasks: blocked };
  }, [activeBoard, members]);

  const handleQuickUpdate = async (
    taskId: string,
    payload: { assigneeId?: string | null; priority?: TaskPriority },
    successMessage: string
  ) => {
    setUpdatingTaskIds((prev) => [...prev, taskId]);
    try {
      await updateTask(taskId, payload);
      toast.success(successMessage);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update task");
    } finally {
      setUpdatingTaskIds((prev) => prev.filter((id) => id !== taskId));
    }
  };

  if (!activeWorkspace) return null;

  const overloadedCount = memberCapacity.filter(
    (m) => m.assignedHours > OVERLOAD_THRESHOLD_HOURS
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header + AI Co-Pilot Quick Launch */}
      <div className="linear-card relative overflow-hidden p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-radial-indigo opacity-70"
        />
        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 ring-1 ring-amber-500/40">
              <Target className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  Sprint &amp; Workload Hub
                </h2>
                <RoleBadge role="MANAGER" />
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Real-time team capacity, overload detection (&gt;20h), and
                blocked dependency triage for{" "}
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {activeWorkspace.name}
                </span>
                .
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openAiCoPilot("notes")}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-[#6366F1]/50 hover:text-[#6366F1] dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-200 dark:hover:text-indigo-300"
            >
              <Wand2 className="h-3.5 w-3.5 text-[#6366F1]" />
              <span>Meeting-to-Board AI</span>
            </button>
            <button
              type="button"
              onClick={() => openAiCoPilot("radar")}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-3.5 py-2 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6]"
            >
              <Radar className="h-3.5 w-3.5" />
              <span>Open AI Burnout Radar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Team Capacity & Burnout Matrix */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#6366F1]" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Team Capacity &amp; Burnout Matrix
            </h3>
          </div>
          {overloadedCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/12 px-2.5 py-0.5 font-mono text-[10px] font-medium text-rose-600 dark:text-rose-300">
              <Flame className="h-3 w-3" />
              {overloadedCount} overloaded (&gt;{OVERLOAD_THRESHOLD_HOURS}h)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
              Team capacity balanced
            </span>
          )}
        </div>

        <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {memberCapacity.map((member) => {
            const isOverloaded =
              member.assignedHours > OVERLOAD_THRESHOLD_HOURS;
            const isOnline = onlineUserSet.has(member.userId);
            const progressPct =
              member.assignedHours > 0
                ? Math.min(
                    100,
                    Math.round((member.loggedHours / member.assignedHours) * 100)
                  )
                : 0;

            return (
              <StaggerItem key={member.userId}>
                <div
                  className={cn(
                    "linear-card h-full p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#6366F1]/40",
                    isOverloaded &&
                      "border-rose-500/45 bg-rose-500/[0.03] hover:border-rose-500/65 dark:border-rose-500/40"
                  )}
                >
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar
                      name={member.name}
                      avatarUrl={member.avatarUrl}
                      size="sm"
                      isOnline={isOnline}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {member.name}
                      </p>
                      <RoleBadge role={member.role} className="mt-0.5" />
                    </div>
                  </div>

                  {isOverloaded && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-500/45 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-600 shadow-[0_0_12px_rgba(244,63,94,0.25)] dark:text-rose-300">
                      <AlertTriangle className="h-3 w-3" />
                      Overloaded
                    </span>
                  )}
                </div>

                {/* Assigned vs Logged Hours */}
                <div className="mb-2 flex items-center justify-between font-mono text-xs">
                  <span className="text-zinc-500 dark:text-zinc-400">
                    Assigned vs Logged
                  </span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    <span
                      className={cn(
                        isOverloaded && "text-rose-600 dark:text-rose-400"
                      )}
                    >
                      {member.assignedHours}h
                    </span>{" "}
                    <span className="text-zinc-400">/</span>{" "}
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {member.loggedHours}h logged
                    </span>
                  </span>
                </div>

                <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      isOverloaded
                        ? "bg-gradient-to-r from-amber-500 to-rose-500"
                        : "bg-gradient-to-r from-[#6366F1] to-emerald-500"
                    )}
                    style={{ width: `${Math.max(progressPct, member.assignedHours > 0 ? 6 : 0)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between border-t border-zinc-100 pt-2.5 font-mono text-[10px] text-zinc-500 dark:border-[#27272A]/80 dark:text-zinc-400">
                  <span>{member.activeTasks} active tasks</span>
                  <span>{member.completedTasks} done</span>
                  {member.highUrgentCount > 0 && (
                    <span className="text-orange-600 dark:text-orange-400">
                      {member.highUrgentCount} high/urgent
                    </span>
                  )}
                </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* Dependency Bottleneck Monitor */}
      <section className="linear-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-[#27272A]">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Dependency Bottleneck Monitor
            </h3>
            <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-600 dark:text-amber-300">
              {blockedTasks.length} blocked
            </span>
          </div>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Quickly reassign owners or adjust priorities to unblock delivery
          </span>
        </div>

        {blockedTasks.length === 0 ? (
          <div className="p-6">
            <EmptyStateGraphic
              title="Zero dependency bottlenecks"
              subtitle="Every active task across the sprint is currently unblocked."
            />
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-[#27272A]/80">
            {blockedTasks.map((task) => {
              const isUpdating = updatingTaskIds.includes(task.id);

              return (
                <div
                  key={task.id}
                  className="flex flex-col justify-between gap-4 px-5 py-4 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] text-zinc-400">
                        {formatShortId(task.id)}
                      </span>
                      <PriorityBadge priority={task.priority} />
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                        {task.columnTitle}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                        <Clock className="h-2.5 w-2.5" />
                        {task.estimatedHours}h
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {task.title}
                    </p>

                    {task.blockedByTask && (
                      <div className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-700 dark:text-amber-300">
                        <Lock className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          Blocked by:{" "}
                          <strong>{task.blockedByTask.title}</strong> (
                          {task.blockerColumnTitle})
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quick-Assign & Priority Controls */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    {isUpdating && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6366F1]" />
                    )}

                    <select
                      aria-label={`Assign ${task.title}`}
                      value={task.assigneeId ?? ""}
                      disabled={isUpdating}
                      onChange={(e) =>
                        void handleQuickUpdate(
                          task.id,
                          { assigneeId: e.target.value || null },
                          `Updated assignee for "${task.title}"`
                        )
                      }
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-800 focus:border-[#6366F1] focus:outline-none disabled:opacity-60 dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-200"
                    >
                      <option value="">Unassigned</option>
                      {members.map((m) => (
                        <option key={m.user.id} value={m.user.id}>
                          {m.user.name}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={`Priority for ${task.title}`}
                      value={task.priority}
                      disabled={isUpdating}
                      onChange={(e) =>
                        void handleQuickUpdate(
                          task.id,
                          { priority: e.target.value as TaskPriority },
                          `Set "${task.title}" priority to ${e.target.value}`
                        )
                      }
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs text-zinc-800 focus:border-[#6366F1] focus:outline-none disabled:opacity-60 dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-200"
                    >
                      {PRIORITY_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

