"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { getStoredAuthToken, useAuthStore } from "@/store/useAuthStore";

export function LandingFooterCta() {
  const token = useAuthStore((state) => state.token);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    const syncSessionState = () => {
      setHasSession(Boolean(getStoredAuthToken()));
    };

    syncSessionState();
    window.addEventListener("pageshow", syncSessionState);
    window.addEventListener("focus", syncSessionState);
    return () => {
      window.removeEventListener("pageshow", syncSessionState);
      window.removeEventListener("focus", syncSessionState);
    };
  }, [token]);

  return (
    <>
      <section className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="animated-gradient-border rounded-3xl p-[1px] shadow-[0_24px_80px_-28px_rgba(99,102,241,0.45)]"
        >
          <div className="relative overflow-hidden rounded-[23px] bg-[#08080D] px-6 py-14 text-center sm:px-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_0%,rgba(99,102,241,0.22)_0%,transparent_70%)]"
            />
            <div className="relative mx-auto max-w-xl">
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-indigo-500/35 bg-indigo-500/10 px-3 py-1 font-mono text-[10px] text-indigo-300">
                <Sparkles className="h-3 w-3" />
                <span>Ready in 30 seconds · Zero credit card</span>
              </div>
              <h2 className="bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-4xl">
                Build your AI-powered sprint cockpit today.
              </h2>
              <p className="mt-3 text-sm text-zinc-400">
                Create a workspace with default columns, live Socket.io
                presence, RBAC permissions, and Gemini 3.8 Flash Co-Pilot.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={hasSession ? "/dashboard" : "/register"}
                  prefetch={true}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#6366F1] via-violet-500 to-indigo-500 px-7 py-3 text-sm font-semibold text-white shadow-[0_0_32px_-6px_rgba(99,102,241,0.9)] transition-all hover:brightness-110"
                >
                  <span>
                    {hasSession
                      ? "Continue to Workspace"
                      : "Get Started Free"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!hasSession && (
                  <Link
                    href="/login"
                    prefetch={true}
                    className="rounded-full border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-white/[0.08] py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" tone="light" />
            <span className="text-zinc-500">· AI-Powered Collaborative Workspace</span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px] text-zinc-500">
            <span>Gemini 3.8 Flash</span>
            <span>·</span>
            <span>Socket.io Presence</span>
            <span>·</span>
            <span>RBAC Ready</span>
          </div>
        </div>
      </footer>
    </>
  );
}
