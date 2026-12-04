"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { FolderPlus, Loader2 } from "lucide-react";
import { AiCoPilotView } from "@/components/ai/AiCoPilotView";
import { AnalyticsView } from "@/components/analytics/AnalyticsView";
import { KanbanBoard } from "@/components/kanban/KanbanBoard";
import { CreateWorkspaceModal } from "@/components/modals/CreateWorkspaceModal";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

export default function DashboardPage() {
  const { workspaces, activeWorkspace, activeTab, isLoadingWorkspaces } =
    useWorkspaceStore();

  const [createOpen, setCreateOpen] = useState(false);

  if (isLoadingWorkspaces) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#6366F1]" />
          <span>Loading your workspaces...</span>
        </div>
      </div>
    );
  }

  if (workspaces.length === 0 || !activeWorkspace) {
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

  if (activeTab === "board") {
    return (
      <motion.div
        key="tab-board"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="h-full"
      >
        <KanbanBoard />
      </motion.div>
    );
  }

  if (activeTab === "ai-copilot") {
    return (
      <motion.div
        key="tab-ai"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
      >
        <AiCoPilotView />
      </motion.div>
    );
  }

  return (
    <motion.div
      key="tab-analytics"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
    >
      <AnalyticsView />
    </motion.div>
  );
}
