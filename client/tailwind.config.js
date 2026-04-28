/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        shell: "#dfe4ea",
      },
      boxShadow: {
        neu: "18px 18px 36px #c2c7cd, -18px -18px 36px #fcffff",
        "neu-inset": "inset 10px 10px 20px #c4c9cf, inset -10px -10px 20px #faffff",
      },
    },
  },
  plugins: [],
};
