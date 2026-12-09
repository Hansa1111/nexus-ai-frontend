"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  compact?: boolean;
  iconOnly?: boolean;
  tone?: "auto" | "light";
  href?: string | null;
  className?: string;
}

const SIZE_CLASSES: Record<
  NonNullable<BrandLogoProps["size"]>,
  { box: string; text: string }
> = {
  sm: { box: "h-8 w-8 rounded-lg", text: "text-sm" },
  md: { box: "h-9 w-9 rounded-xl", text: "text-base" },
  lg: { box: "h-11 w-11 rounded-xl", text: "text-lg" },
};

export function BrandLogo({
  size = "md",
  compact = false,
  iconOnly = false,
  tone = "auto",
  href = "/",
  className,
}: BrandLogoProps) {
  const hideWordmark = compact || iconOnly;
  const dims = SIZE_CLASSES[size];

  const content = (
    <>
      <span
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#09090D] shadow-md shadow-indigo-500/20",
          dims.box
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/nexusai-logo.png"
          alt="NexusAI Logo"
          className="h-full w-full object-cover"
        />
      </span>

      {!hideWordmark && (
        <span
          className={cn(
            "truncate font-semibold tracking-tight",
            dims.text
          )}
        >
          <span
            className={cn(
              tone === "light"
                ? "bg-gradient-to-b from-white to-zinc-300 bg-clip-text text-transparent"
                : "text-zinc-900 dark:bg-gradient-to-b dark:from-white dark:to-zinc-300 dark:bg-clip-text dark:text-transparent"
            )}
          >
            Nexus
          </span>
          <span className="bg-gradient-to-r from-cyan-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent">
            AI
          </span>
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        prefetch={true}
        title="NexusAI Home"
        className={cn(
          "inline-flex items-center gap-2.5 select-none cursor-pointer transition-opacity hover:opacity-90",
          className
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      {content}
    </span>
  );
}
