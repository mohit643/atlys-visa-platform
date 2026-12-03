/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#10211F",
        muted: "#4A5B59",
        line: "#DCE5E3",
        canvas: "#F4F7F6",
        surface: "#FFFFFF",
        brand: {
          50: "#E8F2F1",
          100: "#D1E4E2",
          500: "#0B4F4A",
          600: "#0B4F4A",
          700: "#083E3A"
        },
        accent: "#F2A93B"
      },
      borderRadius: { card: "16px", button: "10px" },
      fontFamily: { sans: ["Inter", "Cairo", "IBM Plex Sans Arabic", "ui-sans-serif", "system-ui"] },
      boxShadow: {
        card: "0 12px 36px rgba(16, 33, 31, .07)",
        float: "0 18px 54px rgba(11, 79, 74, .14)"
      }
    }
  },
  plugins: []
};
