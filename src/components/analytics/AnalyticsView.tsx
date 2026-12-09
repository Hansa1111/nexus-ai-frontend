"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { PriorityBadge } from "@/components/ui/Badge";
import { EmptyStateGraphic } from "@/components/ui/EmptyStateGraphic";
import {
  AnimatedCounter,
  HoverGlowCard,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import { api, getApiErrorMessage } from "@/lib/api";
import { cn, formatActionLabel, formatRelativeTime } from "@/lib/utils";
import { useThemeStore } from "@/store/useThemeStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type {
  ApiSuccessResponse,
  TaskPriority,
  WorkspaceAnalyticsData,
  WorkspaceDetail,
} from "@/types";

const STATUS_COLORS = [
  "#6366F1", // Electric Indigo
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#38BDF8", // Sky
  "#A855F7", // Violet
  "#EC4899", // Pink
];

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  LOW: "#10B981",
  MEDIUM: "#F59E0B",
  HIGH: "#F97316",
  URGENT: "#F43F5E",
};

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: CustomTooltipPayloadItem[];
}

function LinearChartTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white/95 px-3 py-2.5 text-xs shadow-xl backdrop-blur dark:border-[#27272A] dark:bg-[#18181B]/95">
      {label && (
        <p className="mb-1.5 font-medium text-zinc-900 dark:text-zinc-100">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${entry.name}-${idx}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? "#6366F1" }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsView() {
  const theme = useThemeStore((state) => state.theme);
  const {
    activeWorkspace,
    activeBoard,
    activityLogs: storeActivityLogs,
    setActivityLogs,
    deleteActivity,
    clearActivities,
  } = useWorkspaceStore();

  const [analytics, setAnalytics] = useState<WorkspaceAnalyticsData | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [workloadMetric, setWorkloadMetric] = useState<"tasks" | "hours">(
    "tasks"
  );
  const [confirmClear, setConfirmClear] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [deletingActivityIds, setDeletingActivityIds] = useState<string[]>([]);

  useEffect(() => {
    if (!confirmClear) return;
    const timer = window.setTimeout(() => setConfirmClear(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmClear]);

  const fetchData = useCallback(
    async (workspaceId: string, showToast = false) => {
      setIsLoading(true);
      try {
        const [analyticsRes, workspaceRes] = await Promise.all([
          api.get<ApiSuccessResponse<WorkspaceAnalyticsData>>(
            `/analytics/workspace/${workspaceId}`
          ),
          api.get<ApiSuccessResponse<{ workspace: WorkspaceDetail }>>(
            `/workspaces/${workspaceId}`
          ),
        ]);

        setAnalytics(analyticsRes.data.data);
        setActivityLogs(
          workspaceId,
          workspaceRes.data.data.workspace.activityLogs ?? []
        );
        if (showToast) {
          toast.success("Analytics refreshed");
        }
      } catch (err) {
        toast.error(
          getApiErrorMessage(err, "Failed to load workspace analytics")
        );
      } finally {
        setIsLoading(false);
      }
    },
    [setActivityLogs]
  );

  useEffect(() => {
    if (!activeWorkspace?.id) return;
    void fetchData(activeWorkspace.id, false);
  }, [activeWorkspace?.id, fetchData]);

  // Single source of truth synced with real-time Socket.io creates/deletes/clears
  const mergedActivityLogs = useMemo(() => {
    return storeActivityLogs
      .filter((log) => !activeWorkspace || log.workspaceId === activeWorkspace.id)
      .slice(0, 50);
  }, [storeActivityLogs, activeWorkspace]);

  const canManageActivities =
    activeWorkspace?.role === "ADMIN" || activeWorkspace?.role === "MANAGER";

  const handleDeleteActivity = async (activityId: string) => {
    if (!activeWorkspace) return;
    setDeletingActivityIds((prev) => [...prev, activityId]);
    try {
      await deleteActivity(activeWorkspace.id, activityId);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete activity"
      );
    } finally {
      setDeletingActivityIds((prev) => prev.filter((id) => id !== activityId));
    }
  };

  const handleClearAll = async () => {
    if (!activeWorkspace) return;
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setIsClearing(true);
    try {
      await clearActivities(activeWorkspace.id);
      setConfirmClear(false);
      toast.success("Activity feed cleared");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to clear activity feed"
      );
    } finally {
      setIsClearing(false);
    }
  };

  // Compute total estimated hours (from analytics workload + unassigned tasks on board if any)
  const totalEstimatedHours = useMemo(() => {
    if (analytics) {
      const assignedHours = analytics.memberWorkload.reduce(
        (sum, m) => sum + m.totalEstimatedHours,
        0
      );
      const unassignedBoardHours =
        activeBoard?.columns.reduce(
          (colSum, col) =>
            colSum +
            col.tasks
              .filter((t) => !t.assigneeId)
              .reduce((taskSum, t) => taskSum + (t.estimatedHours ?? 0), 0),
          0
        ) ?? 0;

      return Math.round((assignedHours + unassignedBoardHours) * 10) / 10;
    }
    return 0;
  }, [analytics, activeBoard]);

  const memberChartData = useMemo(() => {
    if (!analytics) return [];
    return analytics.memberWorkload.map((member) => ({
      name:
        member.name.length > 14
          ? `${member.name.slice(0, 12)}…`
          : member.name,
      fullName: member.name,
      Completed: member.completedTasks,
      Pending: Math.max(0, member.totalTasks - member.completedTasks),
      "Est. Hours": member.totalEstimatedHours,
    }));
  }, [analytics]);

  const statusChartData = useMemo(() => {
    if (!analytics) return [];
    return analytics.tasksByStatus.map((item, idx) => ({
      name: item.status,
      value: item.count,
      color: STATUS_COLORS[idx % STATUS_COLORS.length],
    }));
  }, [analytics]);

  const priorityChartData = useMemo(() => {
    if (!analytics) return [];
    return analytics.tasksByPriority.map((item) => ({
      name: item.priority,
      Tasks: item.count,
      color: PRIORITY_COLORS[item.priority],
    }));
  }, [analytics]);

  const gridStroke = theme === "dark" ? "#27272A" : "#E4E4E7";
  const axisTickColor = theme === "dark" ? "#A1A1AA" : "#52525B";

  if (!activeWorkspace) return null;

  if (isLoading && !analytics) {
    return (
      <div className="flex h-full min-h-[360px] items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#6366F1]" />
          <span>Loading workspace analytics...</span>
        </div>
      </div>
    );
  }

  const summary = analytics?.summary ?? {
    totalTasks: 0,
    completedTasks: 0,
    activeTasks: 0,
    overdueCount: 0,
    completionRate: 0,
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          <BarChart3 className="h-4 w-4 text-indigo-400" />
          <span>Analytics &amp; Activity</span>
        </h2>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void fetchData(activeWorkspace.id, true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.08]"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 4 KPI Summary Cards */}
      <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <HoverGlowCard glowColor="indigo" className="p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Total Tasks</span>
              <Layers className="h-4 w-4 text-[#6366F1]" />
            </div>
            <p className="mt-2.5 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              <AnimatedCounter value={summary.totalTasks} />
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {summary.activeTasks} active · {summary.completedTasks} done
            </p>
          </HoverGlowCard>
        </StaggerItem>

        <StaggerItem>
          <HoverGlowCard glowColor="emerald" className="p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Completion Rate</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2.5 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              <AnimatedCounter
                value={summary.completionRate}
                decimals={summary.completionRate % 1 === 0 ? 0 : 1}
                suffix="%"
              />
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6366F1] to-emerald-500 transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.max(0, summary.completionRate))}%`,
                }}
              />
            </div>
          </HoverGlowCard>
        </StaggerItem>

        <StaggerItem>
          <HoverGlowCard glowColor="amber" className="p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Total Estimated Hours</span>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2.5 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              <AnimatedCounter
                value={totalEstimatedHours}
                decimals={totalEstimatedHours % 1 === 0 ? 0 : 1}
                suffix="h"
              />
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              Across {analytics?.memberWorkload.length ?? 0} team member
              {(analytics?.memberWorkload.length ?? 0) === 1 ? "" : "s"}
            </p>
          </HoverGlowCard>
        </StaggerItem>

        <StaggerItem>
          <HoverGlowCard glowColor="violet" className="p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Overdue Tasks</span>
              <AlertCircle
                className={cn(
                  "h-4 w-4",
                  summary.overdueCount > 0 ? "text-rose-500" : "text-emerald-500"
                )}
              />
            </div>
            <p
              className={cn(
                "mt-2.5 font-mono text-2xl font-semibold",
                summary.overdueCount > 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-zinc-900 dark:text-zinc-50"
              )}
            >
              <AnimatedCounter value={summary.overdueCount} />
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {summary.overdueCount > 0
                ? "Active tasks past due date"
                : "All active tasks on schedule"}
            </p>
          </HoverGlowCard>
        </StaggerItem>
      </StaggerContainer>

      {/* Member Workload Bar Chart */}
      <div className="linear-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Member Workload
          </h3>

          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 text-[11px] dark:border-white/[0.08] dark:bg-white/[0.03]">
            <button
              type="button"
              onClick={() => setWorkloadMetric("tasks")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors",
                workloadMetric === "tasks"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-[#18181B] dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
              )}
            >
              Tasks
            </button>
            <button
              type="button"
              onClick={() => setWorkloadMetric("hours")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors",
                workloadMetric === "hours"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-[#18181B] dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
              )}
            >
              Est. Hours
            </button>
          </div>
        </div>

        {memberChartData.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-xs text-zinc-500 dark:text-zinc-400">
            No team members to chart yet.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={memberChartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={gridStroke}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={workloadMetric === "hours"}
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{
                    fill:
                      theme === "dark"
                        ? "rgba(255,255,255,0.03)"
                        : "rgba(0,0,0,0.03)",
                  }}
                  content={<LinearChartTooltip />}
                />
                {workloadMetric === "tasks" ? (
                  <>
                    <Bar
                      dataKey="Completed"
                      stackId="workload"
                      fill="#10B981"
                      radius={[0, 0, 4, 4]}
                      maxBarSize={44}
                    />
                    <Bar
                      dataKey="Pending"
                      stackId="workload"
                      fill="#6366F1"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={44}
                    />
                  </>
                ) : (
                  <Bar
                    dataKey="Est. Hours"
                    fill="#F59E0B"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Status Donut + Priority Bar Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Tasks by Status Donut */}
        <div className="linear-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              By Status
            </h3>
          </div>

          {summary.totalTasks === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-zinc-500">
              No tasks yet
            </div>
          ) : (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {statusChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<LinearChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5">
                {statusChartData.map((item) => {
                  const pct =
                    summary.totalTasks > 0
                      ? Math.round((item.value / summary.totalTasks) * 100)
                      : 0;
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-zinc-700 dark:text-zinc-300">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        <strong className="text-zinc-900 dark:text-zinc-100">
                          {item.value}
                        </strong>{" "}
                        ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Tasks by Priority Bar Chart */}
        <div className="linear-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              By Priority
            </h3>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={priorityChartData}
                margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={gridStroke}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{
                    fill:
                      theme === "dark"
                        ? "rgba(255,255,255,0.03)"
                        : "rgba(0,0,0,0.03)",
                  }}
                  content={<LinearChartTooltip />}
                />
                <Bar dataKey="Tasks" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {priorityChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Overdue Tasks Alert List (when present) */}
      {analytics && analytics.overdueTasks.length > 0 && (
        <div className="linear-card overflow-hidden border-rose-500/30">
          <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-[#27272A]">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-500" />
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Overdue Tasks ({analytics.overdueTasks.length})
              </h3>
            </div>
            <span className="font-mono text-[10px] text-rose-500">
              Action Needed
            </span>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-[#27272A]/80">
            {analytics.overdueTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <PriorityBadge priority={task.priority} />
                  <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                    {task.title}
                  </span>
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                    {task.columnTitle}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-rose-600 dark:text-rose-400">
                    <Calendar className="h-3 w-3" />
                    {new Date(task.dueDate).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  {task.assignee ? (
                    <Avatar
                      name={task.assignee.name}
                      avatarUrl={task.assignee.avatarUrl}
                      size="xs"
                    />
                  ) : (
                    <span className="font-mono text-[10px] text-zinc-400">
                      Unassigned
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity Feed */}
      <div className="linear-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-5 py-3.5 dark:border-white/[0.06]">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Activity
            </h3>
            <span className="rounded-md border border-zinc-200/80 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-400">
              {mergedActivityLogs.length}
            </span>
          </div>

          {canManageActivities && mergedActivityLogs.length > 0 && (
            <button
              type="button"
              disabled={isClearing}
              onClick={() => void handleClearAll()}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all disabled:opacity-50",
                confirmClear
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-400"
                  : "border-transparent text-zinc-400 hover:border-rose-500/20 hover:bg-rose-500/10 hover:text-rose-400"
              )}
            >
              {isClearing && <Loader2 className="h-3 w-3 animate-spin" />}
              <span>{confirmClear ? "Confirm Clear?" : "Clear All"}</span>
            </button>
          )}
        </div>

        {mergedActivityLogs.length === 0 ? (
          <div className="p-5">
            <EmptyStateGraphic title="No activity yet" compact />
          </div>
        ) : (
          <div className="relative divide-y divide-zinc-100 dark:divide-white/[0.05]">
            {mergedActivityLogs.map((log) => {
              const isDeleting = deletingActivityIds.includes(log.id);
              return (
                <div
                  key={log.id}
                  className="group flex items-center justify-between gap-4 px-5 py-3.5 text-xs transition-colors hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      name={log.user.name}
                      avatarUrl={log.user.avatarUrl}
                      size="xs"
                    />
                    <p className="truncate text-zinc-700 dark:text-zinc-300">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {log.user.name}
                      </span>{" "}
                      <span className="text-zinc-500 dark:text-zinc-400">
                        {formatActionLabel(log.action).toLowerCase()}
                      </span>{" "}
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {log.entityTitle}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                      {formatRelativeTime(log.createdAt)}
                    </span>
                    {canManageActivities && (
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleDeleteActivity(log.id)}
                        title="Delete activity"
                        aria-label="Delete activity"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100 disabled:opacity-40"
                      >
                        {isDeleting ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

