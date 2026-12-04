import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        obsidian: "#09090B",
        surface: "#18181B",
        borderDark: "#27272A",
        indigoElectric: "#6366F1",
      },
      boxShadow: {
        glow: "0 0 24px -6px rgba(99, 102, 241, 0.45)",
        card: "0 1px 0 0 rgba(255, 255, 255, 0.04) inset, 0 12px 32px -12px rgba(0, 0, 0, 0.6)",
      },
      backgroundImage: {
        "radial-indigo":
          "radial-gradient(60% 50% at 50% 0%, rgba(99, 102, 241, 0.16) 0%, rgba(9, 9, 11, 0) 100%)",
      },
    },
  },
  plugins: [],
};

export default config;

