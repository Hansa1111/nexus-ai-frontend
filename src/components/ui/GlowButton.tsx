"use client";

import {
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
  useCallback,
  useRef,
} from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export type GlowButtonVariant =
  | "primary"
  | "glass"
  | "secondary"
  | "ghost"
  | "emerald";

export interface GlowButtonProps {
  children: ReactNode;
  variant?: GlowButtonVariant;
  href?: string;
  prefetch?: boolean;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
  className?: string;
  title?: string;
  "aria-label"?: string;
}

const VARIANT_CLASSES: Record<GlowButtonVariant, string> = {
  primary:
    "border border-indigo-400/35 bg-gradient-to-r from-[#6366F1] via-violet-500 to-indigo-500 text-white shadow-[0_0_24px_-6px_rgba(99,102,241,0.75)] hover:border-indigo-300/60 hover:brightness-110 hover:shadow-[0_0_28px_rgba(99,102,241,0.55)]",
  glass:
    "border border-white/15 bg-white/[0.04] text-zinc-200 backdrop-blur-xl hover:border-indigo-300/60 hover:bg-white/[0.09] hover:text-white hover:shadow-[0_0_24px_rgba(99,102,241,0.35)]",
  secondary:
    "border border-zinc-200 bg-white text-zinc-700 hover:border-indigo-400/60 hover:bg-zinc-50 hover:text-zinc-950 hover:shadow-[0_0_20px_rgba(99,102,241,0.22)] dark:border-white/12 dark:bg-[#18181B] dark:text-zinc-200 dark:hover:border-indigo-300/60 dark:hover:bg-zinc-800/90 dark:hover:text-white dark:hover:shadow-[0_0_24px_rgba(99,102,241,0.35)]",
  ghost:
    "border border-transparent bg-transparent text-zinc-300 hover:border-indigo-300/35 hover:bg-white/[0.06] hover:text-white hover:shadow-[0_0_20px_rgba(99,102,241,0.25)]",
  emerald:
    "border border-emerald-400/35 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 text-white shadow-[0_0_22px_-6px_rgba(16,185,129,0.7)] hover:border-emerald-300/60 hover:brightness-110 hover:shadow-[0_0_28px_rgba(16,185,129,0.5)]",
};

const SPRING_BUTTON_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 24,
};

export function GlowButton({
  children,
  variant = "primary",
  href,
  prefetch = true,
  type = "button",
  disabled = false,
  onClick,
  className,
  title,
  "aria-label": ariaLabel,
}: GlowButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((event: MouseEvent<HTMLElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--x", `${event.clientX - rect.left}px`);
    el.style.setProperty("--y", `${event.clientY - rect.top}px`);
  }, []);

  const sharedClasses = cn(
    "group relative inline-flex select-none items-center justify-center gap-2 overflow-hidden transition-[border-color,box-shadow,background-color,color,filter] duration-200 focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50",
    VARIANT_CLASSES[variant],
    disabled && "pointer-events-none cursor-not-allowed opacity-60",
    className
  );

  const overlays = (
    <>
      {/* Cursor-Following Radial Spotlight Glow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(120px circle at var(--x, 50%) var(--y, 50%), rgba(255, 255, 255, 0.22), transparent 70%)",
        }}
      />
      {/* Diagonal Light-Sweep Shimmer on Hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/2 -translate-x-full -skew-x-[24deg] bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:translate-x-[340%] group-hover:opacity-100"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-[inherit]">
        {children}
      </span>
    </>
  );

  const motionProps = {
    whileHover: disabled ? undefined : { y: -1.5, scale: 1.015 },
    whileTap: disabled ? undefined : { scale: 0.98 },
    transition: SPRING_BUTTON_TRANSITION,
  };

  if (href) {
    const isInternalRoute = href.startsWith("/");
    return (
      <motion.div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        {...motionProps}
        className={cn(
          "inline-flex",
          className?.includes("w-full") && "w-full"
        )}
      >
        {isInternalRoute ? (
          <Link
            href={href}
            prefetch={prefetch}
            onClick={onClick as MouseEventHandler<HTMLAnchorElement> | undefined}
            title={title}
            aria-label={ariaLabel}
            className={sharedClasses}
          >
            {overlays}
          </Link>
        ) : (
          <a
            href={href}
            onClick={onClick as MouseEventHandler<HTMLAnchorElement> | undefined}
            title={title}
            aria-label={ariaLabel}
            className={sharedClasses}
          >
            {overlays}
          </a>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      {...motionProps}
      className={cn(
        "inline-flex",
        className?.includes("w-full") && "w-full"
      )}
    >
      <button
        type={type}
        disabled={disabled}
        onClick={onClick as MouseEventHandler<HTMLButtonElement> | undefined}
        title={title}
        aria-label={ariaLabel}
        className={sharedClasses}
      >
        {overlays}
      </button>
    </motion.div>
  );
}

export const MagneticGlowButton = GlowButton;
