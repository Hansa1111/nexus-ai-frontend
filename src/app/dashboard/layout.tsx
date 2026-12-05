"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Sparkles, UserPlus, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { Sidebar } from "@/components/layout/Sidebar";
import { CreateWorkspaceModal } from "@/components/modals/CreateWorkspaceModal";
import { InviteMemberModal } from "@/components/modals/InviteMemberModal";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/Badge";
import { useWorkspaceSocket } from "@/hooks/useWorkspaceSocket";
import { hasStoredAuthToken, useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

// Prevent React StrictMode double-mount from firing duplicate bootstrap requests
let lastBootstrappedToken: string | null = null;
let lastBootstrappedAt = 0;
const BOOTSTRAP_DEDUPE_WINDOW_MS = 2_000;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const {
    token,
    isAuthenticated,
    isHydrated,
    setHydrated,
    setLoading,
    fetchMe,
  } = useAuthStore();
  const {
    activeWorkspace,
    activeBoard,
    members,
    onlineUserIds,
    activeTab,
    hydrateFromCache,
    fetchWorkspaces,
  } = useWorkspaceStore();

  const { isConnected: socketConnected } = useWorkspaceSocket();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Guarantee hydration completes on client mount & warm /login route for instant sign-out
  useEffect(() => {
    if (!isHydrated) {
      setHydrated(true);
    }
    router.prefetch("/login");
  }, [isHydrated, setHydrated, router]);

  // Protect /dashboard routes — never hang if unauthenticated or token is missing
  useEffect(() => {
    if (!isHydrated) return;

    const hasSession = Boolean(token) && isAuthenticated && hasStoredAuthToken();
    if (!hasSession) {
      lastBootstrappedToken = null;
      setLoading(false);
      router.replace("/login");

      // Fallback hard navigation if Next.js client transition is interrupted during unmount
      const fallbackTimer = window.setTimeout(() => {
        if (window.location.pathname.startsWith("/dashboard")) {
          window.location.replace("/login");
        }
      }, 250);

      return () => window.clearTimeout(fallbackTimer);
    }
    return undefined;
  }, [isHydrated, token, isAuthenticated, setLoading, router]);

  // Instant 0ms cache hydration + parallel background revalidation (deduplicated across StrictMode)
  useEffect(() => {
    if (!isHydrated || !token || !isAuthenticated) return;

    const hasCachedBoard = hydrateFromCache();

    const now = Date.now();
    if (
      lastBootstrappedToken === token &&
      now - lastBootstrappedAt < BOOTSTRAP_DEDUPE_WINDOW_MS
    ) {
      return;
    }
    lastBootstrappedToken = token;
    lastBootstrappedAt = now;

    let cancelled = false;
    const bootstrap = async () => {
      const [, workspacesResult] = await Promise.allSettled([
        fetchMe(),
        fetchWorkspaces({ silent: hasCachedBoard }),
      ]);

      if (
        !cancelled &&
        workspacesResult.status === "rejected" &&
        !hasCachedBoard
      ) {
        toast.error(
          workspacesResult.reason instanceof Error
            ? workspacesResult.reason.message
            : "Failed to load workspaces"
        );
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [
    isHydrated,
    token,
    isAuthenticated,
    hydrateFromCache,
    fetchMe,
    fetchWorkspaces,
  ]);

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FAFAFA] dark:bg-[#09090B]">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40 shadow-glow">
          <Sparkles className="h-5 w-5 text-[#6366F1]" />
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6366F1]" />
          <span>Loading session...</span>
        </div>
      </div>
    );
  }

  if (!token || !isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FAFAFA] dark:bg-[#09090B]">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40 shadow-glow">
          <Sparkles className="h-5 w-5 text-[#6366F1]" />
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6366F1]" />
          <span>Redirecting to sign in...</span>
        </div>
      </div>
    );
  }

  const canInvite =
    activeWorkspace?.role === "ADMIN" || activeWorkspace?.role === "MANAGER";

  const onlineUserSet = new Set(onlineUserIds);
  const onlineMembers = members.filter((m) => onlineUserSet.has(m.user.id));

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
                <RoleBadge
                  role={activeWorkspace.role}
                  className="hidden sm:inline-flex"
                />
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {/* Online Presence Avatars + Counter Badge */}
            {activeWorkspace && (
              <button
                type="button"
                onClick={() => setInviteModalOpen(true)}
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

            {/* Live Socket Indicator */}
            <div
              title={
                socketConnected
                  ? "Connected to real-time workspace sync"
                  : "Real-time sync connecting"
              }
              className="hidden items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[10px] text-zinc-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 lg:inline-flex"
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

            {canInvite && (
              <button
                type="button"
                onClick={() => setInviteModalOpen(true)}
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
