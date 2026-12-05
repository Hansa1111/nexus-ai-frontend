import { cn, getInitials } from "@/lib/utils";

interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  isOnline?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "h-5 w-5 text-[9px]",
  sm: "h-7 w-7 text-[11px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
};

const DOT_SIZE_CLASSES: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "h-1.5 w-1.5 -bottom-0.5 -right-0.5 ring-[1.5px]",
  sm: "h-2 w-2 bottom-0 right-0 ring-2",
  md: "h-2.5 w-2.5 bottom-0 right-0 ring-2",
  lg: "h-2.5 w-2.5 bottom-0 right-0 ring-2",
};

export function Avatar({
  name,
  avatarUrl,
  size = "sm",
  isOnline = false,
  className,
}: AvatarProps) {
  const core = avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarUrl}
      alt={name}
      className={cn(
        "rounded-full object-cover ring-1 ring-zinc-300 dark:ring-[#27272A]",
        SIZE_CLASSES[size],
        className
      )}
    />
  ) : (
    <div
      title={isOnline ? `${name} (Online)` : name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6366F1]/25 to-indigo-500/10 font-mono font-semibold text-indigo-600 dark:text-indigo-300 ring-1 ring-[#6366F1]/35",
        SIZE_CLASSES[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );

  if (!isOnline) {
    return core;
  }

  return (
    <span
      title={`${name} (Online)`}
      className="relative inline-flex shrink-0 items-center justify-center"
    >
      {core}
      <span
        aria-label="Online"
        className={cn(
          "absolute rounded-full bg-[#10B981] ring-white shadow-[0_0_8px_rgba(16,185,129,0.85)] dark:ring-[#0C0C0F]",
          DOT_SIZE_CLASSES[size]
        )}
      />
    </span>
  );
}
