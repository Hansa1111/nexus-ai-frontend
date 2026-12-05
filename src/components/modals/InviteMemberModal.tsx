"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Crown,
  Loader2,
  Mail,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/Badge";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { WorkspaceRole } from "@/types";

interface InviteMemberModalProps {
  open: boolean;
  onClose: () => void;
}

const ROLE_OPTIONS: WorkspaceRole[] = ["ADMIN", "MANAGER", "MEMBER"];

export function InviteMemberModal({ open, onClose }: InviteMemberModalProps) {
  const currentUser = useAuthStore((state) => state.user);
  const {
    activeWorkspace,
    members,
    onlineUserIds,
    inviteMember,
    updateMemberRole,
  } = useWorkspaceStore();

  const isAdmin = activeWorkspace?.role === "ADMIN";
  const canInvite =
    activeWorkspace?.role === "ADMIN" || activeWorkspace?.role === "MANAGER";

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WorkspaceRole>("MEMBER");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatingMemberIds, setUpdatingMemberIds] = useState<string[]>([]);

  const onlineUserSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds]);

  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => {
      const aOnline = onlineUserSet.has(a.user.id) ? 1 : 0;
      const bOnline = onlineUserSet.has(b.user.id) ? 1 : 0;
      if (aOnline !== bOnline) return bOnline - aOnline;
      return a.user.name.localeCompare(b.user.name);
    });
  }, [members, onlineUserSet]);

  const onlineCount = useMemo(
    () => members.filter((m) => onlineUserSet.has(m.user.id)).length,
    [members, onlineUserSet]
  );

  useEffect(() => {
    if (!open) return;
    if (!isAdmin) {
      setRole("MEMBER");
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isAdmin, onClose]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeWorkspace || !canInvite) return;

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error("Please enter a valid user email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const member = await inviteMember(activeWorkspace.id, {
        email: trimmedEmail,
        role: isAdmin ? role : "MEMBER",
      });
      toast.success(`Added ${member.user.name} as ${member.role}.`);
      setEmail("");
      setRole("MEMBER");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to invite member"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRoleChange = async (
    memberId: string,
    memberName: string,
    nextRole: WorkspaceRole
  ) => {
    if (!activeWorkspace || !isAdmin) return;

    setUpdatingMemberIds((prev) => [...prev, memberId]);
    try {
      await updateMemberRole(activeWorkspace.id, memberId, nextRole);
      toast.success(`Updated ${memberName}'s role to ${nextRole}.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update member role"
      );
    } finally {
      setUpdatingMemberIds((prev) => prev.filter((id) => id !== memberId));
    }
  };

  return (
    <AnimatePresence>
      {open && activeWorkspace && (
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
            aria-labelledby="invite-member-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="glass-panel relative z-10 max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 shadow-card"
          >
            {/* Header */}
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40">
                  <Users className="h-4 w-4 text-[#6366F1]" />
                </div>
                <div>
                  <h2
                    id="invite-member-title"
                    className="text-base font-semibold text-zinc-900 dark:text-zinc-50"
                  >
                    Team &amp; Permissions
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Manage members and live presence in{" "}
                    <span className="font-medium text-zinc-700 dark:text-zinc-200">
                      {activeWorkspace.name}
                    </span>
                    .
                  </p>
                </div>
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

            {/* Invite Member Form (ADMIN & MANAGER) */}
            {canInvite && (
              <form
                onSubmit={handleSubmit}
                className="mb-6 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-[#27272A] dark:bg-[#09090B]/60"
              >
                <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  <UserPlus className="h-3.5 w-3.5 text-[#6366F1]" />
                  <span>Invite Member by Email</span>
                </div>

                <div className="space-y-3">
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                    <input
                      id="invite-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="teammate@company.com"
                      className="linear-input pl-11"
                    />
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <ShieldCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                      <select
                        id="invite-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as WorkspaceRole)}
                        disabled={!isAdmin}
                        className="linear-input pl-11 disabled:cursor-not-allowed disabled:opacity-75"
                      >
                        <option value="MEMBER">MEMBER</option>
                        {isAdmin && (
                          <>
                            <option value="MANAGER">MANAGER</option>
                            <option value="ADMIN">ADMIN</option>
                          </>
                        )}
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6] disabled:opacity-60"
                    >
                      {isSubmitting && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>Add Member</span>
                    </button>
                  </div>

                  {!isAdmin && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Managers can invite users with the{" "}
                      <span className="font-mono">MEMBER</span> role.
                    </p>
                  )}
                </div>
              </form>
            )}

            {/* Members Directory + Online Presence + Admin Role Management */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Workspace Members ({members.length})
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] shadow-[0_0_6px_rgba(16,185,129,0.85)]" />
                  {onlineCount} online
                </span>
              </div>

              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {sortedMembers.map((member) => {
                  const isOnline = onlineUserSet.has(member.user.id);
                  const isOwner = member.user.id === activeWorkspace.ownerId;
                  const isSelf = member.user.id === currentUser?.id;
                  const isUpdating = updatingMemberIds.includes(member.id);
                  const canEditRole = isAdmin && !isOwner;

                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-white/80 px-3.5 py-2.5 dark:border-[#27272A] dark:bg-[#18181B]/90"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          name={member.user.name}
                          avatarUrl={member.user.avatarUrl}
                          size="sm"
                          isOnline={isOnline}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {member.user.name}
                            </p>
                            {isOwner && (
                              <span
                                title="Workspace Owner"
                                className="inline-flex items-center gap-0.5 rounded bg-amber-500/12 px-1 py-0.5 font-mono text-[9px] text-amber-600 dark:text-amber-300"
                              >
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
                          <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                            <span className="truncate">{member.user.email}</span>
                            {isOnline && (
                              <span className="shrink-0 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                                · Online
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {canEditRole ? (
                          <div className="relative flex items-center">
                            {isUpdating && (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin text-[#6366F1]" />
                            )}
                            <select
                              aria-label={`Change role for ${member.user.name}`}
                              value={member.role}
                              disabled={isUpdating}
                              onChange={(e) =>
                                void handleRoleChange(
                                  member.id,
                                  member.user.name,
                                  e.target.value as WorkspaceRole
                                )
                              }
                              className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-[11px] font-medium text-zinc-800 transition-colors focus:border-[#6366F1] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 disabled:opacity-60 dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-200"
                            >
                              {ROLE_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <RoleBadge role={member.role} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-zinc-200/80 pt-4 dark:border-[#27272A]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-zinc-200 px-3.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-[#27272A] dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
