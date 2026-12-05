import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#111827",
        navy: "#101b33",
        canvas: "#f5f7fb",
        muted: "#8490a5",
        line: "#e8edf4",
        accent: "#5578f6"
      },
      boxShadow: {
        soft: "0 10px 35px rgba(22, 34, 60, 0.06)"
      }
    }
  },
  plugins: []
};

export default config;
