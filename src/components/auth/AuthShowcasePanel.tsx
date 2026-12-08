"use client";

import { motion } from "framer-motion";
import Tilt from "react-parallax-tilt";
import { ShieldCheck, Sparkles, Wifi } from "lucide-react";
import { SPRING_TRANSITION } from "@/components/ui/MotionPrimitives";

interface AuthShowcasePanelProps {
  mode: "login" | "register";
}

export function AuthShowcasePanel({ mode }: AuthShowcasePanelProps) {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden border-l border-white/[0.08] bg-[#030305] p-10 text-zinc-100 lg:flex xl:p-14">
      {/* Ambient Purple / Blue Radial Studio Glow + Subtle Dot Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(62%_52%_at_50%_46%,rgba(139,92,246,0.24)_0%,rgba(99,102,241,0.14)_38%,rgba(59,130,246,0.06)_64%,transparent_88%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/4 h-80 w-80 rounded-full bg-purple-600/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 bottom-1/4 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-dot-grid opacity-45"
      />

      {/* Top Status Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_TRANSITION}
          className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-zinc-900/65 px-3.5 py-1.5 font-mono text-[11px] text-indigo-200 shadow-[0_0_24px_-8px_rgba(99,102,241,0.75)] backdrop-blur-2xl"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#818CF8]" />
          <span>✨ Gemini 3.8 Flash Ready</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_TRANSITION, delay: 0.08 }}
          className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-[10px] font-medium text-emerald-300 shadow-[0_0_20px_-6px_rgba(16,185,129,0.65)] backdrop-blur-2xl"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.95)]" />
          <span>🟢 Real-Time Socket Sync</span>
        </motion.div>
      </div>

      {/* Centerpiece: 3D Frosted Glass Cube inside react-parallax-tilt Frame */}
      <div className="relative z-10 mx-auto my-auto flex w-full max-w-[460px] flex-col items-center justify-center py-6">
        {/* Breathing Float Animation */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1, y: [-7, 7, -7] }}
          transition={{
            opacity: { duration: 0.6, ease: "easeOut" },
            scale: { duration: 0.6, ease: "easeOut" },
            y: { duration: 6.4, repeat: Infinity, ease: "easeInOut" },
          }}
          className="relative w-full"
        >
          {/* Ambient Purple/Blue Core Halo Behind Tilt Frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 -z-10 rounded-[36px] bg-[radial-gradient(circle_at_50%_50%,rgba(168,85,247,0.34)_0%,rgba(99,102,241,0.24)_45%,transparent_75%)] blur-2xl"
          />

          <Tilt
            tiltMaxAngleX={10}
            tiltMaxAngleY={10}
            perspective={1000}
            glareEnable
            glareMaxOpacity={0.2}
            glareColor="#A855F7"
            glarePosition="all"
            glareBorderRadius="28px"
            transitionSpeed={1400}
            className="rounded-[28px]"
          >
            <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#05050A]/90 p-2 shadow-[0_32px_90px_-20px_rgba(99,102,241,0.45)] backdrop-blur-2xl">
              <div className="relative overflow-hidden rounded-[22px] bg-[#030305]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/image/auth-showcase.jpg"
                  alt="NexusAI 3D frosted glass core sculpture"
                  className="aspect-square w-full select-none object-cover [mask-image:radial-gradient(ellipse_82%_82%_at_50%_50%,black_62%,transparent_100%)]"
                />
                {/* Soft Edge Blend into Obsidian */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_55%,rgba(3,3,5,0.88)_100%)]"
                />
              </div>
            </div>
          </Tilt>

          {/* Floating Glassmorphic Pill — Top Left */}
          <motion.div
            animate={{ y: [5, -5, 5] }}
            transition={{
              duration: 5.2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="pointer-events-none absolute -left-5 top-8 hidden items-center gap-2 rounded-2xl border border-white/15 bg-zinc-900/75 px-3.5 py-2 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.8)] backdrop-blur-2xl xl:flex"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/20 ring-1 ring-violet-400/40">
              <Sparkles className="h-3.5 w-3.5 text-violet-300" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold text-white">
                ✨ Gemini 3.8 Flash Ready
              </p>
              <p className="text-[10px] text-zinc-400">
                Meeting-to-Board &amp; Burnout Radar
              </p>
            </div>
          </motion.div>

          {/* Floating Glassmorphic Pill — Bottom Right */}
          <motion.div
            animate={{ y: [-5, 5, -5] }}
            transition={{
              duration: 5.8,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="pointer-events-none absolute -right-4 bottom-8 hidden items-center gap-2 rounded-2xl border border-emerald-500/30 bg-zinc-900/80 px-3.5 py-2 shadow-[0_12px_36px_-8px_rgba(16,185,129,0.35)] backdrop-blur-2xl xl:flex"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 ring-1 ring-emerald-400/40">
              <Wifi className="h-3.5 w-3.5 text-emerald-300" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold text-emerald-200">
                🟢 Real-Time Socket Sync
              </p>
              <p className="text-[10px] text-zinc-400">
                Live presence · Zero-lag Kanban
              </p>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Bottom Statement */}
      <div className="relative z-10 flex items-end justify-between gap-4 border-t border-white/[0.08] pt-6">
        <div>
          <p className="text-sm font-medium text-zinc-100">
            {mode === "login"
              ? "Pick up right where your sprint left off."
              : "Spin up an AI-native workspace in under 30 seconds."}
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500">
            Role-Adaptive Cockpits · Prisma 7 · Socket.io · Gemini 3.8 Flash
          </p>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-zinc-300">
          <ShieldCheck className="h-3 w-3 text-indigo-400" />
          RBAC Enforced
        </span>
      </div>
    </div>
  );
}
