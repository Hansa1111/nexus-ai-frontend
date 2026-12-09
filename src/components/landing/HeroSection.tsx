"use client";

import { MouseEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";
import { ArrowRight, Play } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { GlowButton } from "@/components/ui/GlowButton";
import { getStoredAuthToken, useAuthStore } from "@/store/useAuthStore";
import { InteractiveHeroPreview } from "./InteractiveHeroPreview";

const HEADLINE_WORDS_TOP = ["Turn", "Messy", "Meetings", "Into"];
const HEADLINE_WORDS_BOTTOM = ["Self-Organizing", "Sprints"];
const NAV_LINKS = [
  { href: "#live-demo", label: "Interactive Demo" },
  { href: "#bento-features", label: "Capabilities" },
  { href: "#presence-card", label: "Live Presence" },
] as const;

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

  const spotlightBackground = useMotionTemplate`radial-gradient(480px circle at ${mouseX}px ${mouseY}px, rgba(67, 56, 202, 0.045), transparent 65%)`;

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

      {/* Animated Shooting Light Beams Across Top — Original Left Side */}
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

      {/* Animated Shooting Light Beams Across Top — Exact Symmetrical Mirror on Right Side */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-72 -scale-x-100 overflow-hidden"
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

          <div className="hidden items-center gap-1.5 text-xs font-medium text-zinc-400 md:flex">
            {NAV_LINKS.map((item) => (
              <motion.a
                key={item.href}
                href={item.href}
                whileHover={{ y: -2, scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 420, damping: 24 }}
                className="inline-flex items-center rounded-full border border-transparent px-3.5 py-1.5 transition-all duration-200 hover:border-white/15 hover:bg-white/[0.08] hover:text-white hover:shadow-[0_4px_16px_rgba(0,0,0,0.4)] hover:backdrop-blur-md"
              >
                {item.label}
              </motion.a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {hasSession ? (
              <GlowButton
                href="/dashboard"
                variant="primary"
                className="gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
              >
                <span>Continue to Workspace</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </GlowButton>
            ) : (
              <>
                <GlowButton
                  href="/login"
                  variant="ghost"
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium"
                >
                  Sign In
                </GlowButton>
                <GlowButton
                  href="/register"
                  variant="primary"
                  className="gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
                >
                  <span>Get Started Free</span>
                </GlowButton>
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
          className="animated-gradient-border inline-flex rounded-full p-[1px] shadow-[0_8px_32px_-12px_rgba(99,102,241,0.55)]"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full bg-[#050509]/95 px-4 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-2xl">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/75 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gradient-to-tr from-indigo-400 to-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
            </span>
            <span className="text-white">NexusAI Engine</span>
            <span className="text-zinc-600">•</span>
            <span className="text-zinc-400">Real-Time Sprint Intelligence</span>
          </div>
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
          <GlowButton
            href={hasSession ? "/dashboard" : "/register"}
            variant="primary"
            className="rounded-full px-7 py-3.5 text-sm font-semibold"
          >
            <span>
              {hasSession ? "Continue to Workspace" : "Get Started Free"}
            </span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </GlowButton>

          <GlowButton
            href="#live-demo"
            variant="glass"
            className="rounded-full px-6 py-3.5 text-sm font-medium"
          >
            <Play className="h-3.5 w-3.5 fill-indigo-400 text-indigo-400 transition-transform duration-200 group-hover:scale-110" />
            <span>Try Live AI Demo</span>
          </GlowButton>
        </motion.div>

        {/* 3D Tilt Interactive Live Kanban & AI Demo Widget + 3D Glass Sculpture */}
        <InteractiveHeroPreview heroImageSrc={heroImageSrc} />
      </div>
    </section>
  );
}
