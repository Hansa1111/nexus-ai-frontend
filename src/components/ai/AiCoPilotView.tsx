"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Link2,
  Loader2,
  Radar,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { api, getApiErrorMessage } from "@/lib/api";
import { fireAiBulkCreateConfetti } from "@/lib/confetti";
import { cn, formatRelativeTime } from "@/lib/utils";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type {
  ApiSuccessResponse,
  BurnoutRadarReport,
  ParsedAiTask,
  RiskLevel,
  TaskPriority,
} from "@/types";

const SAMPLE_MEETING_NOTES = `Sprint 14 Kickoff — Core Platform
- First, finalize the PostgreSQL schema migration for webhook delivery logs (urgent, ~4 hours).
- Once the schema is merged, build the webhook retry worker queue with exponential backoff (~6 hours, high priority).
- Add a real-time webhook status dashboard card on the frontend (~4 hours, depends on the retry worker).
- Audit rate limits on public auth endpoints and add alerting metrics (~2 hours, medium priority).
- Update onboarding API docs with curl examples (~1.5 hours, low priority).`;

const RISK_STYLES: Record<RiskLevel, string> = {
  LOW: "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  MEDIUM:
    "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300",
  HIGH: "border-orange-500/40 bg-orange-500/15 text-orange-700 dark:text-orange-300",
  CRITICAL:
    "border-rose-500/45 bg-rose-500/15 text-rose-600 dark:text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.28)]",
};

const PRIORITY_OPTIONS: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export function AiCoPilotView() {
  const {
    activeWorkspace,
    activeBoard,
    members,
    aiCoPilotSubTab,
    setAiCoPilotSubTab,
    fetchBoard,
    setActiveTab,
    updateTask,
  } = useWorkspaceStore();

  const subTab = aiCoPilotSubTab;
  const setSubTab = setAiCoPilotSubTab;

  // Meeting Notes -> Tasks state
  const [meetingNotes, setMeetingNotes] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [isBulkCreating, setIsBulkCreating] = useState(false);
  const [previewTasks, setPreviewTasks] = useState<ParsedAiTask[]>([]);

  // Burnout & Bottleneck Radar state
  const [isScanning, setIsScanning] = useState(false);
  const [radarReport, setRadarReport] = useState<BurnoutRadarReport | null>(
    null
  );
  const [applyingTaskIds, setApplyingTaskIds] = useState<string[]>([]);
  const [appliedTaskIds, setAppliedTaskIds] = useState<string[]>([]);

  const memberById = useMemo(
    () => new Map(members.map((m) => [m.user.id, m.user])),
    [members]
  );

  const targetBoardId =
    activeBoard?.id ?? activeWorkspace?.boards?.[0]?.id ?? null;

  const totalPreviewHours = useMemo(
    () =>
      Math.round(
        previewTasks.reduce(
          (sum, item) => sum + (Number(item.estimatedHours) || 0),
          0
        ) * 10
      ) / 10,
    [previewTasks]
  );

  const handleParseNotes = async () => {
    if (!activeWorkspace || !targetBoardId) {
      toast.error("Please select a workspace with an active board first.");
      return;
    }

    const trimmed = meetingNotes.trim();
    if (trimmed.length < 10) {
      toast.error("Please enter at least 10 characters of meeting notes.");
      return;
    }

    setIsParsing(true);
    try {
      const response = await api.post<
        ApiSuccessResponse<{
          workspaceId: string;
          boardId: string;
          tasks: ParsedAiTask[];
        }>
      >(
        "/ai/parse-notes",
        {
          workspaceId: activeWorkspace.id,
          boardId: targetBoardId,
          meetingNotes: trimmed,
        },
        { timeout: 30_000 }
      );

      const extracted = response.data.data.tasks;
      setPreviewTasks(extracted);
      if (extracted.length === 0) {
        toast.info("Gemini did not find actionable tasks in these notes.");
      } else {
        toast.success(
          `Extracted ${extracted.length} structured task${extracted.length === 1 ? "" : "s"} for review.`
        );
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to parse meeting notes"));
    } finally {
      setIsParsing(false);
    }
  };

  const handleUpdatePreviewTask = <K extends keyof ParsedAiTask>(
    index: number,
    field: K,
    value: ParsedAiTask[K]
  ) => {
    setPreviewTasks((prev) =>
      prev.map((task, idx) =>
        idx === index ? { ...task, [field]: value } : task
      )
    );
  };

  const handleRemovePreviewTask = (removeIndex: number) => {
    setPreviewTasks((prev) =>
      prev
        .filter((_, idx) => idx !== removeIndex)
        .map((task) => {
          if (task.dependsOnIndex === null) return task;
          if (task.dependsOnIndex === removeIndex) {
            return { ...task, dependsOnIndex: null };
          }
          if (task.dependsOnIndex > removeIndex) {
            return { ...task, dependsOnIndex: task.dependsOnIndex - 1 };
          }
          return task;
        })
    );
  };

  const handleBulkCreateTasks = async () => {
    if (!activeWorkspace || !targetBoardId || previewTasks.length === 0) return;

    const invalidTask = previewTasks.find((t) => t.title.trim().length === 0);
    if (invalidTask) {
      toast.error("Every task must have a non-empty title.");
      return;
    }

    setIsBulkCreating(true);
    try {
      const payloadTasks = previewTasks.map((task) => ({
        title: task.title.trim(),
        description: task.description.trim() || null,
        priority: task.priority,
        estimatedHours: Math.max(0, Number(task.estimatedHours) || 0),
        suggestedAssigneeId: task.suggestedAssigneeId || null,
        dependsOnIndex: task.dependsOnIndex,
      }));

      const response = await api.post<
        ApiSuccessResponse<{
          boardId: string;
          columnTitle: string;
          tasks: unknown[];
        }>
      >("/ai/bulk-create-tasks", {
        workspaceId: activeWorkspace.id,
        boardId: targetBoardId,
        tasks: payloadTasks,
      });

      const createdCount = response.data.data.tasks.length;
      const columnTitle = response.data.data.columnTitle;

      await fetchBoard(targetBoardId);
      setPreviewTasks([]);
      setMeetingNotes("");
      fireAiBulkCreateConfetti();
      toast.success(
        `Created ${createdCount} AI task${createdCount === 1 ? "" : "s"} in "${columnTitle}".`
      );
      setActiveTab("board");
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Failed to bulk-create tasks on board")
      );
    } finally {
      setIsBulkCreating(false);
    }
  };

  const handleScanBurnout = async () => {
    if (!activeWorkspace) return;

    setIsScanning(true);
    setAppliedTaskIds([]);
    try {
      const response = await api.get<ApiSuccessResponse<BurnoutRadarReport>>(
        `/ai/burnout-radar/${activeWorkspace.id}`,
        { timeout: 30_000 }
      );
      setRadarReport(response.data.data);
      toast.success("Workspace burnout & bottleneck scan complete");
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Failed to scan workspace health")
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleApplyReassignment = async (
    taskId: string,
    taskTitle: string,
    toUserId: string
  ) => {
    if (applyingTaskIds.includes(taskId) || appliedTaskIds.includes(taskId)) {
      return;
    }

    setApplyingTaskIds((prev) => [...prev, taskId]);
    try {
      await updateTask(taskId, { assigneeId: toUserId });
      setAppliedTaskIds((prev) => [...prev, taskId]);
      const targetUser = memberById.get(toUserId);
      toast.success(
        `Reassigned "${taskTitle}" to ${targetUser?.name ?? "selected teammate"}.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to apply reassignment"
      );
    } finally {
      setApplyingTaskIds((prev) => prev.filter((id) => id !== taskId));
    }
  };

  if (!activeWorkspace) return null;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Ambient Glowing 3D Neural Brain Header + Sub-Tab Switcher */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-[#06070D] p-5 text-white shadow-[0_20px_60px_-24px_rgba(99,102,241,0.55)] sm:p-6">
        {/* Ambient Neural Sphere Backdrop Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_85%_at_18%_50%,rgba(34,211,238,0.22)_0%,rgba(99,102,241,0.2)_38%,rgba(168,85,247,0.08)_68%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-10 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30 [mask-image:linear-gradient(to_right,black_30%,transparent_90%)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/image/copilot-brain.jpg"
            alt=""
            className="h-full w-full object-cover object-center mix-blend-screen blur-[1px]"
          />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            {/* Floating 3D Neural Crystal Sphere Medallion */}
            <motion.div
              animate={{ y: [-4, 4, -4] }}
              transition={{
                duration: 5.2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#030408] shadow-[0_0_32px_-4px_rgba(34,211,238,0.65)] sm:h-[72px] sm:w-[72px]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/image/copilot-brain.jpg"
                alt="NexusAI neural crystal co-pilot sphere"
                className="h-full w-full scale-110 object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15"
              />
            </motion.div>

            <div>
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-cyan-200 backdrop-blur-md">
                <Sparkles className="h-2.5 w-2.5 text-cyan-300" />
                <span>GEMINI 3.8 FLASH NEURAL ENGINE</span>
              </div>
              <h2 className="text-base font-semibold tracking-tight text-white sm:text-lg">
                AI Sprint &amp; Burnout Co-Pilot
              </h2>
              <p className="mt-0.5 text-xs text-zinc-300/90">
                Autonomous task synthesis and workload balancing for{" "}
                <span className="font-medium text-indigo-200">
                  {activeWorkspace.name}
                </span>
                .
              </p>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div className="inline-flex self-start rounded-xl border border-white/15 bg-black/45 p-1 backdrop-blur-xl lg:self-auto">
            <button
              type="button"
              onClick={() => setSubTab("notes")}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-all",
                subTab === "notes"
                  ? "bg-white/12 text-white shadow-[0_0_20px_-6px_rgba(99,102,241,0.85)] ring-1 ring-indigo-400/45"
                  : "text-zinc-400 hover:text-zinc-100"
              )}
            >
              <Wand2 className="h-3.5 w-3.5 text-indigo-300" />
              <span>Meeting-to-Board</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab("radar")}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-all",
                subTab === "radar"
                  ? "bg-white/12 text-white shadow-[0_0_20px_-6px_rgba(245,158,11,0.65)] ring-1 ring-amber-400/45"
                  : "text-zinc-400 hover:text-zinc-100"
              )}
            >
              <Radar className="h-3.5 w-3.5 text-amber-400" />
              <span>Burnout Radar</span>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {subTab === "notes" ? (
          <motion.div
            key="subtab-notes"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-6"
          >
            {/* Meeting Notes Input Card */}
            <div className="linear-card p-5 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#6366F1]" />
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Meeting Transcript &amp; Sprint Notes
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMeetingNotes(SAMPLE_MEETING_NOTES)}
                    className="rounded-md border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:border-[#6366F1]/50 hover:text-[#6366F1] dark:border-[#27272A] dark:text-zinc-400 dark:hover:text-indigo-300"
                  >
                    Try Sample Notes
                  </button>
                  <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                    {meetingNotes.length.toLocaleString()} / 20,000
                  </span>
                </div>
              </div>

              <textarea
                rows={7}
                maxLength={20_000}
                value={meetingNotes}
                onChange={(e) => setMeetingNotes(e.target.value)}
                placeholder="Paste raw meeting notes, Slack threads, or RFC action items here. Gemini will extract prioritized tasks, effort estimates, assignee suggestions, and dependencies..."
                className="linear-input min-h-[168px] resize-y font-sans leading-relaxed"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Matches team members ({members.length}) by name/role and lets
                  you review every task before writing to{" "}
                  <span className="font-medium text-zinc-700 dark:text-zinc-200">
                    {activeBoard?.title ?? "Main Board"}
                  </span>
                  .
                </p>

                <button
                  type="button"
                  disabled={isParsing || meetingNotes.trim().length < 10}
                  onClick={() => void handleParseNotes()}
                  className="relative inline-flex items-center gap-2 overflow-hidden rounded-lg bg-[#6366F1] px-4 py-2.5 text-xs font-medium text-white shadow-glow transition-all hover:bg-[#5558E6] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isParsing && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/25 to-transparent"
                    />
                  )}
                  {isParsing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Extracting Tasks with Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Generate Tasks with Gemini</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Shimmer Skeleton while Parsing */}
            {isParsing && (
              <div className="grid gap-3 md:grid-cols-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="linear-card animate-pulse space-y-3 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
                      <div className="h-5 w-16 rounded-full bg-[#6366F1]/20" />
                    </div>
                    <div className="h-4 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
                    <div className="h-10 w-full rounded bg-zinc-100 dark:bg-zinc-900" />
                    <div className="flex gap-2">
                      <div className="h-7 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
                      <div className="h-7 w-32 rounded bg-zinc-200 dark:bg-zinc-800" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Interactive Editable Task Preview */}
            {!isParsing && previewTasks.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      <span>Extracted Tasks Preview</span>
                      <span className="rounded-md bg-[#6366F1]/15 px-2 py-0.5 font-mono text-[11px] text-[#6366F1]">
                        {previewTasks.length} tasks · {totalPreviewHours}h
                      </span>
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Edit titles, priorities, hours, assignees, or dependencies
                      before adding them to your board.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPreviewTasks([])}
                      disabled={isBulkCreating}
                      className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-[#27272A] dark:text-zinc-300 dark:hover:bg-zinc-800"
                    >
                      Discard
                    </button>
                    <button
                      type="button"
                      disabled={isBulkCreating}
                      onClick={() => void handleBulkCreateTasks()}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-emerald-500 disabled:opacity-60"
                    >
                      {isBulkCreating ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>Create All on Board</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {previewTasks.map((task, index) => {
                    const depTask =
                      task.dependsOnIndex !== null
                        ? previewTasks[task.dependsOnIndex]
                        : null;

                    return (
                      <div
                        key={index}
                        className="linear-card p-4 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700"
                      >
                        <div className="mb-3 flex items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#6366F1]/15 font-mono text-[11px] font-semibold text-[#6366F1]">
                              #{index + 1}
                            </span>
                            <input
                              type="text"
                              value={task.title}
                              onChange={(e) =>
                                handleUpdatePreviewTask(
                                  index,
                                  "title",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-zinc-900 transition-colors hover:border-zinc-200 focus:border-[#6366F1] focus:bg-zinc-50 focus:outline-none dark:text-zinc-100 dark:hover:border-[#27272A] dark:focus:bg-[#09090B]"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemovePreviewTask(index)}
                            title="Remove task from preview"
                            className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          value={task.description}
                          onChange={(e) =>
                            handleUpdatePreviewTask(
                              index,
                              "description",
                              e.target.value
                            )
                          }
                          placeholder="Task description..."
                          className="linear-input mb-3 resize-none py-2 text-xs"
                        />

                        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                          {/* Priority */}
                          <div>
                            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                              Priority
                            </label>
                            <select
                              value={task.priority}
                              onChange={(e) =>
                                handleUpdatePreviewTask(
                                  index,
                                  "priority",
                                  e.target.value as TaskPriority
                                )
                              }
                              className="linear-input py-1.5 text-xs"
                            >
                              {PRIORITY_OPTIONS.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Estimated Hours */}
                          <div>
                            <label className="mb-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                              <Clock className="h-2.5 w-2.5" />
                              <span>Est. Hours</span>
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={1000}
                              step={0.5}
                              value={task.estimatedHours}
                              onChange={(e) =>
                                handleUpdatePreviewTask(
                                  index,
                                  "estimatedHours",
                                  Number(e.target.value)
                                )
                              }
                              className="linear-input py-1.5 font-mono text-xs"
                            />
                          </div>

                          {/* Suggested Assignee */}
                          <div>
                            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                              Assignee
                            </label>
                            <select
                              value={task.suggestedAssigneeId ?? ""}
                              onChange={(e) =>
                                handleUpdatePreviewTask(
                                  index,
                                  "suggestedAssigneeId",
                                  e.target.value || null
                                )
                              }
                              className="linear-input py-1.5 text-xs"
                            >
                              <option value="">Unassigned</option>
                              {members.map((member) => (
                                <option
                                  key={member.user.id}
                                  value={member.user.id}
                                >
                                  {member.user.name} ({member.role})
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Dependency */}
                          <div>
                            <label className="mb-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                              <Link2 className="h-2.5 w-2.5" />
                              <span>Depends On</span>
                            </label>
                            <select
                              value={
                                task.dependsOnIndex === null
                                  ? ""
                                  : String(task.dependsOnIndex)
                              }
                              onChange={(e) =>
                                handleUpdatePreviewTask(
                                  index,
                                  "dependsOnIndex",
                                  e.target.value === ""
                                    ? null
                                    : Number(e.target.value)
                                )
                              }
                              className="linear-input py-1.5 text-xs"
                            >
                              <option value="">None</option>
                              {previewTasks.map((candidate, candIdx) =>
                                candIdx === index ? null : (
                                  <option key={candIdx} value={candIdx}>
                                    #{candIdx + 1}: {candidate.title.slice(0, 32)}
                                  </option>
                                )
                              )}
                            </select>
                          </div>
                        </div>

                        {depTask && task.dependsOnIndex !== null && (
                          <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                            <Link2 className="h-3 w-3" />
                            <span>
                              Blocked by #{task.dependsOnIndex + 1}:{" "}
                              {depTask.title}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="subtab-radar"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-6"
          >
            {/* Scan Action Card */}
            <div className="linear-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  <Radar className="h-4 w-4 text-amber-500" />
                  <span>AI Burnout &amp; Bottleneck Radar</span>
                </h3>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Scans active tasks, estimated hours, high/urgent density,
                  overdue items, and blocked dependency chains across your team.
                </p>
              </div>

              <button
                type="button"
                disabled={isScanning}
                onClick={() => void handleScanBurnout()}
                className="relative inline-flex shrink-0 items-center gap-2 overflow-hidden rounded-lg bg-[#6366F1] px-4 py-2.5 text-xs font-medium text-white shadow-glow transition-all hover:bg-[#5558E6] disabled:opacity-60"
              >
                {isScanning && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/25 to-transparent"
                  />
                )}
                {isScanning ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Scanning Workspace Health...</span>
                  </>
                ) : (
                  <>
                    <Radar className="h-3.5 w-3.5" />
                    <span>Scan Workspace Health</span>
                  </>
                )}
              </button>
            </div>

            {/* Shimmer Skeleton while Scanning */}
            {isScanning && (
              <div className="grid gap-4 md:grid-cols-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="linear-card animate-pulse space-y-3 p-5"
                  >
                    <div className="h-4 w-40 rounded bg-zinc-200 dark:bg-zinc-800" />
                    <div className="h-14 w-full rounded bg-zinc-100 dark:bg-zinc-900" />
                    <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                  </div>
                ))}
              </div>
            )}

            {/* Empty Prompt before first scan */}
            {!isScanning && !radarReport && (
              <div className="linear-card flex flex-col items-center justify-center p-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/12 ring-1 ring-amber-500/35">
                  <ShieldAlert className="h-5 w-5 text-amber-500" />
                </div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  No health scan run yet
                </p>
                <p className="mt-1 max-w-md text-xs text-zinc-500 dark:text-zinc-400">
                  Click &ldquo;Scan Workspace Health&rdquo; to let Gemini detect
                  burnout risks, blocked chains, and 1-click reassignment
                  opportunities.
                </p>
              </div>
            )}

            {/* Burnout Radar Results */}
            {!isScanning && radarReport && (
              <div className="space-y-6">
                {/* Executive Summary Banner */}
                <div className="linear-card border-[#6366F1]/35 bg-[#6366F1]/[0.06] p-5">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6366F1] dark:text-indigo-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Executive Health Summary
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                      Scanned {formatRelativeTime(radarReport.generatedAt)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                    {radarReport.summary}
                  </p>
                </div>

                {/* Overloaded Members + Bottlenecks Grid */}
                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Overloaded Members */}
                  <div className="linear-card p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        <Flame className="h-4 w-4 text-orange-500" />
                        <span>Overloaded Team Members</span>
                      </h4>
                      <span className="font-mono text-xs text-zinc-400">
                        {radarReport.overloadedMembers.length}
                      </span>
                    </div>

                    {radarReport.overloadedMembers.length === 0 ? (
                      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs text-emerald-700 dark:text-emerald-300">
                        No overloaded members detected — workload looks healthy.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {radarReport.overloadedMembers.map((member) => {
                          const userObj = memberById.get(member.userId);
                          return (
                            <div
                              key={member.userId}
                              className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-[#27272A] dark:bg-[#09090B]/70"
                            >
                              <div className="mb-2 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  <Avatar
                                    name={member.name}
                                    avatarUrl={userObj?.avatarUrl}
                                    size="sm"
                                  />
                                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                    {member.name}
                                  </span>
                                </div>
                                <span
                                  className={cn(
                                    "rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase",
                                    RISK_STYLES[member.riskLevel]
                                  )}
                                >
                                  {member.riskLevel}
                                </span>
                              </div>

                              <div className="mb-2 flex flex-wrap gap-2 font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                                <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 dark:bg-zinc-800">
                                  {member.totalEstimatedHours}h active
                                </span>
                                <span className="rounded bg-orange-500/12 px-1.5 py-0.5 text-orange-600 dark:text-orange-300">
                                  {member.highUrgentCount} high/urgent
                                </span>
                                {member.overdueCount > 0 && (
                                  <span className="rounded bg-rose-500/12 px-1.5 py-0.5 text-rose-600 dark:text-rose-300">
                                    {member.overdueCount} overdue
                                  </span>
                                )}
                              </div>

                              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                {member.reason}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Dependency Bottlenecks */}
                  <div className="linear-card p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                        <span>Dependency Bottlenecks</span>
                      </h4>
                      <span className="font-mono text-xs text-zinc-400">
                        {radarReport.bottlenecks.length}
                      </span>
                    </div>

                    {radarReport.bottlenecks.length === 0 ? (
                      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs text-emerald-700 dark:text-emerald-300">
                        No critical dependency bottlenecks detected.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {radarReport.bottlenecks.map((item) => (
                          <div
                            key={item.taskId}
                            className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-[#27272A] dark:bg-[#09090B]/70"
                          >
                            <div className="mb-1.5 flex items-start justify-between gap-2">
                              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                {item.taskTitle}
                              </p>
                              <span
                                className={cn(
                                  "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase",
                                  RISK_STYLES[item.severity]
                                )}
                              >
                                {item.severity}
                              </span>
                            </div>
                            {item.blockedTaskCount > 0 && (
                              <span className="mb-2 inline-flex items-center gap-1 rounded bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                                <Link2 className="h-2.5 w-2.5" />
                                Blocks {item.blockedTaskCount} active task
                                {item.blockedTaskCount === 1 ? "" : "s"}
                              </span>
                            )}
                            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                              {item.reason}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 1-Click Smart Reassignment Suggestions */}
                <div className="linear-card p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h4 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        <Wand2 className="h-4 w-4 text-[#6366F1]" />
                        <span>1-Click Smart Reassignments</span>
                      </h4>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        Apply AI-recommended reassignments directly to your live
                        Kanban board.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-zinc-400">
                      {radarReport.suggestions.length}
                    </span>
                  </div>

                  {radarReport.suggestions.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-zinc-200 p-6 text-center text-xs text-zinc-500 dark:border-[#27272A] dark:text-zinc-400">
                      No task reassignments recommended right now.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {radarReport.suggestions.map((suggestion) => {
                        const fromUser = suggestion.fromUserId
                          ? memberById.get(suggestion.fromUserId)
                          : null;
                        const toUser = memberById.get(suggestion.toUserId);
                        const isApplying = applyingTaskIds.includes(
                          suggestion.taskId
                        );
                        const isApplied = appliedTaskIds.includes(
                          suggestion.taskId
                        );

                        return (
                          <div
                            key={suggestion.taskId}
                            className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-[#27272A] dark:bg-[#09090B]/70 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0 flex-1 space-y-2">
                              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                {suggestion.taskTitle}
                              </p>

                              {/* From -> To Visual Pill */}
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-zinc-700 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300">
                                  {fromUser ? (
                                    <>
                                      <Avatar
                                        name={fromUser.name}
                                        avatarUrl={fromUser.avatarUrl}
                                        size="xs"
                                      />
                                      <span>{fromUser.name}</span>
                                    </>
                                  ) : (
                                    <span className="font-mono text-[11px] text-zinc-400">
                                      Unassigned
                                    </span>
                                  )}
                                </span>

                                <ArrowRight className="h-3.5 w-3.5 text-[#6366F1]" />

                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6366F1]/40 bg-[#6366F1]/12 px-2.5 py-0.5 font-medium text-[#6366F1] dark:text-indigo-300">
                                  {toUser && (
                                    <Avatar
                                      name={toUser.name}
                                      avatarUrl={toUser.avatarUrl}
                                      size="xs"
                                    />
                                  )}
                                  <span>{toUser?.name ?? "Teammate"}</span>
                                </span>
                              </div>

                              <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                {suggestion.reason}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={isApplying || isApplied}
                              onClick={() =>
                                void handleApplyReassignment(
                                  suggestion.taskId,
                                  suggestion.taskTitle,
                                  suggestion.toUserId
                                )
                              }
                              className={cn(
                                "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-all",
                                isApplied
                                  ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                  : "bg-[#6366F1] text-white shadow-glow hover:bg-[#5558E6] disabled:opacity-60"
                              )}
                            >
                              {isApplying ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  <span>Applying...</span>
                                </>
                              ) : isApplied ? (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Applied</span>
                                </>
                              ) : (
                                <>
                                  <Wand2 className="h-3.5 w-3.5" />
                                  <span>Apply Reassignment</span>
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

