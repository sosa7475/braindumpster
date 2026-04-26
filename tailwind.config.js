/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: {
          900: "#0A0A0A",
          800: "#121212",
          700: "#1A1A1A",
          600: "#222222",
          500: "#2D2D2D",
        },
        bone: "#F5F1E8",
        mute: "#8B8B8B",
        accent: "#F5A623",
        accentAlt: "#6C63FF",
        glow: "rgba(245, 166, 35, 0.18)",
      },
      fontFamily: {
        mono: ["SpaceMono", "monospace"],
        serif: ["Fraunces", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "16px",
      },
    },
  },
  plugins: [],
};
