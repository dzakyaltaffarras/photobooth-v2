/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#FFF6EE",
        pastelPink: "#FFD1DC",
        roseVintage: "#F497B6",
        darkCocoa: "#3D2B2E",
      },
      fontFamily: {
        mono: ["'Courier New'", "Courier", "monospace"],
        sans: ["system-ui", "-apple-system", "sans-serif"],
      },
      keyframes: {
        printerPrint: {
          "0%": {
            transform: "translateY(-100%)",
            opacity: "0",
          },
          "15%": {
            opacity: "1",
          },
          "100%": {
            transform: "translateY(0%)",
            opacity: "1",
          },
        },
        flashFade: {
          "0%": { opacity: "0.95" },
          "100%": { opacity: "0" },
        },
      },
      animation: {
        printer: "printerPrint 2.2s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        flash: "flashFade 0.45s ease-out forwards",
      },
    },
  },
  plugins: [],
};
