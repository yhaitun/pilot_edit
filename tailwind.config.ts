import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#18191f",
        panel: "#f8f7f4",
        line: "#dedbd2",
        accent: "#0f766e",
        coral: "#d6543f",
        butter: "#f4c95d"
      },
      boxShadow: {
        editor: "0 18px 45px rgba(24, 25, 31, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;
