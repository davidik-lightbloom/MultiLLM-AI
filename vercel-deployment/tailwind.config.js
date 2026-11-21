/** @type {import('tailwindcss').Config} */

// Design system: monochrome "ink" surfaces with one blue accent, Geist type.
// Use `ink-*` (neutral scale) and `accent` in new code.
const ink = {
  50: "#fafafa",
  100: "#f5f5f5",
  200: "#e5e5e5",
  300: "#d4d4d4",
  400: "#a3a3a3",
  500: "#737373",
  600: "#171717",
  700: "#0a0a0a",
  800: "#0a0a0a",
  900: "#000000",
};

module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink,
        accent: {
          50: "#eff6ff",
          100: "#dbeafe",
          500: "#0070f3",
          600: "#0060d1",
        },
        // Legacy alias. The pre-redesign brand colour was purple and ~130 class
        // uses of it still live in the dashboard and auth pages. Pointing it at
        // the ink scale gives those pages the new look without touching every
        // file; migrate them to `ink-*` as they are next edited.
        purple: ink,
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
