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
        paper: {
          DEFAULT: "#FAF6EE",
          card: "#FFFDF9",
          muted: "#F2EADF",
          border: "#E2D7C5",
        },
        ink: {
          DEFAULT: "#1E1B18",
          muted: "#574F47",
          subtle: "#786E64",
        },
        terracotta: {
          DEFAULT: "#C24E2D",
          hover: "#A53F22",
          soft: "#FCEEE9",
          border: "#EABFB2",
        },
        forest: {
          DEFAULT: "#265C42",
          soft: "#EBF5EF",
          border: "#B7D9C6",
        },
        ochre: {
          DEFAULT: "#9A6315",
          soft: "#FDF4E3",
          border: "#EBD3A5",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "Noto Sans",
          "var(--font-devanagari)",
          "var(--font-telugu)",
          "var(--font-tamil)",
          "var(--font-kannada)",
          "var(--font-malayalam)",
          "var(--font-bengali)",
          "var(--font-gujarati)",
          "var(--font-gurmukhi)",
          "var(--font-oriya)",
          "system-ui",
          "sans-serif",
        ],
        devanagari: ["var(--font-devanagari)", "Noto Sans Devanagari", "sans-serif"],
        telugu: ["var(--font-telugu)", "Noto Sans Telugu", "sans-serif"],
        tamil: ["var(--font-tamil)", "Noto Sans Tamil", "sans-serif"],
        kannada: ["var(--font-kannada)", "Noto Sans Kannada", "sans-serif"],
        malayalam: ["var(--font-malayalam)", "Noto Sans Malayalam", "sans-serif"],
        bengali: ["var(--font-bengali)", "Noto Sans Bengali", "sans-serif"],
        gujarati: ["var(--font-gujarati)", "Noto Sans Gujarati", "sans-serif"],
        gurmukhi: ["var(--font-gurmukhi)", "Noto Sans Gurmukhi", "sans-serif"],
        oriya: ["var(--font-oriya)", "Noto Sans Oriya", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
