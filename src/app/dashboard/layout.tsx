"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Sidebar } from "@/components/layout/Sidebar";
import { CreateWorkspaceModal } from "@/components/modals/CreateWorkspaceModal";
import { InviteMemberModal } from "@/components/modals/InviteMemberModal";
import { useWorkspaceSocket } from "@/hooks/useWorkspaceSocket";
import { getStoredAuthToken, useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

// Prevent React StrictMode double-mount from firing duplicate workspace bootstrap requests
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
    user,
    token,
    isAuthenticated,
    clearAuthState,
    fetchMe,
  } = useAuthStore();
  const { hydrateFromCache, fetchWorkspaces } = useWorkspaceStore();

  const [hasMounted, setHasMounted] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Strict client-side session check: MUST have non-empty sessionStorage token AND verified user in memory
  const storedToken = hasMounted ? getStoredAuthToken() : null;
  const canRenderDashboard = Boolean(
    hasMounted && storedToken && token && user && isAuthenticated
  );

  // Only connect Socket.io when strictly authenticated with verified user
  const { isConnected: socketConnected } = useWorkspaceSocket();

  // Warm /login & / routes for instant navigation and enforce token on back/bfcache
  useEffect(() => {
    setHasMounted(true);
    router.prefetch("/login");
    router.prefetch("/");

    const enforceStoredToken = () => {
      if (!getStoredAuthToken()) {
        lastBootstrappedToken = null;
        clearAuthState();
        router.replace("/login");
      }
    };

    window.addEventListener("pageshow", enforceStoredToken);
    return () => {
      window.removeEventListener("pageshow", enforceStoredToken);
    };
  }, [router, clearAuthState]);

  // Strict auth verification on mount:
  // 1) Missing token in sessionStorage -> clear auth state, redirect to /login immediately
  // 2) Token exists + user already in memory (post-login) -> verify /api/auth/me in background, kick out if 401/403/fails
  // 3) Token exists + user null in memory (hard reload) -> wait for /api/auth/me before rendering dashboard
  useEffect(() => {
    if (!hasMounted) return;

    const sessionToken = getStoredAuthToken();
    if (!sessionToken) {
      lastBootstrappedToken = null;
      clearAuthState();
      router.replace("/login");
      return;
    }

    let cancelled = false;

    const verifySession = async () => {
      const verifiedUser = await fetchMe();
      if (cancelled) return;

      if (!verifiedUser || !getStoredAuthToken()) {
        lastBootstrappedToken = null;
        clearAuthState();
        router.replace("/login");
      }
    };

    void verifySession();

    return () => {
      cancelled = true;
    };
  }, [hasMounted, clearAuthState, fetchMe, router]);

  // Redirect immediately whenever auth state is cleared (e.g., 401 interceptor or Sign Out)
  useEffect(() => {
    if (!hasMounted) return;
    if (!getStoredAuthToken()) {
      lastBootstrappedToken = null;
      router.replace("/login");
    }
  }, [hasMounted, token, isAuthenticated, router]);

  // Once user & token are valid, hydrate user-scoped workspace cache and fetch fresh workspaces
  useEffect(() => {
    if (!canRenderDashboard || !token || !user) return;

    const hasCachedBoard = hydrateFromCache(user.id);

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
    void fetchWorkspaces({ silent: hasCachedBoard }).catch((err) => {
      if (!cancelled && !hasCachedBoard) {
        toast.error(
          err instanceof Error ? err.message : "Failed to load workspaces"
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [canRenderDashboard, token, user, hydrateFromCache, fetchWorkspaces]);

  // NEVER render Sidebar, Header, or Dashboard views without a valid token and verified user
  if (!canRenderDashboard) {
    return null;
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
