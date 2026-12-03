import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F4F3F1",
        ink: "#262628",
        charcoal: { DEFAULT: "#3A3A3C", dark: "#2B2B2D" },
        brand: { DEFAULT: "#D94A1E", dark: "#B33813", soft: "#FCE6DC" },
        saffron: { DEFAULT: "#F2A900", soft: "#FFF1CC" },
        tomato: { DEFAULT: "#D64545", soft: "#FBE3E3" },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
