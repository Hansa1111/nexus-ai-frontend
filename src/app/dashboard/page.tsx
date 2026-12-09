"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FolderPlus } from "lucide-react";
import { CreateWorkspaceModal } from "@/components/modals/CreateWorkspaceModal";
import { getStoredAuthToken, useAuthStore } from "@/store/useAuthStore";
import {
  getDefaultTabForRole,
  isTabAllowedForRole,
  useWorkspaceStore,
} from "@/store/useWorkspaceStore";

function DashboardViewSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading view"
      className="mx-auto max-w-6xl space-y-6 pb-8 animate-pulse"
    >
      <div className="h-24 rounded-2xl border border-zinc-200 bg-zinc-100/80 dark:border-white/[0.08] dark:bg-zinc-900/60" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="h-28 rounded-xl border border-zinc-200 bg-zinc-100/80 dark:border-white/[0.08] dark:bg-zinc-900/60"
          />
        ))}
      </div>
      <div className="h-72 rounded-xl border border-zinc-200 bg-zinc-100/80 dark:border-white/[0.08] dark:bg-zinc-900/60" />
    </div>
  );
}

const AdminControlView = dynamic(
  () =>
    import("@/components/dashboards/AdminControlView").then(
      (mod) => mod.AdminControlView
    ),
  { ssr: false, loading: () => <DashboardViewSkeleton /> }
);

const ManagerSprintView = dynamic(
  () =>
    import("@/components/dashboards/ManagerSprintView").then(
      (mod) => mod.ManagerSprintView
    ),
  { ssr: false, loading: () => <DashboardViewSkeleton /> }
);

const MemberFocusView = dynamic(
  () =>
    import("@/components/dashboards/MemberFocusView").then(
      (mod) => mod.MemberFocusView
    ),
  { ssr: false, loading: () => <DashboardViewSkeleton /> }
);

const KanbanBoard = dynamic(
  () =>
    import("@/components/kanban/KanbanBoard").then((mod) => mod.KanbanBoard),
  { ssr: false, loading: () => <DashboardBoardSkeleton /> }
);

const AiCoPilotView = dynamic(
  () =>
    import("@/components/ai/AiCoPilotView").then((mod) => mod.AiCoPilotView),
  { ssr: false, loading: () => <DashboardViewSkeleton /> }
);

const AnalyticsView = dynamic(
  () =>
    import("@/components/analytics/AnalyticsView").then(
      (mod) => mod.AnalyticsView
    ),
  { ssr: false, loading: () => <DashboardViewSkeleton /> }
);

const VIEW_TRANSITION = {
  duration: 0.25,
  ease: [0.16, 1, 0.3, 1] as const,
};

const SKELETON_COLUMNS = [3, 2, 2, 1] as const;

function DashboardBoardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading workspace"
      className="flex h-full flex-col gap-4 animate-pulse"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="h-5 w-32 rounded-md bg-zinc-200 dark:bg-zinc-800/90" />
          <div className="h-7 w-24 rounded-full border border-zinc-200 bg-zinc-100 dark:border-[#27272A] dark:bg-[#18181B]" />
          <div className="h-7 w-24 rounded-full border border-zinc-200 bg-zinc-100 dark:border-[#27272A] dark:bg-[#18181B]" />
          <div className="h-7 w-28 rounded-full border border-zinc-200 bg-zinc-100 dark:border-[#27272A] dark:bg-[#18181B]" />
          <div className="h-7 w-20 rounded-full border border-zinc-200 bg-zinc-100 dark:border-[#27272A] dark:bg-[#18181B]" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 rounded-lg border border-zinc-200 bg-zinc-100 dark:border-[#27272A] dark:bg-[#18181B]" />
          <div className="h-8 w-24 rounded-lg bg-[#6366F1]/30" />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-start gap-4 overflow-x-auto pb-4">
        {SKELETON_COLUMNS.map((cardCount, colIndex) => (
          <div
            key={colIndex}
            className="flex w-80 shrink-0 flex-col rounded-xl border border-zinc-200 bg-zinc-50/75 dark:border-[#27272A] dark:bg-[#111114]"
          >
            <div className="flex items-center justify-between border-b border-zinc-200/80 px-3.5 py-3 dark:border-[#27272A]">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <div className="h-3.5 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-4 w-6 rounded bg-zinc-200/80 dark:bg-zinc-800/80" />
              </div>
              <div className="h-5 w-5 rounded bg-zinc-200/70 dark:bg-zinc-800/70" />
            </div>

            <div className="space-y-2.5 p-3">
              {Array.from({ length: cardCount }).map((_, cardIndex) => (
                <div
                  key={cardIndex}
                  className="rounded-xl border border-zinc-200 bg-white p-3.5 dark:border-[#27272A] dark:bg-[#18181B]"
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="h-3 w-14 rounded bg-zinc-200 dark:bg-zinc-800" />
                    <div className="h-4 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                  </div>
                  <div className="h-4 w-5/6 rounded bg-zinc-200 dark:bg-zinc-800" />
                  <div className="mt-1.5 h-3 w-2/3 rounded bg-zinc-100 dark:bg-zinc-800/60" />
                  <div className="mt-3.5 flex items-center justify-between border-t border-zinc-100 pt-2.5 dark:border-[#27272A]/80">
                    <div className="flex items-center gap-1.5">
                      <div className="h-4 w-10 rounded bg-zinc-100 dark:bg-zinc-800/70" />
                      <div className="h-4 w-14 rounded bg-zinc-100 dark:bg-zinc-800/70" />
                    </div>
                    <div className="h-5 w-5 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, token, isAuthenticated, clearAuthState, fetchMe } =
    useAuthStore();
  const {
    workspaces,
    activeWorkspace,
    activeTab,
    isFetchingWorkspaces,
    hasFetchedWorkspaces,
    hydrateFromCache,
  } = useWorkspaceStore();

  const [hasMounted, setHasMounted] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  // Strict page-level route protection on mount
  useEffect(() => {
    setHasMounted(true);

    const sessionToken = getStoredAuthToken();
    if (!sessionToken) {
      clearAuthState();
      router.replace("/login");
      return;
    }

    let cancelled = false;
    void fetchMe().then((verifiedUser) => {
      if (cancelled) return;
      if (!verifiedUser || !getStoredAuthToken()) {
        clearAuthState();
        router.replace("/login");
        return;
      }
      hydrateFromCache(verifiedUser.id);
    });

    if (user?.id) {
      hydrateFromCache(user.id);
    }

    return () => {
      cancelled = true;
    };
  }, [clearAuthState, fetchMe, hydrateFromCache, router, user?.id]);

  // Never render dashboard content without a valid sessionStorage token and verified user
  const sessionToken = hasMounted ? getStoredAuthToken() : null;
  if (!hasMounted || !sessionToken || !token || !user || !isAuthenticated) {
    return null;
  }

  // Never flash the empty state while workspaces are still loading or being restored
  if (
    !activeWorkspace &&
    (isFetchingWorkspaces || !hasFetchedWorkspaces || workspaces.length > 0)
  ) {
    return <DashboardBoardSkeleton />;
  }

  // Only show empty state once fetch completed and user genuinely has 0 workspaces
  if (hasFetchedWorkspaces && workspaces.length === 0) {
    return (
      <>
        <div className="flex h-full min-h-[420px] items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="linear-card flex max-w-md flex-col items-center p-8 text-center"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40 shadow-glow">
              <FolderPlus className="h-6 w-6 text-[#6366F1]" />
            </div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Create your first workspace
            </h2>
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
              Spin up a collaborative Kanban board with real-time Socket.io
              updates and Gemini AI Co-Pilot task planning.
            </p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 text-sm font-medium text-white shadow-glow transition-colors hover:bg-[#5558E6]"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Create Workspace</span>
            </button>
          </motion.div>
        </div>
        <CreateWorkspaceModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
        />
      </>
    );
  }

  if (!activeWorkspace) return null;

  // Enforce role-allowed tab resolution
  const effectiveTab = isTabAllowedForRole(activeTab, activeWorkspace.role)
    ? activeTab
    : getDefaultTabForRole(activeWorkspace.role);

  return (
    <AnimatePresence mode="wait">
      {effectiveTab === "admin-control" && (
        <motion.div
          key="tab-admin-control"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={VIEW_TRANSITION}
        >
          <AdminControlView />
        </motion.div>
      )}

      {effectiveTab === "manager-hub" && (
        <motion.div
          key="tab-manager-hub"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={VIEW_TRANSITION}
        >
          <ManagerSprintView />
        </motion.div>
      )}

      {effectiveTab === "member-focus" && (
        <motion.div
          key="tab-member-focus"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={VIEW_TRANSITION}
        >
          <MemberFocusView />
        </motion.div>
      )}

      {effectiveTab === "board" && (
        <motion.div
          key="tab-board"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={VIEW_TRANSITION}
          className="h-full"
        >
          <KanbanBoard />
        </motion.div>
      )}

      {effectiveTab === "ai-copilot" && (
        <motion.div
          key="tab-ai"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={VIEW_TRANSITION}
        >
          <AiCoPilotView />
        </motion.div>
      )}

      {effectiveTab === "analytics" && (
        <motion.div
          key="tab-analytics"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={VIEW_TRANSITION}
        >
          <AnalyticsView />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
