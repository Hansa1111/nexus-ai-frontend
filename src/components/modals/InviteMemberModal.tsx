"use client";

import { FormEvent, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Mail, ShieldCheck, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { WorkspaceRole } from "@/types";

interface InviteMemberModalProps {
  open: boolean;
  onClose: () => void;
}

export function InviteMemberModal({ open, onClose }: InviteMemberModalProps) {
  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const inviteMember = useWorkspaceStore((state) => state.inviteMember);

  const isAdmin = activeWorkspace?.role === "ADMIN";
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WorkspaceRole>("MEMBER");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    if (!activeWorkspace) return;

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
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to invite member"
      );
    } finally {
      setIsSubmitting(false);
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
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-member-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="glass-panel relative z-10 w-full max-w-md rounded-2xl p-6 shadow-card"
          >
            <div className="mb-5 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40">
                  <UserPlus className="h-4 w-4 text-[#6366F1]" />
                </div>
                <div>
                  <h2
                    id="invite-member-title"
                    className="text-base font-semibold text-zinc-900 dark:text-zinc-50"
                  >
                    Invite Team Member
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Add an existing NexusAI user to{" "}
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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="invite-email"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  User Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                  <input
                    id="invite-email"
                    type="email"
                    autoFocus
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="teammate@company.com"
                    className="linear-input pl-10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="invite-role"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Workspace Role
                </label>
                <div className="relative">
                  <ShieldCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                  <select
                    id="invite-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as WorkspaceRole)}
                    disabled={!isAdmin}
                    className="linear-input pl-10 disabled:cursor-not-allowed disabled:opacity-75"
                  >
                    <option value="MEMBER">MEMBER — Create & manage tasks</option>
                    {isAdmin && (
                      <>
                        <option value="MANAGER">
                          MANAGER — Manage columns, tasks & members
                        </option>
                        <option value="ADMIN">
                          ADMIN — Full workspace & role control
                        </option>
                      </>
                    )}
                  </select>
                </div>
                {!isAdmin && (
                  <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    Managers can invite users with the{" "}
                    <span className="font-mono">MEMBER</span> role.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-[#27272A] dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6] disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Send Invite</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

