"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { hasStoredAuthToken, useAuthStore } from "@/store/useAuthStore";

export default function HomePage() {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    const sessionToken =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem("token")
        : null;
    const isLoggedIn = Boolean(sessionToken || token || hasStoredAuthToken());
    const target = isLoggedIn ? "/dashboard" : "/login";

    router.replace(target);

    const fallbackTimer = window.setTimeout(() => {
      if (window.location.pathname === "/") {
        window.location.replace(target);
      }
    }, 250);

    return () => window.clearTimeout(fallbackTimer);
  }, [token, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FAFAFA] dark:bg-[#09090B]">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6366F1]/15 ring-1 ring-[#6366F1]/40 shadow-glow">
        <Sparkles className="h-5 w-5 text-[#6366F1]" />
      </div>
      <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin text-[#6366F1]" />
        <span>Loading NexusAI...</span>
      </div>
    </div>
  );
}
