"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Sparkles, UserPlus, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { Sidebar } from "@/components/layout/Sidebar";
import { CreateWorkspaceModal } from "@/components/modals/CreateWorkspaceModal";
import { InviteMemberModal } from "@/components/modals/InviteMemberModal";
import { RoleBadge } from "@/components/ui/Badge";
import {
  connectSocket,
  disconnectSocket,
  joinWorkspaceRoom,
  leaveWorkspaceRoom,
  SOCKET_EVENTS,
} from "@/lib/socket";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { ActivityLog, Column, Task } from "@/types";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { token, isHydrated, fetchMe } = useAuthStore();
  const {
    activeWorkspace,
    activeBoard,
    activeTab,
    fetchWorkspaces,
    handleTaskCreated,
    handleTaskUpdated,
    handleTaskDeleted,
    handleColumnUpdated,
    handleBoardRefreshed,
    handleActivityCreated,
  } = useWorkspaceStore();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  const joinedWorkspaceRef = useRef<string | null>(null);

  // Protect /dashboard routes
  useEffect(() => {
    if (!isHydrated) return;
    if (!token) {
      router.replace("/login");
    }
  }, [isHydrated, token, router]);

  // Bootstrap user profile & workspaces once authenticated
  useEffect(() => {
    if (!isHydrated || !token) return;

    let cancelled = false;
    const bootstrap = async () => {
      const profile = await fetchMe();
      if (!profile || cancelled) return;
      try {
        await fetchWorkspaces();
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load workspaces"
          );
        }
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [isHydrated, token, fetchMe, fetchWorkspaces]);

  // Connect authenticated Socket.io client & wire real-time workspace listeners
  useEffect(() => {
    if (!isHydrated || !token) return;

    const socket = connectSocket(token);

    const onConnect = () => {
      setSocketConnected(true);
      const currentWsId = useWorkspaceStore.getState().activeWorkspace?.id;
      if (currentWsId) {
        joinWorkspaceRoom(currentWsId);
        joinedWorkspaceRef.current = currentWsId;
      }
    };

    const onDisconnect = () => setSocketConnected(false);

    const onTaskCreated = (payload: { boardId: string; task: Task }) =>
      handleTaskCreated(payload);
    const onTaskUpdated = (payload: {
      boardId: string;
      previousColumnId?: string;
      task: Task;
    }) => handleTaskUpdated(payload);
    const onTaskDeleted = (payload: {
      boardId: string;
      columnId: string;
      taskId: string;
    }) => handleTaskDeleted(payload);
    const onColumnUpdated = (payload: {
      action: string;
      boardId: string;
      column: Column;
    }) => handleColumnUpdated(payload);
    const onBoardRefreshed = (payload: { boardId: string }) =>
      handleBoardRefreshed(payload);
    const onActivityCreated = (activity: ActivityLog) =>
      handleActivityCreated(activity);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on(SOCKET_EVENTS.TASK_CREATED, onTaskCreated);
    socket.on(SOCKET_EVENTS.TASK_UPDATED, onTaskUpdated);
    socket.on(SOCKET_EVENTS.TASK_DELETED, onTaskDeleted);
    socket.on(SOCKET_EVENTS.COLUMN_UPDATED, onColumnUpdated);
    socket.on(SOCKET_EVENTS.BOARD_REFRESHED, onBoardRefreshed);
    socket.on(SOCKET_EVENTS.ACTIVITY_CREATED, onActivityCreated);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off(SOCKET_EVENTS.TASK_CREATED, onTaskCreated);
      socket.off(SOCKET_EVENTS.TASK_UPDATED, onTaskUpdated);
      socket.off(SOCKET_EVENTS.TASK_DELETED, onTaskDeleted);
      socket.off(SOCKET_EVENTS.COLUMN_UPDATED, onColumnUpdated);
      socket.off(SOCKET_EVENTS.BOARD_REFRESHED, onBoardRefreshed);
      socket.off(SOCKET_EVENTS.ACTIVITY_CREATED, onActivityCreated);
      disconnectSocket();
      joinedWorkspaceRef.current = null;
    };
  }, [
    isHydrated,
    token,
    handleTaskCreated,
    handleTaskUpdated,
    handleTaskDeleted,
    handleColumnUpdated,
    handleBoardRefreshed,
    handleActivityCreated,
  ]);

  // Switch Socket.io workspace room whenever activeWorkspace changes
  useEffect(() => {
    const nextWsId = activeWorkspace?.id ?? null;
    const prevWsId = joinedWorkspaceRef.current;

    if (prevWsId && prevWsId !== nextWsId) {
      leaveWorkspaceRoom(prevWsId);
    }

    if (nextWsId && nextWsId !== prevWsId && socketConnected) {
      joinWorkspaceRoom(nextWsId);
      joinedWorkspaceRef.current = nextWsId;
    }
  }, [activeWorkspace?.id, socketConnected]);

  if (!isHydrated || !token) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FAFAFA] dark:bg-[#09090B]">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40 shadow-glow">
          <Sparkles className="h-5 w-5 text-[#6366F1]" />
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6366F1]" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  const canInvite =
    activeWorkspace?.role === "ADMIN" || activeWorkspace?.role === "MANAGER";

  const tabTitles: Record<typeof activeTab, string> = {
    board: activeBoard?.title ?? "Kanban Board",
    "ai-copilot": "AI Co-Pilot",
    analytics: "Analytics & Activity",
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FAFAFA] dark:bg-[#09090B]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onOpenCreateWorkspace={() => setCreateModalOpen(true)}
        onOpenInviteMember={() => setInviteModalOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Command Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 bg-white/80 px-5 backdrop-blur-md dark:border-[#27272A] dark:bg-[#09090B]/85">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {activeWorkspace ? activeWorkspace.name : "Welcome to NexusAI"}
            </h1>
            {activeWorkspace && (
              <>
                <span className="text-zinc-300 dark:text-zinc-700">/</span>
                <span className="truncate text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {tabTitles[activeTab]}
                </span>
                <RoleBadge role={activeWorkspace.role} className="hidden sm:inline-flex" />
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {/* Live Socket Indicator */}
            <div
              title={
                socketConnected
                  ? "Connected to real-time workspace sync"
                  : "Real-time sync offline"
              }
              className="hidden items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[10px] text-zinc-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 md:inline-flex"
            >
              {socketConnected ? (
                <>
                  <Wifi className="h-3 w-3 text-emerald-500" />
                  <span>Live</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 text-zinc-400" />
                  <span>Syncing</span>
                </>
              )}
            </div>

            {canInvite && (
              <button
                type="button"
                onClick={() => setInviteModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#6366F1]" />
                <span className="hidden sm:inline">Invite</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3 py-1.5 text-xs font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Workspace</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="min-h-0 flex-1 overflow-auto p-5 sm:p-6">
          {children}
        </main>
      </div>

      <CreateWorkspaceModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
      <InviteMemberModal
        open={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
      />
    </div>
  );
}

