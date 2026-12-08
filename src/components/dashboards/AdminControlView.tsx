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
    updateMemberRole,
    removeMember,
    deleteColumn,
  } = useWorkspaceStore();

  const [wsName, setWsName] = useState(activeWorkspace?.name ?? "");
  const [wsDescription, setWsDescription] = useState(
    activeWorkspace?.description ?? ""
  );
  const [isSavingWorkspace, setIsSavingWorkspace] = useState(false);

  const [updatingRoleIds, setUpdatingRoleIds] = useState<string[]>([]);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [deletingColumnId, setDeletingColumnId] = useState<string | null>(null);

  const [auditSearch, setAuditSearch] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState("ALL");

  const activeWorkspaceId = activeWorkspace?.id;
  const activeWorkspaceName = activeWorkspace?.name ?? "";
  const activeWorkspaceDesc = activeWorkspace?.description ?? "";

  useEffect(() => {
    if (!activeWorkspaceId) return;
    setWsName(activeWorkspaceName);
    setWsDescription(activeWorkspaceDesc);
  }, [activeWorkspaceId, activeWorkspaceName, activeWorkspaceDesc]);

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

  const onlineCount = members.filter((m) =>
    onlineUserSet.has(m.user.id)
  ).length;

  return (
    <StaggerContainer className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header Banner */}
      <StaggerItem>
      <div className="linear-card relative overflow-hidden p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-radial-indigo opacity-75"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 ring-1 ring-violet-500/40 shadow-glow">
              <Shield className="h-5 w-5 text-violet-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  Admin Control Center
                </h2>
                <RoleBadge role="ADMIN" />
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Governance, RBAC access controls, workflow columns, and security
                audit logs for{" "}
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {activeWorkspace.name}
                </span>
                .
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs text-zinc-500 dark:text-zinc-400">
            <span className="rounded-lg border border-zinc-200 bg-white/80 px-2.5 py-1 dark:border-[#27272A] dark:bg-[#09090B]/70">
              ID: {formatShortId(activeWorkspace.id, "WS")}
            </span>
            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-600 dark:text-emerald-300">
              {onlineCount}/{members.length} online
            </span>
          </div>
        </div>
      </div>
      </StaggerItem>

      {/* Row 1: Workspace Governance + Workflow Columns Governance */}
      <StaggerItem>
      <div className="grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleSaveWorkspace}
          className="linear-card p-5 lg:col-span-3"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-[#6366F1]" />
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Workspace Governance
              </h3>
            </div>
            <span className="font-mono text-[10px] text-zinc-400">
              Created{" "}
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
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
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
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Description
              </label>
              <textarea
                id="admin-ws-desc"
                rows={2}
                maxLength={500}
                value={wsDescription}
                onChange={(e) => setWsDescription(e.target.value)}
                placeholder="Describe this workspace's scope and mission..."
                className="linear-input resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3.5 dark:border-[#27272A]">
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <Crown className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  Owner:{" "}
                  <strong className="font-medium text-zinc-800 dark:text-zinc-200">
                    {activeWorkspace.owner?.name ?? "Workspace Owner"}
                  </strong>
                </span>
              </div>

              <button
                type="submit"
                disabled={isSavingWorkspace || !isDirty}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3.5 py-2 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingWorkspace ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>Save Workspace</span>
              </button>
            </div>
          </div>
        </form>

        {/* Board Columns Governance */}
        <div className="linear-card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Kanban className="h-4 w-4 text-[#6366F1]" />
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Board Columns
              </h3>
            </div>
            <span className="font-mono text-[10px] text-zinc-400">
              {activeBoard?.columns.length ?? 0} columns
            </span>
          </div>
          <p className="mb-3 text-xs text-zinc-500 dark:text-zinc-400">
            Empty columns can be safely removed by an Admin.
          </p>

          <div className="space-y-2">
            {(activeBoard?.columns ?? []).map((col) => {
              const isEmpty = col.tasks.length === 0;
              const isOnlyColumn = (activeBoard?.columns.length ?? 0) <= 1;
              const isDeleting = deletingColumnId === col.id;

              return (
                <div
                  key={col.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 text-xs dark:border-[#27272A] dark:bg-[#09090B]/60"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {col.title}
                    </span>
                    <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                      {col.tasks.length} tasks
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
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-rose-500 transition-colors hover:bg-rose-500/10 disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Trash2 className="h-3 w-3" />
                      )}
                      <span>Delete</span>
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] text-zinc-400">
                      {isOnlyColumn ? "Required" : "In use"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </StaggerItem>

      {/* Row 2: Team & RBAC Matrix Table */}
      <StaggerItem>
      <div className="linear-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-[#27272A]">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#6366F1]" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Team &amp; RBAC Matrix
            </h3>
          </div>
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            {members.length} member{members.length === 1 ? "" : "s"} ·{" "}
            {adminCount} admin{adminCount === 1 ? "" : "s"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200/80 bg-zinc-50/70 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:border-[#27272A] dark:bg-[#09090B]/60 dark:text-zinc-400">
                <th className="px-5 py-3">Member</th>
                <th className="px-4 py-3">Presence</th>
                <th className="px-4 py-3">Assigned Tasks</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-[#27272A]/80">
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
                    className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-900/35"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={member.user.name}
                          avatarUrl={member.user.avatarUrl}
                          size="sm"
                          isOnline={isOnline}
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {member.user.name}
                            </span>
                            {isOwner && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/12 px-1 py-0.5 font-mono text-[9px] text-amber-600 dark:text-amber-300">
                                <Crown className="h-2.5 w-2.5" />
                                Owner
                              </span>
                            )}
                            {isSelf && (
                              <span className="rounded bg-zinc-200/80 px-1 py-0.5 font-mono text-[9px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                                You
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {member.user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {isOnline ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] shadow-[0_0_6px_rgba(16,185,129,0.9)]" />
                          Online
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-[#27272A] dark:bg-zinc-900 dark:text-zinc-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600" />
                          Offline
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {counts.active}
                      </span>{" "}
                      active{" "}
                      <span className="text-zinc-400">({counts.total} total)</span>
                    </td>

                    <td className="px-4 py-3">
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
                            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-800 transition-colors focus:border-[#6366F1] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-200"
                          >
                            {ROLE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          {isUpdatingRole && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6366F1]" />
                          )}
                        </div>
                      ) : (
                        <RoleBadge role={member.role} />
                      )}
                    </td>

                    <td className="px-5 py-3 text-right">
                      {canRemove ? (
                        <button
                          type="button"
                          disabled={isRemoving}
                          onClick={() =>
                            void handleRemoveMember(member.id, member.user.name)
                          }
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50",
                            confirmRemoveId === member.id
                              ? "border-rose-500 bg-rose-500 text-white hover:bg-rose-600"
                              : "border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                          )}
                        >
                          {isRemoving ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                          <span>
                            {confirmRemoveId === member.id
                              ? "Confirm?"
                              : "Remove"}
                          </span>
                        </button>
                      ) : (
                        <span className="font-mono text-[10px] text-zinc-400">
                          Protected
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

      {/* Row 3: Security & Full Audit Trail */}
      <StaggerItem>
      <div className="linear-card overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-zinc-200 px-5 py-4 dark:border-[#27272A] sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#6366F1]" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Security &amp; Full Audit Trail
            </h3>
            <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              {filteredLogs.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search actor or entity..."
                className="linear-input w-48 py-1.5 pl-9 text-xs sm:w-56"
              />
            </div>

            <div className="relative">
              <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <select
                value={auditActionFilter}
                onChange={(e) => setAuditActionFilter(e.target.value)}
                aria-label="Filter by action"
                className="linear-input w-44 py-1.5 pl-8 text-xs"
              >
                <option value="ALL">All Actions</option>
                {uniqueActions.map((action) => (
                  <option key={action} value={action}>
                    {formatActionLabel(action)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-zinc-100 dark:divide-[#27272A]/80">
          {filteredLogs.length === 0 ? (
            <div className="p-6">
              <EmptyStateGraphic
                title="No matching audit entries"
                subtitle="Adjust your search query or action filter to view workspace history."
              />
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs hover:bg-zinc-50/70 dark:hover:bg-zinc-900/35"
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
                  <span className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-[#27272A] dark:bg-zinc-900 dark:text-zinc-300">
                    {formatActionLabel(log.action)}
                  </span>
                  <span className="truncate text-zinc-600 dark:text-zinc-400">
                    {log.entityTitle}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                  {formatRelativeTime(log.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
      </StaggerItem>
    </StaggerContainer>
  );
}

