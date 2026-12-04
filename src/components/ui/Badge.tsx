import { cn } from "@/lib/utils";
import type { TaskPriority, WorkspaceRole } from "@/types";

const ROLE_STYLES: Record<WorkspaceRole, string> = {
  ADMIN:
    "border-indigo-500/40 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 shadow-[0_0_12px_rgba(99,102,241,0.18)]",
  MANAGER:
    "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  MEMBER:
    "border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300",
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-zinc-300 dark:border-zinc-700/80 bg-zinc-100 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-400",
  MEDIUM:
    "border-indigo-500/35 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 shadow-[0_0_10px_rgba(99,102,241,0.15)]",
  HIGH: "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.2)]",
  URGENT:
    "border-rose-500/45 bg-rose-500/15 text-rose-600 dark:text-rose-300 shadow-[0_0_14px_rgba(244,63,94,0.28)]",
};

const PRIORITY_DOTS: Record<TaskPriority, string> = {
  LOW: "bg-zinc-400",
  MEDIUM: "bg-indigo-400",
  HIGH: "bg-amber-400",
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

