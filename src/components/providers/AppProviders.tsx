"use client";

import { useEffect } from "react";
import { Toaster } from "sonner";
import { useThemeStore } from "@/store/useThemeStore";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <>
      {children}
      <Toaster
        theme={theme}
        position="bottom-right"
        richColors
        toastOptions={{
          classNames: {
            toast:
              "!bg-white dark:!bg-[#18181B] !border !border-zinc-200 dark:!border-[#27272A] !text-zinc-900 dark:!text-zinc-100 !shadow-xl",
            description: "!text-zinc-500 dark:!text-zinc-400",
          },
        }}
      />
    </>
  );
}

