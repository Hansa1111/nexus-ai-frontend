"use client";

import confetti from "canvas-confetti";

const BRAND_CONFETTI_COLORS = ["#6366F1", "#A855F7", "#22D3EE", "#818CF8"];

const prefersReducedMotion = (): boolean => {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

/**
 * Tasteful burst when a task is completed / moved into the Done column.
 */
export function fireTaskDoneConfetti(): void {
  if (prefersReducedMotion()) return;

  void confetti({
    particleCount: 56,
    spread: 68,
    startVelocity: 34,
    ticks: 160,
    scalar: 0.9,
    origin: { x: 0.5, y: 0.68 },
    colors: BRAND_CONFETTI_COLORS,
    disableForReducedMotion: true,
  });
}

/**
 * Rich celebratory twin-burst when the AI Meeting-to-Board Generator
 * successfully bulk-creates tasks on the board.
 */
export function fireAiBulkCreateConfetti(): void {
  if (prefersReducedMotion()) return;

  void confetti({
    particleCount: 48,
    angle: 60,
    spread: 62,
    startVelocity: 42,
    origin: { x: 0.15, y: 0.65 },
    colors: BRAND_CONFETTI_COLORS,
    disableForReducedMotion: true,
  });

  void confetti({
    particleCount: 48,
    angle: 120,
    spread: 62,
    startVelocity: 42,
    origin: { x: 0.85, y: 0.65 },
    colors: BRAND_CONFETTI_COLORS,
    disableForReducedMotion: true,
  });

  window.setTimeout(() => {
    void confetti({
      particleCount: 36,
      spread: 80,
      startVelocity: 30,
      scalar: 0.85,
      origin: { x: 0.5, y: 0.58 },
      colors: BRAND_CONFETTI_COLORS,
      disableForReducedMotion: true,
    });
  }, 160);
}
