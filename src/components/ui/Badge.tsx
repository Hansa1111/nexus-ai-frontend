import { cn } from "@/lib/utils";
import type { TaskPriority, WorkspaceRole } from "@/types";

const ROLE_STYLES: Record<WorkspaceRole, string> = {
  ADMIN:
    "border-violet-500/45 bg-gradient-to-r from-indigo-500/15 to-purple-500/15 text-indigo-700 dark:text-violet-300 shadow-[0_0_12px_rgba(124,58,237,0.22)]",
  MANAGER:
    "border-amber-500/40 bg-gradient-to-r from-amber-500/15 to-emerald-500/12 text-amber-700 dark:text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.16)]",
  MEMBER:
    "border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.14)]",
  MEDIUM:
    "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.16)]",
  HIGH: "border-orange-500/40 bg-orange-500/15 text-orange-700 dark:text-orange-300 shadow-[0_0_12px_rgba(249,115,22,0.22)]",
  URGENT:
    "border-rose-500/45 bg-rose-500/15 text-rose-600 dark:text-rose-300 shadow-[0_0_14px_rgba(244,63,94,0.32)]",
};

const PRIORITY_DOTS: Record<TaskPriority, string> = {
  LOW: "bg-emerald-400",
  MEDIUM: "bg-amber-400",
  HIGH: "bg-orange-400",
  URGENT: "bg-rose-500 animate-pulse",
};

export function RoleBadge({
  role,
  className,
}: {
  role: WorkspaceRole;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider",
        ROLE_STYLES[role],
        className
      )}
    >
      {role}
    </span>
  );
}

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider",
        PRIORITY_STYLES[priority],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_DOTS[priority])} />
      {priority}
    </span>
  );
}

