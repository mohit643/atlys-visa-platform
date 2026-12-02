/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14233b",
        muted: "#66758d",
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          500: "#3478f6",
          600: "#2463eb",
          700: "#1d4ed8"
        }
      },
      boxShadow: {
        card: "0 12px 36px rgba(20, 35, 59, .08)",
        float: "0 18px 54px rgba(30, 64, 175, .14)"
      }
    }
  },
  plugins: []
};
