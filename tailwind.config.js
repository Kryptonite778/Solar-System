/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        cosmos: {
          950: "#02040a",
          900: "#060b16",
          800: "#0b1324",
          700: "#101a31",
          400: "#7cc7ff",
          300: "#b6ddff",
          200: "#eaf5ff",
          gold: "#f3c778"
        }
      },
      fontFamily: {
        display: ["Georgia", "Times New Roman", "serif"],
        sans: ["Segoe UI", "Arial", "sans-serif"]
      },
      boxShadow: {
        glass: "0 25px 80px rgba(0, 0, 0, 0.35)"
      },
      backgroundImage: {
        "space-radial":
          "radial-gradient(circle at 20% 20%, rgba(124, 199, 255, 0.15), transparent 28%), radial-gradient(circle at 80% 15%, rgba(243, 199, 120, 0.12), transparent 24%), linear-gradient(180deg, #02040a 0%, #07101d 55%, #03050a 100%)"
      }
    }
  },
  plugins: []
};
