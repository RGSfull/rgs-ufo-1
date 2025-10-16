import type { Config } from "tailwindcss";

export default {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rg: {
          bg: "#0d0b0c",
          glass: "#141215",
          stroke: "#3b2b30",
          gold: "#e7b7a9",
          rose: "#d0777b",
        },
      },
      boxShadow: {
        rg: "0 10px 30px rgba(231,183,169,0.08)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
} satisfies Config;
