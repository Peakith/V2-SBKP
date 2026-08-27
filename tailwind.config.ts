import type { Config } from "tailwindcss";

/**
 * Studio Brutaal design tokens — ported 1:1 from the V1 prototype.
 * Dark / cinematic / editorial. Yellow (#DFDC00) is reserved for
 * current-state, action-required, CTA and important status only.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0A0A08", // ground — near-black, faint warm bias
          2: "#121210", // elevated surface
          3: "#1A1A16", // card hover / raised
        },
        paper: {
          DEFAULT: "#F2F1E9", // off-white
          dim: "#A8A79C", // warm mid grey
          faint: "#6E6D62", // warm faint grey
        },
        yellow: {
          DEFAULT: "#DFDC00", // Studio Brutaal geel
        },
        line: {
          DEFAULT: "rgba(242,241,233,0.12)",
          strong: "rgba(242,241,233,0.22)",
        },
      },
      fontFamily: {
        display: ['"Archivo Expanded"', '"Archivo"', "sans-serif"],
        sans: ['"Archivo"', "system-ui", "sans-serif"],
        mono: ['"Space Mono"', "ui-monospace", "monospace"],
      },
      letterSpacing: {
        label: "0.22em",
      },
      maxWidth: {
        content: "1180px",
      },
      keyframes: {
        pulse: {
          "0%": { boxShadow: "0 0 0 0 rgba(223,220,0,0.5)" },
          "70%": { boxShadow: "0 0 0 9px rgba(223,220,0,0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(223,220,0,0)" },
        },
        fadein: {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "none" },
        },
        modalin: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "none" },
        },
      },
      animation: {
        pulse: "pulse 2.4s infinite",
        fadein: "fadein 0.3s ease",
        modalin: "modalin 0.25s ease",
      },
    },
  },
  plugins: [],
};

export default config;
