import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // RISA Design System extracted from RISA_Sponsorship_Growth_Rebuilt_3_Slides.pdf
        bg: {
          main: "#F6F4EF",       // Warm Alabaster / Off-White slide canvas
          sidebar: "#16232E",    // Deep Slate Navy structural bar
          panel: "#FFFFFF",      // Clean crisp white card surface
          secondary: "#EFECE4",  // Subtle warm muted surface
        },
        border: {
          DEFAULT: "#E0DDD4",    // Clean subtle hairline
          light: "#EBE8E0",
        },
        accent: {
          DEFAULT: "#0F766E",    // Deep Teal (primary PDF accent)
          hover: "#0D655E",
          muted: "rgba(15,118,110,0.10)",
        },
        success: {
          DEFAULT: "#15803D",    // Positive status green
          muted: "rgba(21,128,61,0.10)",
        },
        warning: {
          DEFAULT: "#B45309",    // Warm Amber/Ochre for attention/collection
          muted: "rgba(180,83,9,0.10)",
        },
        danger: {
          DEFAULT: "#B91C1C",    // Genuine risk / overdue crimson
          muted: "rgba(185,28,28,0.10)",
        },
        info: {
          DEFAULT: "#1E4E79",    // Slate Blue from PDF secondary panels
          muted: "rgba(30,78,121,0.10)",
        },
        text: {
          primary: "#16232E",    // Deep Charcoal Navy
          secondary: "#475569",  // Slate Grey
          muted: "#64748B",      // Muted Neutral Grey
        },
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "SF Pro Display", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      spacing: {
        sidebar: "236px",
        "sidebar-collapsed": "60px",
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "6px",
        md: "6px",
        lg: "8px",
      },
      boxShadow: {
        panel: "0 1px 2px rgba(22,35,46,0.04)",
        dropdown: "0 8px 24px rgba(22,35,46,0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
