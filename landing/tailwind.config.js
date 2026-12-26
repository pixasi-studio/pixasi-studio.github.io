/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* The field, and the layered ink surfaces the long-form content sits on.
           Every surface is derived from the crimson field with light pulled out,
           so the entire page reads as one continuous material. */
        crimson: { DEFAULT: "#c61130", bright: "#e62d4d", deep: "#8a0c20", dark: "#5f0716" },
        ink: { DEFAULT: "#150409", elevated: "#1d070e", deep: "#0c0205", line: "#3a1119" },
        paper: { DEFAULT: "#f7f2ee", muted: "#d9cbc4" },
      },
      fontFamily: {
        /* The display face: self-hosted Archivo carries a variable width axis
           up to 125%, matching the notebook's own display face with zero
           external requests. */
        podium: ["Archivo", "Archivo Expanded", "Helvetica Neue", "Arial", "sans-serif"],
        inter: ["Inter", "system-ui", "Helvetica Neue", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};
