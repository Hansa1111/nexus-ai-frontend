"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Crown,
  Filter,
  Kanban,
  Loader2,
  Save,
  Search,
  Settings2,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/Badge";
import { EmptyStateGraphic } from "@/components/ui/EmptyStateGraphic";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import {
  cn,
  formatActionLabel,
  formatRelativeTime,
  formatShortId,
} from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { WorkspaceRole } from "@/types";

const ROLE_OPTIONS: WorkspaceRole[] = ["ADMIN", "MANAGER", "MEMBER"];

export function AdminControlView() {
  const currentUser = useAuthStore((state) => state.user);
  const {
    activeWorkspace,
    activeBoard,
    members,
    onlineUserIds,
    activityLogs,
    updateWorkspace,
    deleteWorkspace,
    updateMemberRole,
    removeMember,
    deleteColumn,
    deleteActivity,
    clearActivities,
  } = useWorkspaceStore();

  const [wsName, setWsName] = useState(activeWorkspace?.name ?? "");
  const [wsDescription, setWsDescription] = useState(
    activeWorkspace?.description ?? ""
  );
  const [isSavingWorkspace, setIsSavingWorkspace] = useState(false);
  const [confirmDeleteWorkspace, setConfirmDeleteWorkspace] = useState(false);
  const [isDeletingWorkspace, setIsDeletingWorkspace] = useState(false);

  const [updatingRoleIds, setUpdatingRoleIds] = useState<string[]>([]);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [deletingColumnId, setDeletingColumnId] = useState<string | null>(null);

  const [auditSearch, setAuditSearch] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState("ALL");
  const [confirmClearAudit, setConfirmClearAudit] = useState(false);
  const [isClearingAudit, setIsClearingAudit] = useState(false);
  const [deletingActivityIds, setDeletingActivityIds] = useState<string[]>([]);

  useEffect(() => {
    if (!confirmClearAudit) return;
    const timer = window.setTimeout(() => setConfirmClearAudit(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmClearAudit]);

  const activeWorkspaceId = activeWorkspace?.id;
  const activeWorkspaceName = activeWorkspace?.name ?? "";
  const activeWorkspaceDesc = activeWorkspace?.description ?? "";

  useEffect(() => {
    if (!activeWorkspaceId) return;
    setWsName(activeWorkspaceName);
    setWsDescription(activeWorkspaceDesc);
    setConfirmDeleteWorkspace(false);
  }, [activeWorkspaceId, activeWorkspaceName, activeWorkspaceDesc]);

  useEffect(() => {
    if (!confirmDeleteWorkspace) return;
    const timer = window.setTimeout(
      () => setConfirmDeleteWorkspace(false),
      6000
    );
    return () => window.clearTimeout(timer);
  }, [confirmDeleteWorkspace]);

  const onlineUserSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds]);

  const taskCountsByUser = useMemo(() => {
    const map = new Map<string, { total: number; active: number }>();
    for (const col of activeBoard?.columns ?? []) {
      const isDone = col.title.trim().toLowerCase() === "done";
      for (const task of col.tasks) {
        if (!task.assigneeId) continue;
        const curr = map.get(task.assigneeId) ?? { total: 0, active: 0 };
        curr.total += 1;
        if (!isDone) curr.active += 1;
        map.set(task.assigneeId, curr);
      }
    }
    return map;
  }, [activeBoard]);

  const adminCount = useMemo(
    () => members.filter((m) => m.role === "ADMIN").length,
    [members]
  );

  const uniqueActions = useMemo(() => {
    const set = new Set(activityLogs.map((log) => log.action));
    return Array.from(set).sort();
  }, [activityLogs]);

  const filteredLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return activityLogs.filter((log) => {
      if (auditActionFilter !== "ALL" && log.action !== auditActionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        log.user.name.toLowerCase().includes(q) ||
        log.entityTitle.toLowerCase().includes(q) ||
        formatActionLabel(log.action).toLowerCase().includes(q)
      );
    });
  }, [activityLogs, auditSearch, auditActionFilter]);

  if (!activeWorkspace) return null;

  const isDirty =
    wsName.trim() !== activeWorkspace.name ||
    (wsDescription.trim() || "") !== (activeWorkspace.description ?? "");

  const handleSaveWorkspace = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = wsName.trim();
    if (trimmedName.length < 2) {
      toast.error("Workspace name must be at least 2 characters.");
      return;
    }

    setIsSavingWorkspace(true);
    try {
      await updateWorkspace(activeWorkspace.id, {
        name: trimmedName,
        description: wsDescription.trim() || null,
      });
      toast.success("Workspace settings saved");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update workspace"
      );
    } finally {
      setIsSavingWorkspace(false);
    }
  };

  const handleRoleChange = async (
    memberId: string,
    memberName: string,
    nextRole: WorkspaceRole
  ) => {
    setUpdatingRoleIds((prev) => [...prev, memberId]);
    try {
      await updateMemberRole(activeWorkspace.id, memberId, nextRole);
      toast.success(`Updated ${memberName}'s role to ${nextRole}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update member role"
      );
    } finally {
      setUpdatingRoleIds((prev) => prev.filter((id) => id !== memberId));
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (confirmRemoveId !== memberId) {
      setConfirmRemoveId(memberId);
      return;
    }

    setRemovingMemberId(memberId);
    try {
      await removeMember(activeWorkspace.id, memberId);
      toast.success(`Removed ${memberName} from workspace`);
      setConfirmRemoveId(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to remove member"
      );
    } finally {
      setRemovingMemberId(null);
    }
  };

  const handleDeleteEmptyColumn = async (columnId: string, title: string) => {
    if (!activeBoard) return;
    setDeletingColumnId(columnId);
    try {
      await deleteColumn(activeBoard.id, columnId);
      toast.success(`Deleted empty column "${title}"`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete column"
      );
    } finally {
      setDeletingColumnId(null);
    }
  };

  const handleDeleteActivity = async (activityId: string) => {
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

  const handleClearAllActivities = async () => {
    if (!confirmClearAudit) {
      setConfirmClearAudit(true);
      return;
    }
    setIsClearingAudit(true);
    try {
      await clearActivities(activeWorkspace.id);
      setConfirmClearAudit(false);
      toast.success("Activity log cleared");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to clear activity log"
      );
    } finally {
      setIsClearingAudit(false);
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!confirmDeleteWorkspace) {
      setConfirmDeleteWorkspace(true);
      return;
    }

    const deletedName = activeWorkspace.name;
    setIsDeletingWorkspace(true);
    try {
      await deleteWorkspace(activeWorkspace.id);
      setConfirmDeleteWorkspace(false);
      toast.success(`Deleted workspace "${deletedName}"`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete workspace"
      );
    } finally {
      setIsDeletingWorkspace(false);
    }
  };

  const canDeleteWorkspace =
    activeWorkspace.role === "ADMIN" ||
    activeWorkspace.ownerId === currentUser?.id;

  const canManageActivities =
    activeWorkspace.role === "ADMIN" || activeWorkspace.role === "MANAGER";

  const onlineCount = members.filter((m) =>
    onlineUserSet.has(m.user.id)
  ).length;

  return (
    <StaggerContainer className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header Banner */}
      <StaggerItem>
      <div className="linear-card relative overflow-hidden px-5 py-4 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_90%_at_10%_50%,rgba(99,102,241,0.12)_0%,transparent_70%)]"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04]">
              <Shield className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                Admin Control Center
              </h2>
              <RoleBadge role="ADMIN" />
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 dark:border-white/[0.08] dark:bg-white/[0.03]">
              {formatShortId(activeWorkspace.id, "WS")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {onlineCount}/{members.length} online
            </span>
          </div>
        </div>
      </div>
      </StaggerItem>

      {/* Row 1: Workspace Settings + Workflow Columns */}
      <StaggerItem>
      <div className="grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleSaveWorkspace}
          className="linear-card p-5 lg:col-span-3"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-indigo-400" />
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Workspace Settings
              </h3>
            </div>
            <span className="font-mono text-[10px] text-zinc-500">
              {new Date(activeWorkspace.createdAt).toLocaleDateString(
                undefined,
                { month: "short", day: "numeric", year: "numeric" }
              )}
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="admin-ws-name"
                className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                Workspace Name
              </label>
              <input
                id="admin-ws-name"
                type="text"
                required
                maxLength={100}
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                className="linear-input"
              />
            </div>

            <div>
              <label
                htmlFor="admin-ws-desc"
                className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                Description
              </label>
              <textarea
                id="admin-ws-desc"
                rows={2}
                maxLength={500}
                value={wsDescription}
                onChange={(e) => setWsDescription(e.target.value)}
                placeholder="Workspace mission..."
                className="linear-input resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3.5 dark:border-white/[0.06]">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <Crown className="h-3.5 w-3.5 text-amber-400/90" />
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {activeWorkspace.owner?.name ?? "Owner"}
                  </span>
                </div>

                {canDeleteWorkspace && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isDeletingWorkspace}
                      onClick={() => void handleDeleteWorkspace()}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all disabled:opacity-50",
                        confirmDeleteWorkspace
                          ? "border-rose-500/45 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                          : "border-zinc-200 text-zinc-500 hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-400 dark:border-white/[0.08] dark:text-zinc-400"
                      )}
                    >
                      {isDeletingWorkspace ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {confirmDeleteWorkspace
                          ? "Confirm Delete?"
                          : "Delete Workspace"}
                      </span>
                    </button>

                    {confirmDeleteWorkspace && !isDeletingWorkspace && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteWorkspace(false)}
                        className="rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-200"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSavingWorkspace || isDeletingWorkspace || !isDirty}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3.5 py-2 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isSavingWorkspace ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </form>

        {/* Workflow Columns */}
        <div className="linear-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Kanban className="h-4 w-4 text-indigo-400" />
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Workflow Columns
              </h3>
            </div>
            <span className="rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-400">
              {activeBoard?.columns.length ?? 0}
            </span>
          </div>

          <div className="space-y-2">
            {(activeBoard?.columns ?? []).map((col) => {
              const isEmpty = col.tasks.length === 0;
              const isOnlyColumn = (activeBoard?.columns.length ?? 0) <= 1;
              const isDeleting = deletingColumnId === col.id;

              return (
                <div
                  key={col.id}
                  className="group flex items-center justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-2.5 text-xs transition-colors dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.1]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {col.title}
                    </span>
                    <span className="rounded-md border border-zinc-200/80 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-400">
                      {col.tasks.length}
                    </span>
                  </div>

                  {isEmpty && !isOnlyColumn ? (
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() =>
                        void handleDeleteEmptyColumn(col.id, col.title)
                      }
                      title="Delete empty column"
                      aria-label={`Delete ${col.title}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 opacity-40 transition-all hover:bg-rose-500/10 hover:text-rose-400 hover:opacity-100 group-hover:opacity-80 disabled:opacity-30"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] text-zinc-500">
                      {isOnlyColumn ? "Default" : "Active"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </StaggerItem>

      {/* Row 2: Team & Permissions */}
      <StaggerItem>
      <div className="linear-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 px-5 py-3.5 dark:border-white/[0.06]">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Team &amp; Permissions
            </h3>
          </div>
          <span className="font-mono text-[11px] text-zinc-500">
            {members.length} members · {adminCount} admin
            {adminCount === 1 ? "" : "s"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200/80 bg-zinc-50/70 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-zinc-500">
                <th className="px-5 py-3">Member</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Tasks</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
              {members.map((member) => {
                const isOnline = onlineUserSet.has(member.user.id);
                const isOwner = member.user.id === activeWorkspace.ownerId;
                const isSelf = member.user.id === currentUser?.id;
                const isLastAdmin =
                  member.role === "ADMIN" && adminCount <= 1;
                const counts = taskCountsByUser.get(member.user.id) ?? {
                  total: 0,
                  active: 0,
                };
                const isUpdatingRole = updatingRoleIds.includes(member.id);
                const isRemoving = removingMemberId === member.id;
                const canChangeRole = !isOwner && !isLastAdmin;
                const canRemove = !isOwner && !isLastAdmin;

                return (
                  <tr
                    key={member.id}
                    className="group transition-colors hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={member.user.name}
                          avatarUrl={member.user.avatarUrl}
                          size="sm"
                          isOnline={isOnline}
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-zinc-900 dark:text-zinc-100">
                              {member.user.name}
                            </span>
                            {isOwner && (
                              <span className="inline-flex items-center gap-0.5 rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-amber-400">
                                <Crown className="h-2.5 w-2.5" />
                                Owner
                              </span>
                            )}
                            {isSelf && (
                              <span className="rounded border border-zinc-200/80 bg-zinc-100 px-1.5 py-0.5 font-mono text-[9px] text-zinc-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-400">
                                You
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500">
                            {member.user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      {isOnline ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Online
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-zinc-100 px-2.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-white/[0.08] dark:bg-white/[0.04]">
                          <span className="h-1.5 w-1.5 rounded-full bg-zinc-500" />
                          Offline
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="font-medium text-zinc-900 dark:text-zinc-200">
                        {counts.active}
                      </span>{" "}
                      / {counts.total}
                    </td>

                    <td className="px-4 py-3.5">
                      {canChangeRole ? (
                        <div className="inline-flex items-center gap-1.5">
                          <select
                            aria-label={`Role for ${member.user.name}`}
                            value={member.role}
                            disabled={isUpdatingRole}
                            onChange={(e) =>
                              void handleRoleChange(
                                member.id,
                                member.user.name,
                                e.target.value as WorkspaceRole
                              )
                            }
                            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-800 transition-colors focus:border-indigo-400 focus:outline-none dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-200"
                          >
                            {ROLE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt} className="bg-[#08090E]">
                                {opt}
                              </option>
                            ))}
                          </select>
                          {isUpdatingRole && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                          )}
                        </div>
                      ) : (
                        <RoleBadge role={member.role} />
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      {canRemove ? (
                        <button
                          type="button"
                          disabled={isRemoving}
                          onClick={() =>
                            void handleRemoveMember(member.id, member.user.name)
                          }
                          title={
                            confirmRemoveId === member.id
                              ? "Click again to confirm removal"
                              : `Remove ${member.user.name}`
                          }
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-all disabled:opacity-40",
                            confirmRemoveId === member.id
                              ? "border-rose-500/50 bg-rose-500/20 text-rose-300"
                              : "border-transparent text-zinc-500 opacity-50 hover:border-rose-500/25 hover:bg-rose-500/10 hover:text-rose-400 hover:opacity-100 group-hover:opacity-80"
                          )}
                        >
                          {isRemoving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          {confirmRemoveId === member.id && (
                            <span>Confirm</span>
                          )}
                        </button>
                      ) : (
                        <span className="font-mono text-[10px] text-zinc-600">
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      </StaggerItem>

      {/* Row 3: Audit Log */}
      <StaggerItem>
      <div className="linear-card overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-zinc-200/80 px-5 py-3.5 dark:border-white/[0.06] sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Audit Log
            </h3>
            <span className="rounded-md border border-zinc-200/80 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-400">
              {filteredLogs.length}
            </span>
            {canManageActivities && activityLogs.length > 0 && (
              <button
                type="button"
                disabled={isClearingAudit}
                onClick={() => void handleClearAllActivities()}
                className={cn(
                  "ml-1 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all disabled:opacity-50",
                  confirmClearAudit
                    ? "border-rose-500/40 bg-rose-500/15 text-rose-400"
                    : "border-transparent text-zinc-400 hover:border-rose-500/20 hover:bg-rose-500/10 hover:text-rose-400"
                )}
              >
                {isClearingAudit && (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
                <span>{confirmClearAudit ? "Confirm Clear?" : "Clear All"}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search..."
                className="linear-input w-44 py-1.5 pl-9 text-xs sm:w-52"
              />
            </div>

            <div className="relative">
              <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <select
                value={auditActionFilter}
                onChange={(e) => setAuditActionFilter(e.target.value)}
                aria-label="Filter by action"
                className="linear-input w-40 py-1.5 pl-8 text-xs"
              >
                <option value="ALL" className="bg-[#08090E]">All Actions</option>
                {uniqueActions.map((action) => (
                  <option key={action} value={action} className="bg-[#08090E]">
                    {formatActionLabel(action)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="max-h-96 divide-y divide-zinc-100 overflow-y-auto dark:divide-white/[0.05]">
          {filteredLogs.length === 0 ? (
            <div className="p-6">
              <EmptyStateGraphic title="No matching events" compact />
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isDeleting = deletingActivityIds.includes(log.id);
              return (
                <div
                  key={log.id}
                  className="group flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs transition-colors hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      name={log.user.name}
                      avatarUrl={log.user.avatarUrl}
                      size="xs"
                    />
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                      {log.user.name}
                    </span>
                    <span className="rounded-md border border-zinc-200/80 bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300">
                      {formatActionLabel(log.action)}
                    </span>
                    <span className="truncate text-zinc-600 dark:text-zinc-400">
                      {log.entityTitle}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[10px] text-zinc-500">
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
            })
          )}
        </div>
      </div>
      </StaggerItem>
    </StaggerContainer>
  );
}

