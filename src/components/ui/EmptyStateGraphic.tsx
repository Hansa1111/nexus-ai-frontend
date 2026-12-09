import { cn } from "@/lib/utils";

interface EmptyStateGraphicProps {
  title: string;
  subtitle?: string;
  compact?: boolean;
  className?: string;
}

export function EmptyStateGraphic({
  title,
  subtitle,
  compact = false,
  className,
}: EmptyStateGraphicProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200/80 px-4 text-center dark:border-white/[0.06] dark:bg-white/[0.015]",
        compact ? "py-5" : "py-8",
        className
      )}
    >
      <svg
        width={compact ? 56 : 76}
        height={compact ? 44 : 58}
        viewBox="0 0 76 58"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-2.5 opacity-90"
      >
        <defs>
          <radialGradient id="emptyGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="38" cy="30" rx="32" ry="22" fill="url(#emptyGlow)" />
        {/* Back layered card */}
        <rect
          x="16"
          y="10"
          width="44"
          height="28"
          rx="6"
          className="fill-zinc-100 stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        {/* Front layered card */}
        <rect
          x="11"
          y="18"
          width="48"
          height="30"
          rx="7"
          className="fill-white stroke-zinc-300 dark:fill-[#18181B] dark:stroke-zinc-700"
          strokeWidth="1.2"
        />
        <rect
          x="18"
          y="26"
          width="18"
          height="3.5"
          rx="1.75"
          className="fill-indigo-500/60"
        />
        <rect
          x="18"
          y="33"
          width="32"
          height="3"
          rx="1.5"
          className="fill-zinc-200 dark:fill-zinc-700"
        />
        <rect
          x="18"
          y="39"
          width="22"
          height="3"
          rx="1.5"
          className="fill-zinc-200/70 dark:fill-zinc-800"
        />
        <circle cx="52" cy="28" r="3.5" className="fill-indigo-500/25 stroke-indigo-400" strokeWidth="1.1" />
      </svg>

      <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
        {title}
      </p>
      {subtitle && (
        <p className="mt-1 max-w-xs text-[11px] text-zinc-400 dark:text-zinc-500">
          {subtitle}
        </p>
      )}
    </div>
  );
}
