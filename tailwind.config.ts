import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#1E40AF",
          light: "#3B82F6",
          dark: "#1A2F6B",
        },
        secondary: {
          DEFAULT: "#10B981",
          light: "#34D399",
          dark: "#047857",
        },
        warning: {
          DEFAULT: "#F59E0B",
          dark: "#D97706",
        },
        accent: {
          teal: "#0EA5E9",
          indigo: "#4C1D95",
        },
        neutral: {
          50: "#F8FAFC",
          100: "#F1F5F9",
          200: "#E2E8F0",
          300: "#CBD5F5",
          400: "#94A3B8",
          500: "#64748B",
          600: "#475569",
          700: "#334155",
          800: "#1F2937",
          900: "#0F172A",
        },
      },
      fontFamily: {
        display: ["var(--font-inter)", "var(--font-noto)"],
        sans: ["var(--font-inter)", "var(--font-noto)", "system-ui"],
        devanagari: ["var(--font-noto)"],
      },
      boxShadow: {
        "card-lg": "0 25px 50px -12px rgba(30, 64, 175, 0.15)",
        subtle: "0 10px 30px -10px rgba(15, 23, 42, 0.15)",
      },
      backgroundImage: {
        "hero-gradient":
          "radial-gradient(circle at top left, rgba(59, 130, 246, 0.25), transparent 60%), radial-gradient(circle at bottom right, rgba(16, 185, 129, 0.2), transparent 55%)",
      },
      keyframes: {
        pulseSlow: {
          "0%, 100%": { opacity: 0.3 },
          "50%": { opacity: 1 },
        },
        scroll: {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(-50%)" },
        },
      },
      animation: {
        "pulse-slow": "pulseSlow 4s ease-in-out infinite",
        scroll: "scroll 20s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
