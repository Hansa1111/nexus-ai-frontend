"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Check,
  ChevronDown,
  Crosshair,
  Kanban,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Shield,
  Sparkles,
  Sun,
  Target,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import { useThemeStore } from "@/store/useThemeStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { DashboardTab, WorkspaceRole } from "@/types";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenCreateWorkspace: () => void;
  onOpenInviteMember: () => void;
}

interface NavItem {
  id: DashboardTab;
  label: string;
  icon: typeof Kanban;
  badge?: string;
}

const getNavItemsForRole = (role?: WorkspaceRole): NavItem[] => {
  if (role === "ADMIN") {
    return [
      { id: "admin-control", label: "Admin Control Center", icon: Shield },
      { id: "board", label: "Kanban Board", icon: Kanban },
      { id: "ai-copilot", label: "AI Co-Pilot", icon: Sparkles, badge: "AI" },
      { id: "analytics", label: "Analytics & Activity", icon: BarChart3 },
    ];
  }

  if (role === "MANAGER") {
    return [
      { id: "manager-hub", label: "Sprint & Workload Hub", icon: Target },
      { id: "board", label: "Kanban Board", icon: Kanban },
      { id: "ai-copilot", label: "AI Co-Pilot", icon: Sparkles, badge: "AI" },
      { id: "analytics", label: "Analytics & Activity", icon: BarChart3 },
    ];
  }

  return [
    { id: "member-focus", label: "My Focus Hub", icon: Crosshair },
    { id: "board", label: "Kanban Board", icon: Kanban },
  ];
};

export function Sidebar({
  collapsed,
  onToggleCollapse,
  onOpenCreateWorkspace,
  onOpenInviteMember,
}: SidebarProps) {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const {
    workspaces,
    activeWorkspace,
    members,
    activeTab,
    isFetchingWorkspaces,
    hasFetchedWorkspaces,
    setActiveTab,
    selectWorkspace,
  } = useWorkspaceStore();

  const isBootstrappingWorkspace =
    isFetchingWorkspaces || !hasFetchedWorkspaces;

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  const canInvite =
    activeWorkspace?.role === "ADMIN" || activeWorkspace?.role === "MANAGER";

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        switcherRef.current &&
        !switcherRef.current.contains(event.target as Node)
      ) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectWorkspace = async (workspaceId: string) => {
    setSwitcherOpen(false);
    if (workspaceId === activeWorkspace?.id) return;
    try {
      await selectWorkspace(workspaceId);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to switch workspace"
      );
    }
  };

  const handleLogout = () => {
    logout();
    router.replace("/login");
    toast.success("Signed out of NexusAI");
  };

  return (
    <aside
      className={cn(
        "relative flex h-screen shrink-0 flex-col border-r border-zinc-200 bg-white transition-[width] duration-200 dark:border-[#27272A] dark:bg-[#0C0C0F]",
        collapsed ? "w-[68px]" : "w-64"
      )}
    >
      {/* Top Brand + Collapse Row */}
      <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-3 dark:border-[#27272A]">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40">
            <Sparkles className="h-4 w-4 text-[#6366F1]" />
          </div>
          {!collapsed && (
            <span className="truncate text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              NexusAI
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-200"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Workspace Switcher */}
      <div ref={switcherRef} className="relative p-3">
        <button
          type="button"
          onClick={() => setSwitcherOpen((prev) => !prev)}
          title={activeWorkspace?.name ?? "Select Workspace"}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50/80 p-2 text-left transition-colors hover:border-zinc-300 hover:bg-zinc-100/80 dark:border-[#27272A] dark:bg-[#18181B]/90 dark:hover:border-zinc-700 dark:hover:bg-[#18181B]",
            collapsed && "justify-center p-1.5"
          )}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366F1] to-indigo-700 font-mono text-xs font-semibold text-white shadow-sm">
            {activeWorkspace?.name?.slice(0, 1).toUpperCase() ?? "W"}
          </div>

          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                {isBootstrappingWorkspace && !activeWorkspace ? (
                  <div className="space-y-1.5 animate-pulse">
                    <div className="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
                    <div className="h-2.5 w-16 rounded bg-zinc-200/80 dark:bg-zinc-800/70" />
                  </div>
                ) : (
                  <>
                    <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {activeWorkspace?.name ?? "No Workspace"}
                    </p>
                    <p className="truncate font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                      {activeWorkspace
                        ? `${activeWorkspace.role} · ${activeWorkspace.memberCount}m`
                        : "Create one to start"}
                    </p>
                  </>
                )}
              </div>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform",
                  switcherOpen && "rotate-180"
                )}
              />
            </>
          )}
        </button>

        <AnimatePresence>
          {switcherOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className={cn(
                "glass-panel absolute top-[62px] z-40 w-60 rounded-xl p-1.5 shadow-card",
                collapsed ? "left-3" : "left-3 right-3 w-auto"
              )}
            >
              <div className="px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Workspaces ({workspaces.length})
              </div>

              <div className="max-h-52 space-y-0.5 overflow-y-auto">
                {workspaces.length === 0 ? (
                  <p className="px-2 py-2 text-xs text-zinc-500 dark:text-zinc-400">
                    No workspaces yet.
                  </p>
                ) : (
                  workspaces.map((ws) => {
                    const isSelected = ws.id === activeWorkspace?.id;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => void handleSelectWorkspace(ws.id)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs transition-colors",
                          isSelected
                            ? "bg-[#6366F1]/12 text-zinc-900 dark:text-zinc-50"
                            : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70"
                        )}
                      >
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-zinc-200 font-mono text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                          {ws.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{ws.name}</p>
                          <p className="font-mono text-[10px] text-zinc-400">
                            {ws.role} · {ws.memberCount} member
                            {ws.memberCount === 1 ? "" : "s"}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#6366F1]" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="mt-1.5 border-t border-zinc-200 pt-1.5 dark:border-[#27272A]">
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    onOpenCreateWorkspace();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-[#6366F1] transition-colors hover:bg-[#6366F1]/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Workspace</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation Tabs (Role-Adaptive) */}
      <nav className="space-y-1 px-3">
        {!collapsed && (
          <div className="flex items-center justify-between px-2 pb-1 pt-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Workspace
            </span>
            {activeWorkspace && <RoleBadge role={activeWorkspace.role} />}
          </div>
        )}
        {getNavItemsForRole(activeWorkspace?.role).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              title={collapsed ? item.label : undefined}
              className={cn(
                "group relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                collapsed && "justify-center px-2",
                isActive
                  ? "bg-[#6366F1]/12 text-[#6366F1] dark:bg-[#18181B] dark:text-zinc-50 ring-1 ring-[#6366F1]/25 dark:ring-[#27272A]"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-100"
              )}
            >
              {isActive && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#6366F1]" />
              )}
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive
                    ? "text-[#6366F1]"
                    : "text-zinc-400 group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300"
                )}
              />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate text-left">{item.label}</span>
                  {item.badge && (
                    <span className="rounded bg-[#6366F1]/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#6366F1]">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Team Members Section */}
      <div className="mt-5 flex min-h-0 flex-1 flex-col border-t border-zinc-200 px-3 pt-4 dark:border-[#27272A]">
        {!collapsed ? (
          <>
            <div className="mb-2 flex items-center justify-between px-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                <Users className="h-3 w-3" />
                <span>Team ({members.length})</span>
              </div>
              {canInvite && (
                <button
                  type="button"
                  onClick={onOpenInviteMember}
                  title="Invite Member"
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#6366F1] transition-colors hover:bg-[#6366F1]/12"
                >
                  <UserPlus className="h-3 w-3" />
                  <span>Invite</span>
                </button>
              )}
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
              {isBootstrappingWorkspace && members.length === 0 ? (
                <div className="space-y-2 px-2 py-1 animate-pulse">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                      <div className="h-3 flex-1 rounded bg-zinc-200 dark:bg-zinc-800" />
                      <div className="h-4 w-11 rounded bg-zinc-200/80 dark:bg-zinc-800/80" />
                    </div>
                  ))}
                </div>
              ) : members.length === 0 ? (
                <p className="px-2 py-2 text-xs text-zinc-400 dark:text-zinc-500">
                  No members loaded.
                </p>
              ) : (
                members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-zinc-100/80 dark:hover:bg-zinc-800/40"
                  >
                    <Avatar
                      name={member.user.name}
                      avatarUrl={member.user.avatarUrl}
                      size="xs"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs text-zinc-700 dark:text-zinc-300">
                      {member.user.name}
                    </span>
                    <RoleBadge role={member.role} />
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            {canInvite && (
              <button
                type="button"
                onClick={onOpenInviteMember}
                title="Invite Member"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6366F1] transition-colors hover:bg-[#6366F1]/12"
              >
                <UserPlus className="h-4 w-4" />
              </button>
            )}
            <div className="flex flex-col items-center gap-1.5">
              {members.slice(0, 4).map((member) => (
                <Avatar
                  key={member.id}
                  name={member.user.name}
                  avatarUrl={member.user.avatarUrl}
                  size="xs"
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer: Theme Toggle + User Profile */}
      <div className="border-t border-zinc-200 p-3 dark:border-[#27272A]">
        <div
          className={cn(
            "flex items-center gap-2",
            collapsed ? "flex-col" : "justify-between"
          )}
        >
          <div
            className={cn(
              "flex min-w-0 items-center gap-2.5",
              collapsed && "justify-center"
            )}
          >
            {user && (
              <Avatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
            )}
            {!collapsed && user && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                    {user.name}
                  </p>
                  {activeWorkspace && (
                    <RoleBadge
                      role={activeWorkspace.role}
                      className="px-1 py-0 text-[8px]"
                    />
                  )}
                </div>
                <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                  {user.email}
                </p>
              </div>
            )}
          </div>

          <div
            className={cn(
              "flex items-center gap-1",
              collapsed && "flex-col pt-1"
            )}
          >
            <button
              type="button"
              onClick={toggleTheme}
              title={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
              aria-label="Toggle theme"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-rose-500/10 hover:text-rose-500"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

