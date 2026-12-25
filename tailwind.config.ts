import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx,html}", "./public/js/**/*.js"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "sans-serif"],
        serif: ['"Amiri"', "serif"],
      },
      colors: {
        cream: "#faf9f5",
        emeraldDeep: "#064e3b",
        emeraldPrimary: "#047857",
        raPurple: "#7e22ce",
      },
    },
  },
  plugins: [],
} satisfies Config;
