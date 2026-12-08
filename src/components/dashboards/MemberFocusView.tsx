"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Crosshair,
  ListTodo,
  Loader2,
  Lock,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { TaskModal } from "@/components/kanban/TaskModal";
import { PriorityBadge, RoleBadge } from "@/components/ui/Badge";
import { EmptyStateGraphic } from "@/components/ui/EmptyStateGraphic";
import {
  AnimatedCounter,
  HoverGlowCard,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import { fireTaskDoneConfetti } from "@/lib/confetti";
import { cn, formatShortId } from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { Task, TaskPriority } from "@/types";

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  URGENT: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

const isDoneTitle = (title?: string | null): boolean =>
  (title ?? "").trim().toLowerCase() === "done";

const formatClock = (totalSeconds: number): string => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export function MemberFocusView() {
  const currentUser = useAuthStore((state) => state.user);
  const { activeWorkspace, activeBoard, moveTaskOptimistic, logTaskTime } =
    useWorkspaceStore();

  const [movingTaskId, setMovingTaskId] = useState<string | null>(null);
  const [selectedTaskForModal, setSelectedTaskForModal] = useState<Task | null>(
    null
  );

  // Focus Timer & Manual Time Logger state
  const [timerMode, setTimerMode] = useState<"pomodoro" | "stopwatch">(
    "pomodoro"
  );
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [manualHours, setManualHours] = useState("1");
  const [isLoggingTime, setIsLoggingTime] = useState(false);

  const POMODORO_SECONDS = 25 * 60;

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (timerMode === "pomodoro" && next >= POMODORO_SECONDS) {
          setTimerRunning(false);
          toast.success("25-minute Focus Pomodoro complete! Ready to log time.");
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, timerMode, POMODORO_SECONDS]);

  // Compute user's tasks, KPIs, and target status columns
  const {
    myPendingTasks,
    myCompletedCount,
    totalLoggedHours,
    totalEstimatedHours,
    statusColumns,
  } = useMemo(() => {
    const columns = activeBoard?.columns ?? [];
    const columnTitleById = new Map<string, string>();
    const taskColumnIdMap = new Map<string, string>();

    for (const col of columns) {
      columnTitleById.set(col.id, col.title);
      for (const task of col.tasks) {
        taskColumnIdMap.set(task.id, col.id);
      }
    }

    const inProgressCol = columns.find((c) =>
      c.title.toLowerCase().includes("progress")
    );
    const inReviewCol = columns.find((c) =>
      c.title.toLowerCase().includes("review")
    );
    const doneCol = columns.find((c) => isDoneTitle(c.title));

    const pending: Array<
      Task & { columnTitle: string; isBlocked: boolean }
    > = [];
    let completed = 0;
    let logged = 0;
    let estimated = 0;

    if (currentUser) {
      for (const col of columns) {
        const colIsDone = isDoneTitle(col.title);
        for (const task of col.tasks) {
          if (task.assigneeId !== currentUser.id) continue;

          logged += task.loggedHours ?? 0;
          estimated += task.estimatedHours ?? 0;

          if (colIsDone) {
            completed += 1;
          } else {
            let isBlocked = false;
            if (task.blockedByTask) {
              const blockerColId =
                taskColumnIdMap.get(task.blockedByTask.id) ??
                task.blockedByTask.columnId;
              const blockerTitle =
                columnTitleById.get(blockerColId) ??
                task.blockedByTask.column?.title;
              isBlocked = !isDoneTitle(blockerTitle);
            }
            pending.push({
              ...task,
              columnTitle: col.title,
              isBlocked,
            });
          }
        }
      }
    }

    pending.sort((a, b) => {
      const pDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (pDiff !== 0) return pDiff;
      return a.order - b.order;
    });

    return {
      myPendingTasks: pending,
      myCompletedCount: completed,
      totalLoggedHours: Math.round(logged * 10) / 10,
      totalEstimatedHours: Math.round(estimated * 10) / 10,
      statusColumns: { inProgressCol, inReviewCol, doneCol },
    };
  }, [activeBoard, currentUser]);

  // Auto-select top priority task for Focus Timer
  useEffect(() => {
    if (myPendingTasks.length === 0) {
      setSelectedTaskId("");
      return;
    }
    if (!myPendingTasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(myPendingTasks[0].id);
    }
  }, [myPendingTasks, selectedTaskId]);

  const handleQuickMove = async (
    task: Task,
    targetColumnId: string | undefined,
    targetLabel: string
  ) => {
    if (!targetColumnId || task.columnId === targetColumnId) return;

    setMovingTaskId(task.id);
    try {
      await moveTaskOptimistic({
        taskId: task.id,
        sourceColumnId: task.columnId,
        destinationColumnId: targetColumnId,
        destinationIndex: 0,
      });
      if (isDoneTitle(targetLabel)) {
        fireTaskDoneConfetti();
      }
      toast.success(`Moved "${task.title}" to ${targetLabel}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to move task");
    } finally {
      setMovingTaskId(null);
    }
  };

  const handleLogTime = async (hoursToLog: number) => {
    if (!selectedTaskId) {
      toast.error("Select one of your tasks first.");
      return;
    }

    if (Number.isNaN(hoursToLog) || hoursToLog <= 0) {
      toast.error("Please enter a valid number of hours greater than 0.");
      return;
    }

    setIsLoggingTime(true);
    try {
      const updated = await logTaskTime(selectedTaskId, hoursToLog);
      toast.success(`Logged +${hoursToLog}h on "${updated.title}"`);
      setTimerRunning(false);
      setElapsedSeconds(0);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to log time");
    } finally {
      setIsLoggingTime(false);
    }
  };

  if (!activeWorkspace) return null;

  const displaySeconds =
    timerMode === "pomodoro"
      ? Math.max(0, POMODORO_SECONDS - elapsedSeconds)
      : elapsedSeconds;

  const timerHours =
    elapsedSeconds >= 60
      ? Math.max(0.1, Math.round((elapsedSeconds / 3600) * 100) / 100)
      : 0;

  const loggedProgressPct =
    totalEstimatedHours > 0
      ? Math.min(100, Math.round((totalLoggedHours / totalEstimatedHours) * 100))
      : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header */}
      <div className="linear-card relative overflow-hidden p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-radial-indigo opacity-60"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 ring-1 ring-cyan-500/40">
              <Crosshair className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  My Focus Hub
                </h2>
                <RoleBadge role={activeWorkspace.role} />
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Your prioritized execution queue, 1-click status transitions,
                and focus time tracker.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Personal KPI Header */}
      <StaggerContainer className="grid gap-4 sm:grid-cols-3">
        <StaggerItem>
          <HoverGlowCard glowColor="indigo" className="p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>My Pending Tasks</span>
              <ListTodo className="h-4 w-4 text-[#6366F1]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              <AnimatedCounter value={myPendingTasks.length} />
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              Sorted URGENT → LOW
            </p>
          </HoverGlowCard>
        </StaggerItem>

        <StaggerItem>
          <HoverGlowCard glowColor="emerald" className="p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>My Completed Tasks</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              <AnimatedCounter value={myCompletedCount} />
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              Shipped in Done column
            </p>
          </HoverGlowCard>
        </StaggerItem>

        <StaggerItem>
          <HoverGlowCard glowColor="violet" className="p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Total Hours Logged</span>
              <Clock className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              <AnimatedCounter
                value={totalLoggedHours}
                decimals={totalLoggedHours % 1 === 0 ? 0 : 1}
                suffix="h"
              />{" "}
              <span className="text-sm font-normal text-zinc-400">
                / {totalEstimatedHours}h
              </span>
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-[#6366F1] transition-all duration-300"
                style={{ width: `${loggedProgressPct}%` }}
              />
            </div>
          </HoverGlowCard>
        </StaggerItem>
      </StaggerContainer>

      {/* Main Split: Priority Queue + Focus Timer */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* My Priority Action Queue */}
        <div className="linear-card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-[#27272A]">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              My Priority Action Queue
            </h3>
            <span className="font-mono text-[11px] text-zinc-400">
              {myPendingTasks.length} active
            </span>
          </div>

          {myPendingTasks.length === 0 ? (
            <div className="p-6">
              <EmptyStateGraphic
                title="All caught up — zero pending tasks"
                subtitle="Enjoy the clear focus queue or pick up an unassigned task from the Kanban Board."
              />
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-[#27272A]/80">
              {myPendingTasks.map((task) => {
                const isMoving = movingTaskId === task.id;
                const logged = task.loggedHours ?? 0;

                return (
                  <div
                    key={task.id}
                    className="space-y-3 px-5 py-4 transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-900/35"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedTaskForModal(task)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="mb-1.5 flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] text-zinc-400">
                            {formatShortId(task.id)}
                          </span>
                          <PriorityBadge priority={task.priority} />
                          <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                            {task.columnTitle}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-zinc-900 hover:text-[#6366F1] dark:text-zinc-100 dark:hover:text-indigo-300">
                          {task.title}
                        </p>
                      </button>

                      <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 dark:border-[#27272A] dark:bg-[#09090B]">
                          <Clock className="h-3 w-3 text-cyan-400" />
                          {logged}h / {task.estimatedHours}h
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedTaskForModal(task)}
                          title="Open details & comments"
                          className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 hover:border-[#6366F1]/50 hover:text-[#6366F1] dark:border-[#27272A] dark:bg-[#09090B]"
                        >
                          <MessageSquare className="h-3 w-3" />
                          <span>{task._count?.comments ?? 0}</span>
                        </button>
                      </div>
                    </div>

                    {task.isBlocked && task.blockedByTask && (
                      <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-700 dark:text-amber-300">
                        <Lock className="h-3 w-3" />
                        <span>Blocked by: {task.blockedByTask.title}</span>
                      </div>
                    )}

                    {/* 1-Click Status Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {statusColumns.inProgressCol &&
                        task.columnId !== statusColumns.inProgressCol.id && (
                          <button
                            type="button"
                            disabled={isMoving}
                            onClick={() =>
                              void handleQuickMove(
                                task,
                                statusColumns.inProgressCol?.id,
                                statusColumns.inProgressCol?.title ??
                                  "In Progress"
                              )
                            }
                            className="rounded-lg border border-[#6366F1]/35 bg-[#6366F1]/10 px-2.5 py-1 text-[11px] font-medium text-[#6366F1] transition-colors hover:bg-[#6366F1]/20 disabled:opacity-50 dark:text-indigo-300"
                          >
                            Move to In Progress
                          </button>
                        )}

                      {statusColumns.inReviewCol &&
                        task.columnId !== statusColumns.inReviewCol.id && (
                          <button
                            type="button"
                            disabled={isMoving}
                            onClick={() =>
                              void handleQuickMove(
                                task,
                                statusColumns.inReviewCol?.id,
                                statusColumns.inReviewCol?.title ?? "In Review"
                              )
                            }
                            className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-700 transition-colors hover:bg-amber-500/20 disabled:opacity-50 dark:text-amber-300"
                          >
                            Move to In Review
                          </button>
                        )}

                      {statusColumns.doneCol && (
                        <button
                          type="button"
                          disabled={isMoving}
                          onClick={() =>
                            void handleQuickMove(
                              task,
                              statusColumns.doneCol?.id,
                              "Done"
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-300"
                        >
                          {isMoving ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          <span>Mark Done</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Built-in Focus Timer & Time Logger */}
        <div className="linear-card flex flex-col justify-between p-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Focus Timer &amp; Logger
                </h3>
              </div>

              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 text-[10px] dark:border-[#27272A] dark:bg-[#09090B]">
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setElapsedSeconds(0);
                    setTimerMode("pomodoro");
                  }}
                  className={cn(
                    "rounded-md px-2 py-0.5 font-medium",
                    timerMode === "pomodoro"
                      ? "bg-white text-zinc-900 dark:bg-[#18181B] dark:text-zinc-100"
                      : "text-zinc-500"
                  )}
                >
                  25m
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setElapsedSeconds(0);
                    setTimerMode("stopwatch");
                  }}
                  className={cn(
                    "rounded-md px-2 py-0.5 font-medium",
                    timerMode === "stopwatch"
                      ? "bg-white text-zinc-900 dark:bg-[#18181B] dark:text-zinc-100"
                      : "text-zinc-500"
                  )}
                >
                  Stopwatch
                </button>
              </div>
            </div>

            {/* Target Task Selector */}
            <div>
              <label
                htmlFor="focus-task-select"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-zinc-400"
              >
                Active Task
              </label>
              <select
                id="focus-task-select"
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                disabled={myPendingTasks.length === 0}
                className="linear-input py-2 text-xs"
              >
                {myPendingTasks.length === 0 ? (
                  <option value="">No pending tasks assigned</option>
                ) : (
                  myPendingTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.priority}] {t.title}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Digital Timer Display */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50/80 py-6 dark:border-[#27272A] dark:bg-[#09090B]/90">
              <span className="font-mono text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                {formatClock(displaySeconds)}
              </span>
              <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                {timerMode === "pomodoro" ? "Pomodoro Countdown" : "Elapsed"}
              </span>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  disabled={!selectedTaskId}
                  onClick={() => setTimerRunning((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3.5 py-1.5 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6] disabled:opacity-50"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Start</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setElapsedSeconds(0);
                  }}
                  aria-label="Reset timer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:border-[#27272A] dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              {timerHours > 0 && (
                <button
                  type="button"
                  disabled={isLoggingTime || !selectedTaskId}
                  onClick={() => void handleLogTime(timerHours)}
                  className="mt-3 rounded-md border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                >
                  Log Timer ({timerHours}h)
                </button>
              )}
            </div>

            {/* Manual Time Entry */}
            <div className="space-y-2.5 border-t border-zinc-200/80 pt-4 dark:border-[#27272A]">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="manual-log-hours"
                  className="font-mono text-[10px] uppercase tracking-wider text-zinc-400"
                >
                  Manual Log (Hours)
                </label>
                <div className="flex gap-1">
                  {["0.5", "1", "1.5", "2"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setManualHours(preset)}
                      className={cn(
                        "rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors",
                        manualHours === preset
                          ? "border-[#6366F1]/50 bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-300"
                          : "border-zinc-200 text-zinc-500 hover:border-zinc-300 dark:border-[#27272A] dark:text-zinc-400"
                      )}
                    >
                      +{preset}h
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="manual-log-hours"
                  type="number"
                  min={0.1}
                  max={240}
                  step={0.1}
                  value={manualHours}
                  onChange={(e) => setManualHours(e.target.value)}
                  className="linear-input py-2 font-mono text-xs"
                />
                <button
                  type="button"
                  disabled={isLoggingTime || !selectedTaskId}
                  onClick={() => void handleLogTime(Number(manualHours))}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
                >
                  {isLoggingTime ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Clock className="h-3.5 w-3.5" />
                  )}
                  <span>Log Time</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Task Details + Comments Modal */}
      <TaskModal
        open={Boolean(selectedTaskForModal)}
        task={selectedTaskForModal}
        defaultColumnId={selectedTaskForModal?.columnId ?? null}
        onClose={() => setSelectedTaskForModal(null)}
      />
    </div>
  );
}

