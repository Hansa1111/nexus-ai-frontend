"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Clock,
  FolderPlus,
  Kanban,
  Link2,
  Loader2,
  Sparkles,
  Users,
} from "lucide-react";
import { CreateWorkspaceModal } from "@/components/modals/CreateWorkspaceModal";
import { Avatar } from "@/components/ui/Avatar";
import { PriorityBadge } from "@/components/ui/Badge";
import {
  formatActionLabel,
  formatRelativeTime,
  formatShortId,
} from "@/lib/utils";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

export default function DashboardPage() {
  const {
    workspaces,
    activeWorkspace,
    activeBoard,
    members,
    activityLogs,
    activeTab,
    isLoadingWorkspaces,
    isLoadingBoard,
  } = useWorkspaceStore();

  const [createOpen, setCreateOpen] = useState(false);

  if (isLoadingWorkspaces) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#6366F1]" />
          <span>Loading your workspaces...</span>
        </div>
      </div>
    );
  }

  if (workspaces.length === 0 || !activeWorkspace) {
    return (
      <>
        <div className="flex h-full min-h-[420px] items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="linear-card flex max-w-md flex-col items-center p-8 text-center"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40 shadow-glow">
              <FolderPlus className="h-6 w-6 text-[#6366F1]" />
            </div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Create your first workspace
            </h2>
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
              Spin up a collaborative Kanban board with real-time Socket.io
              updates and Gemini AI Co-Pilot task planning.
            </p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 text-sm font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6]"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Create Workspace</span>
            </button>
          </motion.div>
        </div>
        <CreateWorkspaceModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
        />
      </>
    );
  }

  if (activeTab === "board") {
    return (
      <motion.div
        key="tab-board"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="flex h-full flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              <Kanban className="h-4 w-4 text-[#6366F1]" />
              <span>{activeBoard?.title ?? "Main Board"}</span>
            </h2>
            {activeWorkspace.description && (
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {activeWorkspace.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 font-mono text-xs text-zinc-500 dark:text-zinc-400">
            <span>{activeBoard?.columns.length ?? 0} columns</span>
            <span>·</span>
            <span>
              {activeBoard?.columns.reduce(
                (sum, col) => sum + col.tasks.length,
                0
              ) ?? 0}{" "}
              tasks
            </span>
          </div>
        </div>

        {isLoadingBoard ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
          </div>
        ) : (
          <div className="flex flex-1 gap-4 overflow-x-auto pb-4">
            {activeBoard?.columns.map((column) => (
              <div
                key={column.id}
                className="flex w-80 shrink-0 flex-col rounded-xl border border-zinc-200 bg-zinc-50/70 dark:border-[#27272A] dark:bg-[#111114]"
              >
                <div className="flex items-center justify-between border-b border-zinc-200/80 px-3.5 py-3 dark:border-[#27272A]">
                  <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                    {column.title}
                  </span>
                  <span className="rounded-md bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    {column.tasks.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
                  {column.tasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-zinc-200 py-8 text-center text-xs text-zinc-400 dark:border-[#27272A] dark:text-zinc-500">
                      No tasks in {column.title}
                    </div>
                  ) : (
                    column.tasks.map((task) => (
                      <div
                        key={task.id}
                        className="linear-card p-3.5 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                            {formatShortId(task.id)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {task.isAiGenerated && (
                              <span
                                title="AI Generated"
                                className="inline-flex items-center rounded bg-[#6366F1]/15 p-0.5 text-[#6366F1]"
                              >
                                <Sparkles className="h-3 w-3" />
                              </span>
                            )}
                            <PriorityBadge priority={task.priority} />
                          </div>
                        </div>

                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {task.title}
                        </p>

                        {task.blockedByTask && (
                          <div className="mt-2 inline-flex max-w-full items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] text-rose-500 dark:text-rose-300">
                            <Link2 className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              Blocked by {task.blockedByTask.title}
                            </span>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 dark:border-[#27272A]/70">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                            <Clock className="h-3 w-3" />
                            {task.estimatedHours}h
                          </span>

                          {task.assignee ? (
                            <Avatar
                              name={task.assignee.name}
                              avatarUrl={task.assignee.avatarUrl}
                              size="xs"
                            />
                          ) : (
                            <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-600">
                              Unassigned
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    );
  }

  if (activeTab === "ai-copilot") {
    return (
      <motion.div
        key="tab-ai"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="mx-auto max-w-5xl space-y-6"
      >
        <div className="linear-card relative overflow-hidden p-6">
          <div className="pointer-events-none absolute inset-0 bg-radial-indigo opacity-60" />
          <div className="relative flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40 shadow-glow">
              <Sparkles className="h-5 w-5 text-[#6366F1]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                NexusAI Co-Pilot
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Connected to <span className="font-mono text-xs">/api/ai/*</span>{" "}
                for meeting-notes task extraction, bulk board creation, and team
                burnout radar insights in{" "}
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {activeWorkspace.name}
                </span>
                .
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="linear-card p-5">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Meeting Notes → Structured Tasks
              </h3>
              <span className="rounded-md bg-[#6366F1]/15 px-2 py-0.5 font-mono text-[10px] text-[#6366F1]">
                POST /ai/parse-notes
              </span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Paste raw standup or architecture meeting notes to extract
              prioritized tasks, time estimates, assignee matches, and
              dependency links.
            </p>
          </div>

          <div className="linear-card p-5">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Burnout Radar & Bottlenecks
              </h3>
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-500">
                GET /ai/burnout-radar
              </span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Detect overloaded teammates, blocked dependency chains, and
              generate 1-click task reassignment proposals powered by Gemini.
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  // Analytics & Activity Tab
  const totalTasks =
    activeBoard?.columns.reduce((sum, col) => sum + col.tasks.length, 0) ?? 0;

  return (
    <motion.div
      key="tab-analytics"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="mx-auto max-w-5xl space-y-6"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="linear-card p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Workspace Members</span>
            <Users className="h-4 w-4 text-[#6366F1]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {members.length}
          </p>
        </div>

        <div className="linear-card p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Active Board Tasks</span>
            <BarChart3 className="h-4 w-4 text-[#6366F1]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {totalTasks}
          </p>
        </div>

        <div className="linear-card p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Recent Events</span>
            <Activity className="h-4 w-4 text-[#6366F1]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {activityLogs.length}
          </p>
        </div>
      </div>

      {/* Live Activity Feed */}
      <div className="linear-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-[#27272A]">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#6366F1]" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Live Workspace Activity
            </h3>
          </div>
          <span className="font-mono text-[10px] text-zinc-400">
            Real-time via Socket.io
          </span>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-[#27272A]/80">
          {activityLogs.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No activity recorded yet.
            </div>
          ) : (
            activityLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-4 px-5 py-3 text-xs"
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
                <span className="shrink-0 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                  {formatRelativeTime(log.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
}

