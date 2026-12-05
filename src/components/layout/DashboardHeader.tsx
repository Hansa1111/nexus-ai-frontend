"use client";

import { Plus, UserPlus, Wifi, WifiOff } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/Badge";
import { useAuthStore } from "@/store/useAuthStore";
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
  const user = useAuthStore((state) => state.user);
  const { activeWorkspace, activeBoard, members, onlineUserIds, activeTab } =
    useWorkspaceStore();

  const canInvite =
    activeWorkspace?.role === "ADMIN" || activeWorkspace?.role === "MANAGER";

  const onlineUserSet = new Set(onlineUserIds);
  const onlineMembers = members.filter((m) => onlineUserSet.has(m.user.id));

  const tabTitles: Record<DashboardTab, string> = {
    "admin-control": "Admin Control Center",
    "manager-hub": "Sprint & Workload Hub",
    "member-focus": "My Focus Hub",
    board: activeBoard?.title ?? "Kanban Board",
    "ai-copilot": "AI Co-Pilot",
    analytics: "Analytics & Activity",
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 bg-white/80 px-5 backdrop-blur-md dark:border-[#27272A] dark:bg-[#09090B]/85">
      {/* Left: Workspace + Active View Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <h1 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {activeWorkspace ? activeWorkspace.name : "Welcome to NexusAI"}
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

      {/* Right: Online Presence, Live Status, User Role Pill, Quick Actions */}
      <div className="flex items-center gap-2.5">
        {activeWorkspace && (
          <button
            type="button"
            onClick={onOpenInviteMember}
            title="View workspace team & online presence"
            className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 py-1 pl-2 pr-2.5 transition-colors hover:bg-emerald-500/15 md:inline-flex"
          >
            {onlineMembers.length > 0 && (
              <div className="flex -space-x-1.5">
                {onlineMembers.slice(0, 4).map((member) => (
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
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
              <span>{onlineMembers.length} online</span>
            </span>
          </button>
        )}

        {/* Live Socket Pill */}
        <div
          title={
            socketConnected
              ? "Connected to real-time workspace sync"
              : "Real-time sync connecting"
          }
          className="hidden items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[10px] text-zinc-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 xl:inline-flex"
        >
          {socketConnected ? (
            <>
              <Wifi className="h-3 w-3 text-[#10B981]" />
              <span>Live</span>
            </>
          ) : (
            <>
              <WifiOff className="h-3 w-3 text-zinc-400" />
              <span>Syncing</span>
            </>
          )}
        </div>

        {/* User + Distinct Role Pill */}
        {user && activeWorkspace && (
          <div className="hidden items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50/80 py-1 pl-1.5 pr-2.5 dark:border-[#27272A] dark:bg-[#18181B] sm:inline-flex">
            <Avatar name={user.name} avatarUrl={user.avatarUrl} size="xs" isOnline={socketConnected} />
            <span className="max-w-[100px] truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
              {user.name.split(" ")[0]}
            </span>
            <RoleBadge role={activeWorkspace.role} />
          </div>
        )}

        {canInvite && (
          <button
            type="button"
            onClick={onOpenInviteMember}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#6366F1]" />
            <span className="hidden sm:inline">
              {activeWorkspace?.role === "ADMIN" ? "Team & Invite" : "Invite"}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenCreateWorkspace}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3 py-1.5 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New Workspace</span>
        </button>
      </div>
    </header>
  );
}

