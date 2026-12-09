"use client";

import { Plus, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { GlowButton } from "@/components/ui/GlowButton";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { DashboardTab } from "@/types";

interface DashboardHeaderProps {
  socketConnected: boolean;
  onOpenCreateWorkspace: () => void;
  onOpenInviteMember: () => void;
}

export function DashboardHeader({
  socketConnected,
  onOpenCreateWorkspace,
  onOpenInviteMember,
}: DashboardHeaderProps) {
  const { activeWorkspace, activeBoard, members, onlineUserIds, activeTab } =
    useWorkspaceStore();

  const canInvite =
    activeWorkspace?.role === "ADMIN" || activeWorkspace?.role === "MANAGER";

  const onlineUserSet = new Set(onlineUserIds);
  const onlineMembers = members.filter((m) => onlineUserSet.has(m.user.id));

  const tabTitles: Record<DashboardTab, string> = {
    "admin-control": "Admin Control Center",
    "manager-hub": "Sprint & Workload",
    "member-focus": "My Focus",
    board: activeBoard?.title ?? "Kanban Board",
    "ai-copilot": "AI Co-Pilot",
    analytics: "Analytics & Activity",
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200/80 bg-white/80 px-5 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#05060A]/85">
      {/* Left: Workspace + Active View Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <h1 className="truncate text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          {activeWorkspace ? activeWorkspace.name : "NexusAI"}
        </h1>
        {activeWorkspace && (
          <>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <span className="truncate text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {tabTitles[activeTab]}
            </span>
          </>
        )}
      </div>

      {/* Right: Consolidated Minimal Presence Cluster + Primary Actions */}
      <div className="flex items-center gap-2">
        {activeWorkspace && (
          <button
            type="button"
            onClick={onOpenInviteMember}
            title={
              socketConnected
                ? `${onlineMembers.length} online · Live sync active`
                : "Connecting live sync..."
            }
            className="hidden items-center gap-2 rounded-full border border-zinc-200/80 bg-zinc-50 py-1 pl-2 pr-2.5 transition-colors hover:border-zinc-300 hover:bg-zinc-100 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/[0.14] dark:hover:bg-white/[0.06] md:inline-flex"
          >
            {onlineMembers.length > 0 && (
              <div className="flex -space-x-1.5">
                {onlineMembers.slice(0, 3).map((member) => (
                  <Avatar
                    key={member.id}
                    name={member.user.name}
                    avatarUrl={member.user.avatarUrl}
                    size="xs"
                    isOnline
                  />
                ))}
              </div>
            )}
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
              <span
                className={
                  socketConnected
                    ? "h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                    : "h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-400"
                }
              />
              <span>
                {socketConnected ? `${onlineMembers.length} online` : "Syncing"}
              </span>
            </span>
          </button>
        )}

        {canInvite && (
          <GlowButton
            type="button"
            variant="secondary"
            onClick={onOpenInviteMember}
            className="gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
          >
            <UserPlus className="h-3.5 w-3.5 text-indigo-400" />
            <span className="hidden sm:inline">
              {activeWorkspace?.role === "ADMIN" ? "Team & Invite" : "Invite"}
            </span>
          </GlowButton>
        )}

        <GlowButton
          type="button"
          variant="primary"
          onClick={onOpenCreateWorkspace}
          className="gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New Workspace</span>
        </GlowButton>
      </div>
    </header>
  );
}
