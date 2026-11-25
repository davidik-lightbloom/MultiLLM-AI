/** @type {import('tailwindcss').Config} */

// Design system: monochrome "ink" surfaces with one blue accent, Geist type.
// Every colour below is a CSS variable (see globals.css) so the same class
// names render in both themes. Use `ink-*` (neutral scale) and `accent` in new
// code. Do not reach for raw hex values or purple/pink: one accent, on purpose.
const rgb = (name) => `rgb(var(--${name}) / <alpha-value>)`;

const ink = Object.fromEntries(
  [50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((step) => [step, rgb(`ink-${step}`)]),
);

// The dashboard and auth pages were written against Tailwind's `slate`. Pointing
// the scale at the same variables gives them dark mode without per-file edits.
// 50-500 share the ink steps; 600-900 are text colours with their own tokens.
const slate = {
  50: ink[50],
  100: ink[100],
  200: ink[200],
  300: ink[300],
  400: ink[400],
  500: ink[500],
  600: rgb("slate-600"),
  700: rgb("slate-700"),
  800: rgb("slate-800"),
  900: rgb("slate-900"),
};

module.exports = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // `white` is the page surface, not literal white: it flips with the
        // theme so `bg-white` cards and `ring-offset-white` stay correct.
        // For text that must stay white on a coloured fill use `text-on-accent`.
        white: rgb("surface"),
        "on-accent": "#ffffff",
        ink,
        slate,
        accent: {
          50: rgb("accent-50"),
          100: rgb("accent-100"),
          400: rgb("accent-400"),
          500: rgb("accent-500"),
          600: rgb("accent-600"),
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        // Hairline ring + soft drop, the way Vercel cards sit on the page.
        card: "0 0 0 1px rgb(var(--ink-200)), 0 1px 2px rgb(0 0 0 / 0.04)",
        "card-hover": "0 0 0 1px rgb(var(--ink-300)), 0 4px 12px rgb(0 0 0 / 0.06)",
      },
      keyframes: {
        "lane-sweep": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(250%)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "lane-sweep": "lane-sweep 1.6s cubic-bezier(0.4, 0, 0.2, 1) infinite",
        "fade-up": "fade-up 0.4s ease-out both",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
