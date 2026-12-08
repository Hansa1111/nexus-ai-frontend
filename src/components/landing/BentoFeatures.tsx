"use client";

import { MouseEvent, useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
} from "framer-motion";
import {
  CheckCircle2,
  Crosshair,
  Flame,
  Lock,
  MousePointer2,
  Radar,
  RotateCcw,
  Shield,
  Sparkles,
  Target,
  Users,
  Wand2,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { WorkspaceRole } from "@/types";

interface SpotlightBentoCardProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
}

function SpotlightBentoCard({
  children,
  className,
  id,
}: SpotlightBentoCardProps) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const hoverSpotlight = useMotionTemplate`radial-gradient(420px circle at ${mouseX}px ${mouseY}px, rgba(99, 102, 241, 0.16), transparent 75%)`;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
  };

  return (
    <motion.div
      id={id}
      onMouseMove={handleMouseMove}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ type: "spring", stiffness: 220, damping: 24 }}
      className={cn(
        "group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.025] p-6 backdrop-blur-xl transition-colors duration-300 hover:border-indigo-500/35",
        className
      )}
    >
      {/* Mouse-Tracking Spotlight Overlay */}
      <motion.div
        aria-hidden="true"
        style={{ background: hoverSpotlight }}
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <div className="relative z-10 flex h-full flex-col justify-between">
        {children}
      </div>
    </motion.div>
  );
}

const STREAM_SNIPPET =
  "→ Extracting sprint backlog: [URGENT] Postgres webhook logs (4h, @Alex) → [HIGH] Exponential retry queue (6h, @Sam, blockedBy: #1) → [MEDIUM] Live presence bar (3h, @Priya)...";

const ROLE_TABS: Record<
  WorkspaceRole,
  {
    label: string;
    icon: typeof Shield;
    accent: string;
    subtitle: string;
    rows: Array<{ title: string; badge: string; badgeStyle: string }>;
  }
> = {
  ADMIN: {
    label: "Admin",
    icon: Shield,
    accent: "text-violet-300",
    subtitle: "Governance, RBAC matrix & audit trail",
    rows: [
      {
        title: "Workspace RBAC Matrix",
        badge: "ADMIN",
        badgeStyle: "border-violet-500/40 bg-violet-500/15 text-violet-300",
      },
      {
        title: "Empty Column Cleanup",
        badge: "GOVERNED",
        badgeStyle: "border-indigo-500/35 bg-indigo-500/10 text-indigo-300",
      },
      {
        title: "Full Security Audit Log",
        badge: "LIVE",
        badgeStyle: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
      },
    ],
  },
  MANAGER: {
    label: "Manager",
    icon: Target,
    accent: "text-amber-300",
    subtitle: "Capacity matrix & bottleneck triage",
    rows: [
      {
        title: "Sam Chen · 24.5h Assigned",
        badge: ">20h RISK",
        badgeStyle: "border-rose-500/40 bg-rose-500/15 text-rose-300",
      },
      {
        title: "Retry Queue Dependency",
        badge: "BLOCKED",
        badgeStyle: "border-amber-500/40 bg-amber-500/15 text-amber-300",
      },
      {
        title: "AI Burnout Rebalance",
        badge: "1-CLICK",
        badgeStyle: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
      },
    ],
  },
  MEMBER: {
    label: "Member",
    icon: Crosshair,
    accent: "text-cyan-300",
    subtitle: "Distraction-free priority queue & timer",
    rows: [
      {
        title: "OAuth Session Isolation",
        badge: "URGENT",
        badgeStyle: "border-rose-500/40 bg-rose-500/15 text-rose-300",
      },
      {
        title: "Focus Pomodoro Timer",
        badge: "21:14",
        badgeStyle: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
      },
      {
        title: "Logged vs Estimated",
        badge: "5.5h / 8h",
        badgeStyle: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
      },
    ],
  },
};

export function BentoFeatures() {
  // Card 1: Animated Streaming Text Effect
  const [typedCount, setTypedCount] = useState(48);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTypedCount((prev) =>
        prev >= STREAM_SNIPPET.length ? 22 : prev + 2
      );
    }, 55);
    return () => window.clearInterval(interval);
  }, []);

  // Card 2: Interactive Role Switcher
  const [activeRole, setActiveRole] = useState<WorkspaceRole>("ADMIN");
  const roleData = ROLE_TABS[activeRole];
  const RoleIcon = roleData.icon;

  // Card 3: Interactive Burnout Radar Simulation
  const [reassigned, setReassigned] = useState(false);
  const gaugeScore = reassigned ? 84 : 68;
  const gaugeRadius = 46;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeOffset =
    gaugeCircumference - (gaugeScore / 100) * gaugeCircumference;

  return (
    <section
      id="bento-features"
      className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="mb-14 max-w-2xl"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
          <Sparkles className="h-3 w-3" />
          Engineered for High-Velocity Teams
        </span>
        <h2 className="mt-4 bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-4xl">
          Every workflow supercharged by AI &amp; real-time sync.
        </h2>
      </motion.div>

      {/* Asymmetrical 6-Column Apple/Linear Bento Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-6">
        {/* CARD 1 (Large): Gemini 3.8 Flash Meeting-to-Board */}
        <SpotlightBentoCard className="md:col-span-4">
          <div className="mb-6">
            <div className="mb-3 inline-flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 font-mono text-[10px] text-indigo-300">
              <Wand2 className="h-3.5 w-3.5" />
              <span>GEMINI 3.8 FLASH STRUCTURED JSON</span>
            </div>
            <h3 className="text-xl font-semibold text-white">
              Meeting-to-Board Task Synthesis
            </h3>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-zinc-400">
              Stream messy standup transcripts or RFC notes into strictly typed,
              dependency-linked Kanban tasks with automatic team member matching.
            </p>
          </div>

          {/* Animated Streaming Terminal + Structured Output Cards */}
          <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#07070B]/90 p-4">
            <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500">
              <span className="flex items-center gap-1.5 text-indigo-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
                gemini-3.8-flash · streaming
              </span>
              <span>POST /api/ai/parse-notes</span>
            </div>

            <div className="min-h-[54px] rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 font-mono text-[11px] leading-relaxed text-zinc-300">
              {STREAM_SNIPPET.slice(0, typedCount)}
              <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-[#6366F1] align-middle" />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                {
                  title: "Webhook Logs SQL",
                  tag: "URGENT · 4h",
                  style: "border-rose-500/35 bg-rose-500/10 text-rose-300",
                },
                {
                  title: "Retry Worker Queue",
                  tag: "BLOCKED BY #1",
                  style: "border-amber-500/35 bg-amber-500/10 text-amber-300",
                },
                {
                  title: "Presence Indicator",
                  tag: "ASSIGNED · PRIYA",
                  style: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
                },
              ].map((chip) => (
                <div
                  key={chip.title}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5"
                >
                  <span
                    className={cn(
                      "inline-flex rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold",
                      chip.style
                    )}
                  >
                    {chip.tag}
                  </span>
                  <p className="mt-1.5 truncate text-xs font-medium text-zinc-200">
                    {chip.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </SpotlightBentoCard>

        {/* CARD 2: Role-Adaptive Workspaces (Interactive Switcher) */}
        <SpotlightBentoCard className="md:col-span-2">
          <div className="mb-4">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 font-mono text-[10px] text-violet-300">
              <Users className="h-3.5 w-3.5" />
              <span>RBAC COCKPITS</span>
            </div>
            <h3 className="text-lg font-semibold text-white">
              Role-Adaptive Workspaces
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Click a role to preview how NexusAI adapts navigation and tools.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#07070B]/90 p-3.5">
            {/* Interactive Tabs */}
            <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
              {(["ADMIN", "MANAGER", "MEMBER"] as WorkspaceRole[]).map(
                (role) => {
                  const selected = activeRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setActiveRole(role)}
                      className={cn(
                        "relative rounded-lg py-1.5 font-mono text-[10px] font-semibold transition-colors",
                        selected
                          ? "text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      )}
                    >
                      {selected && (
                        <motion.span
                          layoutId="bento-role-pill"
                          transition={{
                            type: "spring",
                            stiffness: 340,
                            damping: 26,
                          }}
                          className="absolute inset-0 rounded-lg bg-[#6366F1] shadow-[0_0_16px_rgba(99,102,241,0.6)]"
                        />
                      )}
                      <span className="relative z-10">
                        {ROLE_TABS[role].label}
                      </span>
                    </button>
                  );
                }
              )}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeRole}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16 }}
                className="space-y-2"
              >
                <div className="flex items-center gap-1.5 pb-0.5 text-[11px] font-medium text-zinc-300">
                  <RoleIcon className={cn("h-3.5 w-3.5", roleData.accent)} />
                  <span className="truncate">{roleData.subtitle}</span>
                </div>
                {roleData.rows.map((row) => (
                  <div
                    key={row.title}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 text-[11px]"
                  >
                    <span className="truncate text-zinc-300">{row.title}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold",
                        row.badgeStyle
                      )}
                    >
                      {row.badge}
                    </span>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </SpotlightBentoCard>

        {/* CARD 3: AI Burnout Radar with Circular SVG Health Gauge */}
        <SpotlightBentoCard className="md:col-span-2">
          <div className="mb-4">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] text-amber-300">
              <Radar className="h-3.5 w-3.5" />
              <span>AI BURNOUT RADAR</span>
            </div>
            <h3 className="text-lg font-semibold text-white">
              Proactive Load Balancing
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Detect overload chains and rebalance tasks with a single click.
            </p>
          </div>

          <div className="flex flex-col items-center rounded-2xl border border-white/[0.08] bg-[#07070B]/90 p-4">
            {/* Circular SVG Gauge */}
            <div className="relative flex h-28 w-28 items-center justify-center">
              <svg
                viewBox="0 0 112 112"
                className="h-28 w-28 -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="56"
                  cy="56"
                  r={gaugeRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="9"
                />
                <motion.circle
                  cx="56"
                  cy="56"
                  r={gaugeRadius}
                  fill="none"
                  stroke={reassigned ? "#10B981" : "#F59E0B"}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCircumference}
                  initial={{ strokeDashoffset: gaugeCircumference }}
                  animate={{ strokeDashoffset: gaugeOffset }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>

              <div className="absolute flex flex-col items-center text-center">
                <span className="font-mono text-xl font-bold text-white">
                  {gaugeScore}%
                </span>
                <span
                  className={cn(
                    "font-mono text-[9px] font-semibold uppercase",
                    reassigned ? "text-emerald-400" : "text-amber-400"
                  )}
                >
                  {reassigned ? "Balanced" : "Strained"}
                </span>
              </div>
            </div>

            <div className="mt-3 w-full space-y-2">
              <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[10px]">
                <span className="flex items-center gap-1 text-zinc-300">
                  {reassigned ? (
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Flame className="h-3 w-3 text-amber-400" />
                  )}
                  {reassigned ? "Sam → Priya (6h moved)" : "Sam overloaded (26h)"}
                </span>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setReassigned((prev) => !prev)}
                className={cn(
                  "inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold transition-all",
                  reassigned
                    ? "border border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20"
                    : "bg-[#6366F1] text-white shadow-[0_0_20px_-4px_rgba(99,102,241,0.85)] hover:bg-[#5558E6]"
                )}
              >
                {reassigned ? (
                  <>
                    <RotateCcw className="h-3 w-3" />
                    <span>Balanced (84%) · Reset</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-3 w-3" />
                    <span>1-Click Smart Reassign</span>
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </SpotlightBentoCard>

        {/* CARD 4 (Wide): Real-Time Socket.io Presence & Floating Cursors */}
        <SpotlightBentoCard id="presence-card" className="md:col-span-4">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] text-emerald-300">
                <Wifi className="h-3.5 w-3.5" />
                <span>SOCKET.IO MULTIPLAYER PRESENCE</span>
              </div>
              <h3 className="text-xl font-semibold text-white">
                Real-Time Room Sync &amp; Live Avatars
              </h3>
              <p className="mt-1 max-w-lg text-xs leading-relaxed text-zinc-400">
                See exactly who is active in your workspace with glowing online
                presence indicators, instant task drag broadcasts, and live
                comment threads.
              </p>
            </div>

            {/* Online Avatar Stack */}
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 py-1.5 pl-2.5 pr-3">
              <div className="flex -space-x-2">
                {[
                  { i: "AR", cls: "bg-indigo-500/30 text-indigo-200" },
                  { i: "PN", cls: "bg-emerald-500/30 text-emerald-200" },
                  { i: "SC", cls: "bg-cyan-500/30 text-cyan-200" },
                ].map((u) => (
                  <span
                    key={u.i}
                    className={cn(
                      "relative inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[9px] font-semibold ring-2 ring-[#07070B]",
                      u.cls
                    )}
                  >
                    {u.i}
                    <span className="absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#10B981] shadow-[0_0_6px_rgba(16,185,129,0.95)]" />
                  </span>
                ))}
              </div>
              <span className="font-mono text-[10px] font-semibold text-emerald-300">
                3 online now
              </span>
            </div>
          </div>

          {/* Animated Multiplayer Canvas with Floating Cursors */}
          <div className="relative h-48 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07070B]/95 bg-dot-grid p-4">
            {/* Shared Target Board Card in Center */}
            <div className="mx-auto mt-6 max-w-xs rounded-xl border border-indigo-500/35 bg-[#12121A]/95 p-3.5 shadow-[0_0_40px_-14px_rgba(99,102,241,0.55)]">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[9px]">
                <span className="text-indigo-300">NX-7C91 · In Progress</span>
                <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                  Synced 14ms
                </span>
              </div>
              <p className="text-xs font-medium text-white">
                Exponential backoff retry queue
              </p>
              <div className="mt-2 flex items-center gap-2 font-mono text-[9px] text-zinc-400">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Lock className="h-2.5 w-2.5" /> 1 dep
                </span>
                <span>·</span>
                <span>2 live comments</span>
              </div>
            </div>

            {/* Floating Cursor 1: Alex (Admin) */}
            <motion.div
              animate={{
                x: [24, 155, 118, 24],
                y: [18, 52, 108, 18],
              }}
              transition={{
                duration: 7.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="pointer-events-none absolute left-0 top-0 flex items-center gap-1"
            >
              <MousePointer2 className="h-4 w-4 fill-indigo-400 text-indigo-300 drop-shadow-[0_0_8px_rgba(99,102,241,0.9)]" />
              <span className="rounded-full border border-indigo-400/40 bg-indigo-500/90 px-2 py-0.5 font-mono text-[9px] font-semibold text-white shadow-lg">
                Alex · Admin
              </span>
            </motion.div>

            {/* Floating Cursor 2: Priya (Manager) */}
            <motion.div
              animate={{
                x: [360, 225, 290, 360],
                y: [22, 74, 122, 22],
              }}
              transition={{
                duration: 8.2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="pointer-events-none absolute left-0 top-0 hidden items-center gap-1 sm:flex"
            >
              <MousePointer2 className="h-4 w-4 fill-emerald-400 text-emerald-300 drop-shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
              <span className="rounded-full border border-emerald-400/40 bg-emerald-500/90 px-2 py-0.5 font-mono text-[9px] font-semibold text-zinc-950 shadow-lg">
                Priya · Manager
              </span>
            </motion.div>

            {/* Floating Cursor 3: Sam (Member) */}
            <motion.div
              animate={{
                x: [90, 210, 145, 90],
                y: [134, 96, 140, 134],
              }}
              transition={{
                duration: 6.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="pointer-events-none absolute left-0 top-0 flex items-center gap-1"
            >
              <MousePointer2 className="h-4 w-4 fill-cyan-400 text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
              <span className="rounded-full border border-cyan-400/40 bg-cyan-400/90 px-2 py-0.5 font-mono text-[9px] font-semibold text-zinc-950 shadow-lg">
                Sam · Member
              </span>
            </motion.div>
          </div>
        </SpotlightBentoCard>
      </div>
    </section>
  );
}
