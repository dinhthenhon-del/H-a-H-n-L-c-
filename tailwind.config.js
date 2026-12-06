/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Playfair Display"', '"Noto Serif"', 'Georgia', 'serif'],
        sans: ['"Be Vietnam Pro"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        imperial: {
          gold: '#D4AF37',
          red: '#8B1E1E',
          crimson: '#6B1111',
          jade: '#2E7D5B',
          parchment: '#F5E6C8',
          parchmentDark: '#E2C99B',
          wood: '#3E2415',
          woodLight: '#5C3822',
        }
      }
    },
  },
  plugins: [],
}

