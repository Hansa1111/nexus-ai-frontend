"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Tilt from "react-parallax-tilt";
import {
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";

type DemoStage = "notes" | "parsing" | "board";

interface DemoCard {
  id: string;
  code: string;
  title: string;
  priority: "URGENT" | "HIGH" | "MEDIUM";
  column: "To Do" | "In Progress" | "In Review";
  hours: string;
  assignee: { initials: string; name: string; ring: string };
  blockedBy?: string;
}

const RAW_MEETING_LINES = [
  { speaker: "Alex (Admin)", text: "We need PostgreSQL webhook logs live before Friday's launch — mark it urgent, ~4h." },
  { speaker: "Priya (Manager)", text: "Once the schema lands, Sam can build the exponential retry worker (high priority, 6h)." },
  { speaker: "Sam (Member)", text: "Got it. I'll also ship the live presence indicator card in parallel (~3h, medium)." },
];

const PARSED_CARDS: DemoCard[] = [
  {
    id: "card-1",
    code: "NX-4A2F",
    title: "PostgreSQL webhook delivery log migration",
    priority: "URGENT",
    column: "In Progress",
    hours: "4.0h",
    assignee: {
      initials: "AR",
      name: "Alex",
      ring: "bg-indigo-500/25 text-indigo-200 ring-indigo-400/50",
    },
  },
  {
    id: "card-2",
    code: "NX-7C91",
    title: "Exponential backoff webhook retry worker",
    priority: "HIGH",
    column: "To Do",
    hours: "6.0h",
    assignee: {
      initials: "SC",
      name: "Sam",
      ring: "bg-cyan-500/25 text-cyan-200 ring-cyan-400/50",
    },
    blockedBy: "NX-4A2F",
  },
  {
    id: "card-3",
    code: "NX-2E18",
    title: "Real-time Socket.io workspace presence bar",
    priority: "MEDIUM",
    column: "In Review",
    hours: "3.0h",
    assignee: {
      initials: "PN",
      name: "Priya",
      ring: "bg-emerald-500/25 text-emerald-200 ring-emerald-400/50",
    },
  },
];

const PRIORITY_PILL: Record<DemoCard["priority"], string> = {
  URGENT:
    "border-rose-500/50 bg-rose-500/15 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.32)]",
  HIGH: "border-orange-500/45 bg-orange-500/15 text-orange-300 shadow-[0_0_10px_rgba(249,115,22,0.22)]",
  MEDIUM:
    "border-amber-500/40 bg-amber-500/15 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.18)]",
};

const COLUMNS: Array<{ name: DemoCard["column"]; dot: string }> = [
  { name: "To Do", dot: "bg-zinc-400" },
  { name: "In Progress", dot: "bg-indigo-400" },
  { name: "In Review", dot: "bg-emerald-400" },
];

export function InteractiveHeroPreview({
  heroImageSrc = "/image/hero-ai-nexus.jpg",
}: {
  heroImageSrc?: string | null;
}) {
  const [stage, setStage] = useState<DemoStage>("notes");
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const handleSimulateParse = () => {
    if (stage === "parsing") return;
    if (stage === "board") {
      setStage("notes");
      setCompletedIds([]);
      return;
    }

    setStage("parsing");
    window.setTimeout(() => {
      setStage("board");
    }, 1050);
  };

  const toggleCardDone = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div id="live-demo" className="relative mx-auto mt-14 max-w-7xl">
      {/* Ambient Radial Indigo/Cyan Glow Blending Cleanly Into #030305 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -inset-y-12 -z-10 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.3)_0%,rgba(34,211,238,0.14)_42%,rgba(168,85,247,0.12)_65%,transparent_80%)] blur-3xl" />
        <div className="absolute left-[14%] top-[24%] h-52 w-52 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute right-[10%] bottom-[12%] h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
      </div>

      {/* Responsive Hero Showcase Grid: Interactive 3D-Tilt Board + Floating 3D Glass Kanban Sculpture */}
      <div className="grid items-center gap-8 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Tilt
            tiltMaxAngleX={6}
            tiltMaxAngleY={6}
            glareEnable
            glareMaxOpacity={0.15}
            glareColor="#818CF8"
            glarePosition="all"
            glareBorderRadius="22px"
            transitionSpeed={1200}
            className="rounded-[22px]"
          >
        {/* Spinning Conic-Gradient Glowing Border */}
        <div className="relative overflow-hidden rounded-[22px] p-[1.5px] shadow-[0_30px_90px_-24px_rgba(99,102,241,0.45)]">
          <motion.div
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute -inset-[100%] bg-[conic-gradient(from_0deg,transparent_0deg,rgba(99,102,241,0.85)_65deg,rgba(168,85,247,0.7)_125deg,rgba(16,185,129,0.55)_180deg,transparent_245deg)]"
          />

          {/* Inner Glassmorphic Obsidian Window */}
          <div className="relative overflow-hidden rounded-[20.5px] border border-white/[0.08] bg-[#09090D]/95 backdrop-blur-2xl">
            {/* Top Window Chrome + Interactive Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="font-mono text-[11px] text-zinc-400">
                  nexusai.app / core-platform /{" "}
                  <span className="text-zinc-200">
                    {stage === "board" ? "main-board" : "ai-meeting-intake"}
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] text-emerald-300 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.95)]" />
                  3 online
                </span>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleSimulateParse}
                  disabled={stage === "parsing"}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all",
                    stage === "board"
                      ? "border border-white/15 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]"
                      : "bg-gradient-to-r from-[#6366F1] via-violet-500 to-indigo-500 text-white shadow-[0_0_24px_-4px_rgba(99,102,241,0.8)] hover:brightness-110 disabled:opacity-75"
                  )}
                >
                  {stage === "parsing" ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5 animate-spin" />
                      <span>Parsing with Gemini 3.8...</span>
                    </>
                  ) : stage === "board" ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Replay Notes Demo</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>Simulate AI Meeting Parse</span>
                    </>
                  )}
                </motion.button>
              </div>
            </div>

            {/* Interactive Stage Viewport */}
            <div className="relative min-h-[310px] p-5 sm:p-6">
              <AnimatePresence mode="wait">
                {stage === "notes" && (
                  <motion.div
                    key="stage-notes"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, filter: "blur(4px)" }}
                    transition={{ duration: 0.25 }}
                    className="grid gap-5 lg:grid-cols-5"
                  >
                    {/* Raw Transcript Panel */}
                    <div className="rounded-xl border border-white/[0.08] bg-zinc-950/80 p-4 lg:col-span-3">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
                          <FileText className="h-3.5 w-3.5" />
                          Raw Sprint Kickoff Transcript
                        </span>
                        <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                          Unstructured
                        </span>
                      </div>
                      <div className="space-y-3 text-left text-xs leading-relaxed">
                        {RAW_MEETING_LINES.map((line, i) => (
                          <div
                            key={line.speaker}
                            className="rounded-lg border border-white/[0.05] bg-white/[0.02] p-2.5"
                          >
                            <span className="font-mono text-[10px] font-semibold text-indigo-300">
                              {line.speaker}
                            </span>
                            <p className="mt-0.5 text-zinc-300">{line.text}</p>
                            {i === 1 && (
                              <span className="mt-1.5 inline-flex items-center gap-1 font-mono text-[9px] text-amber-300/90">
                                <Lock className="h-2.5 w-2.5" /> Implicit
                                dependency detected
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right Action Preview Prompt */}
                    <div className="flex flex-col justify-between rounded-xl border border-indigo-500/25 bg-gradient-to-b from-indigo-500/10 via-zinc-950/80 to-zinc-950/90 p-5 text-left lg:col-span-2">
                      <div>
                        <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#6366F1]/20 ring-1 ring-[#6366F1]/45">
                          <Sparkles className="h-5 w-5 text-indigo-300" />
                        </div>
                        <h3 className="text-sm font-semibold text-white">
                          Watch Gemini 3.8 Flash auto-structure this sprint
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                          Click the button below to extract priority pills,
                          estimated hours, team assignees, and dependency locks
                          into a live Kanban board.
                        </p>
                      </div>

                      <div className="mt-5 space-y-2.5">
                        <div className="flex items-center justify-between font-mono text-[10px] text-zinc-400">
                          <span>Detected members</span>
                          <span className="text-emerald-300">3 matched</span>
                        </div>
                        <motion.button
                          type="button"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleSimulateParse}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6366F1] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_28px_-4px_rgba(99,102,241,0.85)] transition-colors hover:bg-[#5558E6]"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>✨ Simulate AI Meeting Parse</span>
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {stage === "parsing" && (
                  <motion.div
                    key="stage-parsing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="relative flex min-h-[262px] flex-col items-center justify-center overflow-hidden rounded-xl border border-indigo-500/30 bg-indigo-500/[0.04] p-6"
                  >
                    {/* Laser Scanning Beam */}
                    <motion.div
                      aria-hidden="true"
                      initial={{ y: -130 }}
                      animate={{ y: 130 }}
                      transition={{
                        duration: 0.9,
                        repeat: Infinity,
                        repeatType: "reverse",
                        ease: "easeInOut",
                      }}
                      className="pointer-events-none absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#6366F1] to-transparent shadow-[0_0_24px_4px_rgba(99,102,241,0.9)]"
                    />

                    <div className="relative z-10 flex flex-col items-center gap-3 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6366F1]/20 ring-1 ring-[#6366F1]/50 shadow-glow">
                        <Sparkles className="h-6 w-6 animate-pulse text-indigo-300" />
                      </div>
                      <p className="text-sm font-semibold text-white">
                        Extracting tasks, priorities &amp; dependency graph...
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 font-mono text-[10px] text-indigo-300">
                        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5">
                          responseMimeType: application/json
                        </span>
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
                          Matching 3 workspace members
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {stage === "board" && (
                  <motion.div
                    key="stage-board"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-left">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-medium text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />3 AI tasks generated
                        · 1 dependency linked · 13.0h total
                      </span>
                      <span className="font-mono text-[10px] text-zinc-500">
                        Click any card to toggle completion
                      </span>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-3">
                      {COLUMNS.map((col, colIndex) => {
                        const colCards = PARSED_CARDS.filter(
                          (c) => c.column === col.name
                        );
                        return (
                          <div
                            key={col.name}
                            className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-left"
                          >
                            <div className="mb-2.5 flex items-center justify-between px-0.5">
                              <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                                <span
                                  className={cn(
                                    "h-2 w-2 rounded-full",
                                    col.dot
                                  )}
                                />
                                {col.name}
                              </span>
                              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                                {colCards.length}
                              </span>
                            </div>

                            <div className="space-y-2.5">
                              {colCards.map((card) => {
                                const isDone = completedIds.includes(card.id);
                                const blockerDone =
                                  card.blockedBy === "NX-4A2F" &&
                                  completedIds.includes("card-1");

                                return (
                                  <motion.button
                                    key={card.id}
                                    type="button"
                                    initial={{ opacity: 0, y: 18, scale: 0.94 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{
                                      type: "spring",
                                      stiffness: 280,
                                      damping: 22,
                                      delay: colIndex * 0.1,
                                    }}
                                    whileHover={{ y: -2 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => toggleCardDone(card.id)}
                                    className={cn(
                                      "w-full rounded-xl border p-3 text-left transition-all",
                                      isDone
                                        ? "border-emerald-500/35 bg-emerald-500/[0.06]"
                                        : "border-white/[0.09] bg-[#13131A] hover:border-indigo-500/45 hover:shadow-[0_10px_28px_-12px_rgba(99,102,241,0.45)]"
                                    )}
                                  >
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1 font-mono text-[9px] text-indigo-300">
                                        <Sparkles className="h-2.5 w-2.5" />
                                        {card.code}
                                      </span>
                                      <span
                                        className={cn(
                                          "rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-semibold",
                                          isDone
                                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                            : PRIORITY_PILL[card.priority]
                                        )}
                                      >
                                        {isDone ? "DONE" : card.priority}
                                      </span>
                                    </div>

                                    <p
                                      className={cn(
                                        "text-xs font-medium leading-snug",
                                        isDone
                                          ? "text-zinc-400 line-through"
                                          : "text-zinc-100"
                                      )}
                                    >
                                      {card.title}
                                    </p>

                                    {card.blockedBy && !blockerDone && (
                                      <div className="mt-2 inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/12 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                                        <Lock className="h-2.5 w-2.5" />
                                        Blocked by {card.blockedBy}
                                      </div>
                                    )}

                                    {card.blockedBy && blockerDone && (
                                      <div className="mt-2 inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
                                        <CheckCircle2 className="h-2.5 w-2.5" />
                                        Unblocked!
                                      </div>
                                    )}

                                    <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2">
                                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400">
                                        <Clock className="h-2.5 w-2.5" />
                                        {card.hours}
                                      </span>
                                      <span
                                        title={`${card.assignee.name} (Online)`}
                                        className={cn(
                                          "relative inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-semibold ring-1",
                                          card.assignee.ring
                                        )}
                                      >
                                        {card.assignee.initials}
                                        <span className="absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#10B981] ring-1 ring-[#13131A]" />
                                      </span>
                                    </div>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </Tilt>
        </div>

        {/* 3D Glass Kanban Sculpture Beside Interactive Preview */}
        {heroImageSrc && (
          <div className="relative mx-auto flex w-full max-w-sm flex-col items-center justify-center xl:col-span-4 xl:max-w-none">
            {/* Radial Indigo & Cyan Halo Blending Seamlessly Into #030305 */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-[radial-gradient(circle_at_50%_55%,rgba(99,102,241,0.35)_0%,rgba(34,211,238,0.22)_40%,transparent_72%)] blur-3xl"
            />

            <motion.div
              animate={{ y: [-8, 8, -8] }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="relative w-full"
            >
              <Tilt
                tiltMaxAngleX={8}
                tiltMaxAngleY={8}
                glareEnable
                glareMaxOpacity={0.12}
                glareColor="#22D3EE"
                glareBorderRadius="28px"
                transitionSpeed={1400}
                className="relative overflow-hidden rounded-[28px]"
              >
                <div className="relative overflow-hidden rounded-[28px] bg-[#030305]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroImageSrc}
                    alt="NexusAI 3D glass Kanban neural sculpture"
                    className="h-auto w-full select-none object-cover [mask-image:radial-gradient(ellipse_78%_78%_at_50%_50%,black_58%,transparent_100%)]"
                  />
                  {/* Soft Vignette Edge Dissolve into Obsidian */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[28px] bg-[radial-gradient(circle_at_50%_50%,transparent_52%,#030305_100%)]"
                  />
                </div>
              </Tilt>

              {/* Floating Glass Telemetry Badges */}
              <motion.div
                animate={{ y: [4, -4, 4] }}
                transition={{
                  duration: 4.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="pointer-events-none absolute -left-2 top-5 hidden items-center gap-1.5 rounded-full border border-cyan-400/35 bg-[#09090D]/80 px-3 py-1 font-mono text-[10px] text-cyan-200 shadow-[0_8px_24px_-6px_rgba(34,211,238,0.45)] backdrop-blur-xl sm:inline-flex"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.95)]" />
                <span>AI Dependency Graph</span>
              </motion.div>

              <motion.div
                animate={{ y: [-4, 4, -4] }}
                transition={{
                  duration: 5.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="pointer-events-none absolute -right-1 bottom-6 hidden items-center gap-1.5 rounded-full border border-indigo-400/35 bg-[#09090D]/80 px-3 py-1 font-mono text-[10px] text-indigo-200 shadow-[0_8px_24px_-6px_rgba(99,102,241,0.5)] backdrop-blur-xl sm:inline-flex"
              >
                <Sparkles className="h-3 w-3 text-indigo-300" />
                <span>Gemini 3.8 Neural Core</span>
              </motion.div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
