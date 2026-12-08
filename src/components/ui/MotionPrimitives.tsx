"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  type HTMLMotionProps,
  type Transition,
} from "framer-motion";
import { cn } from "@/lib/utils";

export const SPRING_TRANSITION: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 24,
};

interface FadeInUpProps extends HTMLMotionProps<"div"> {
  delay?: number;
  distance?: number;
  inView?: boolean;
}

export function FadeInUp({
  children,
  className,
  delay = 0,
  distance = 18,
  inView = false,
  ...props
}: FadeInUpProps) {
  if (inView) {
    return (
      <motion.div
        initial={{ opacity: 0, y: distance }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ ...SPRING_TRANSITION, delay }}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: distance }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING_TRANSITION, delay }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

interface StaggerContainerProps extends HTMLMotionProps<"div"> {
  staggerDelay?: number;
  inView?: boolean;
}

export function StaggerContainer({
  children,
  className,
  staggerDelay = 0.06,
  inView = false,
  ...props
}: StaggerContainerProps) {
  const variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: staggerDelay,
      },
    },
  };

  if (inView) {
    return (
      <motion.div
        variants={variants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      animate="visible"
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  ...props
}: HTMLMotionProps<"div">) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: SPRING_TRANSITION,
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

interface HoverGlowCardProps extends HTMLMotionProps<"div"> {
  glowColor?: "indigo" | "emerald" | "amber" | "violet";
}

const GLOW_RING_CLASSES: Record<
  NonNullable<HoverGlowCardProps["glowColor"]>,
  string
> = {
  indigo:
    "hover:border-[#6366F1]/45 hover:shadow-[0_12px_36px_-14px_rgba(99,102,241,0.35)]",
  emerald:
    "hover:border-emerald-500/45 hover:shadow-[0_12px_36px_-14px_rgba(16,185,129,0.3)]",
  amber:
    "hover:border-amber-500/45 hover:shadow-[0_12px_36px_-14px_rgba(245,158,11,0.28)]",
  violet:
    "hover:border-violet-500/45 hover:shadow-[0_12px_36px_-14px_rgba(139,92,246,0.35)]",
};

export function HoverGlowCard({
  children,
  className,
  glowColor = "indigo",
  ...props
}: HoverGlowCardProps) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={SPRING_TRANSITION}
      className={cn(
        "linear-card transition-[border-color,box-shadow] duration-200",
        GLOW_RING_CLASSES[glowColor],
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  className?: string;
}

export function AnimatedCounter({
  value,
  decimals = 0,
  suffix = "",
  prefix = "",
  duration = 0.75,
  className,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const previousRef = useRef(0);

  useEffect(() => {
    const startValue = previousRef.current;
    const controls = animate(startValue, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
      onComplete: () => {
        previousRef.current = value;
      },
    });

    return () => controls.stop();
  }, [value, duration]);

  const formatted =
    decimals > 0
      ? (Math.round(displayValue * 10 ** decimals) / 10 ** decimals).toFixed(
          decimals
        )
      : String(Math.round(displayValue));

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
