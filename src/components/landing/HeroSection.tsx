"use client";

import { MouseEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";
import { ArrowRight, Play, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { getStoredAuthToken, useAuthStore } from "@/store/useAuthStore";
import { InteractiveHeroPreview } from "./InteractiveHeroPreview";

const HEADLINE_WORDS_TOP = ["Turn", "Messy", "Meetings", "Into"];
const HEADLINE_WORDS_BOTTOM = ["Self-Organizing", "Sprints"];

export function HeroSection({
  heroImageSrc = "/image/hero-ai-nexus.jpg",
}: {
  heroImageSrc?: string | null;
}) {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const [hasSession, setHasSession] = useState(false);

  const mouseX = useMotionValue(700);
  const mouseY = useMotionValue(260);

  const spotlightBackground = useMotionTemplate`radial-gradient(640px circle at ${mouseX}px ${mouseY}px, rgba(99, 102, 241, 0.15), transparent 72%)`;

  useEffect(() => {
    router.prefetch("/login");
    router.prefetch("/register");

    const syncSessionState = () => {
      const authenticated = Boolean(getStoredAuthToken());
      setHasSession(authenticated);
      if (authenticated) {
        router.prefetch("/dashboard");
      }
    };

    syncSessionState();
    window.addEventListener("pageshow", syncSessionState);
    window.addEventListener("focus", syncSessionState);
    return () => {
      window.removeEventListener("pageshow", syncSessionState);
      window.removeEventListener("focus", syncSessionState);
    };
  }, [token, router]);

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      className="relative overflow-hidden bg-[#030305] pb-24 pt-6 text-white"
    >
      {/* Interactive Mouse-Following Radial Spotlight */}
      <motion.div
        aria-hidden="true"
        style={{ background: spotlightBackground }}
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
      />

      {/* Subtle Ambient Top Crown Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 z-0 h-[520px] w-[1000px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.22)_0%,rgba(139,92,246,0.08)_45%,transparent_75%)] blur-2xl"
      />

      {/* Perspective Grid Floor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[440px] overflow-hidden opacity-45 [mask-image:linear-gradient(to_top,black_15%,transparent_100%)]"
      >
        <div
          style={{
            transform: "perspective(820px) rotateX(62deg) scale(1.35)",
            transformOrigin: "bottom center",
            backgroundImage:
              "linear-gradient(to right, rgba(99,102,241,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.22) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
          }}
          className="h-full w-full"
        />
      </div>

      {/* Animated Shooting Light Beams Across Top */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-72 overflow-hidden"
      >
        <motion.div
          initial={{ x: "-30%", opacity: 0 }}
          animate={{ x: "130%", opacity: [0, 0.9, 0] }}
          transition={{
            duration: 5.5,
            repeat: Infinity,
            repeatDelay: 2.5,
            ease: "easeInOut",
          }}
          className="absolute top-16 h-[1.5px] w-72 bg-gradient-to-r from-transparent via-[#6366F1] to-transparent shadow-[0_0_16px_2px_rgba(99,102,241,0.75)]"
        />
        <motion.div
          initial={{ x: "120%", opacity: 0 }}
          animate={{ x: "-40%", opacity: [0, 0.75, 0] }}
          transition={{
            duration: 6.8,
            repeat: Infinity,
            repeatDelay: 3.2,
            delay: 1.8,
            ease: "easeInOut",
          }}
          className="absolute top-32 h-[1px] w-64 bg-gradient-to-r from-transparent via-purple-400 to-transparent shadow-[0_0_14px_2px_rgba(168,85,247,0.65)]"
        />
        <motion.div
          initial={{ x: "-20%", y: -20, opacity: 0 }}
          animate={{ x: "110%", y: 90, opacity: [0, 0.65, 0] }}
          transition={{
            duration: 7.5,
            repeat: Infinity,
            repeatDelay: 4,
            delay: 0.9,
            ease: "easeInOut",
          }}
          className="absolute top-8 h-[1px] w-56 rotate-[12deg] bg-gradient-to-r from-transparent via-cyan-400 to-transparent"
        />
      </div>

      {/* Top Floating Pill Navbar */}
      <div className="sticky top-4 z-40 mx-auto max-w-4xl px-4">
        <nav className="flex items-center justify-between rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:px-4">
          <BrandLogo size="sm" tone="light" className="pl-0.5" />

          <div className="hidden items-center gap-6 text-xs font-medium text-zinc-400 md:flex">
            <a
              href="#live-demo"
              className="transition-colors hover:text-white"
            >
              Interactive Demo
            </a>
            <a
              href="#bento-features"
              className="transition-colors hover:text-white"
            >
              Capabilities
            </a>
            <a
              href="#presence-card"
              className="transition-colors hover:text-white"
            >
              Live Presence
            </a>
          </div>

          <div className="flex items-center gap-2">
            {hasSession ? (
              <Link
                href="/dashboard"
                prefetch={true}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6366F1] via-violet-500 to-indigo-500 px-4 py-1.5 text-xs font-semibold text-white shadow-[0_0_24px_-4px_rgba(99,102,241,0.85)] transition-all hover:brightness-110"
              >
                <span>Continue to Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  prefetch={true}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  prefetch={true}
                  className="relative inline-flex items-center gap-1.5 overflow-hidden rounded-full bg-gradient-to-r from-[#6366F1] via-purple-500 to-indigo-500 px-4 py-1.5 text-xs font-semibold text-white shadow-[0_0_24px_-4px_rgba(99,102,241,0.85)] transition-all hover:brightness-110"
                >
                  <motion.span
                    aria-hidden="true"
                    animate={{ x: ["-120%", "220%"] }}
                    transition={{
                      duration: 2.8,
                      repeat: Infinity,
                      repeatDelay: 2.2,
                      ease: "easeInOut",
                    }}
                    className="pointer-events-none absolute inset-y-0 w-10 -skew-x-12 bg-white/30 blur-sm"
                  />
                  <span className="relative">Get Started Free</span>
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>

      {/* Hero Copy + Kinetic Typography */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-16 text-center sm:px-6 sm:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="inline-flex items-center gap-2 rounded-full border border-indigo-500/35 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium text-indigo-200 shadow-[0_0_30px_-8px_rgba(99,102,241,0.75)] backdrop-blur-xl"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#818CF8]" />
          <span>Powered by Gemini 3.8 Flash</span>
          <span className="h-1 w-1 rounded-full bg-zinc-500" />
          <span className="font-mono text-[10px] text-emerald-300">
            Real-Time Workspace OS
          </span>
        </motion.div>

        <h1 className="mx-auto mt-7 max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl lg:text-[68px] lg:leading-[1.06]">
          <span className="flex flex-wrap justify-center gap-x-3.5 gap-y-1">
            {HEADLINE_WORDS_TOP.map((word, index) => (
              <motion.span
                key={word}
                initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{
                  type: "spring",
                  stiffness: 240,
                  damping: 22,
                  delay: 0.05 + index * 0.06,
                }}
                className="bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent"
              >
                {word}
              </motion.span>
            ))}
          </span>

          <span className="mt-1 flex flex-wrap justify-center gap-x-3.5 gap-y-1">
            {HEADLINE_WORDS_BOTTOM.map((word, index) => (
              <motion.span
                key={word}
                initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{
                  type: "spring",
                  stiffness: 240,
                  damping: 22,
                  delay: 0.3 + index * 0.08,
                }}
                className="bg-[linear-gradient(110deg,#818CF8_10%,#E0E7FF_45%,#A855F7_75%,#6366F1_100%)] bg-[length:220%_100%] bg-clip-text text-transparent animate-[borderShimmer_6s_ease_infinite]"
              >
                {word}
              </motion.span>
            ))}
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.42 }}
          className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base"
        >
          Drop raw meeting transcripts in—get prioritized Kanban boards,
          dependency graphs, role-adaptive workspaces, and AI burnout radar
          out. Synced across every teammate in real time.
        </motion.p>

        {/* Hero Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.5 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
        >
          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            <Link
              href={hasSession ? "/dashboard" : "/register"}
              prefetch={true}
              className="relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-[#6366F1] via-violet-500 to-indigo-500 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_40px_-6px_rgba(99,102,241,0.9)] transition-all hover:brightness-110"
            >
              <span>
                {hasSession ? "Continue to Workspace" : "Get Started Free"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            <a
              href="#live-demo"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-zinc-200 backdrop-blur-xl transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
            >
              <Play className="h-3.5 w-3.5 fill-indigo-400 text-indigo-400" />
              <span>Try Live AI Demo</span>
            </a>
          </motion.div>
        </motion.div>

        {/* 3D Tilt Interactive Live Kanban & AI Demo Widget + 3D Glass Sculpture */}
        <InteractiveHeroPreview heroImageSrc={heroImageSrc} />
      </div>
    </section>
  );
}
