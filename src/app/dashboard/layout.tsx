"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Sidebar } from "@/components/layout/Sidebar";
import { CreateWorkspaceModal } from "@/components/modals/CreateWorkspaceModal";
import { InviteMemberModal } from "@/components/modals/InviteMemberModal";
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
  const { hydrateFromCache, fetchWorkspaces } = useWorkspaceStore();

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

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FAFAFA] dark:bg-[#09090B]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onOpenCreateWorkspace={() => setCreateModalOpen(true)}
        onOpenInviteMember={() => setInviteModalOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          socketConnected={socketConnected}
          onOpenCreateWorkspace={() => setCreateModalOpen(true)}
          onOpenInviteMember={() => setInviteModalOpen(true)}
        />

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
