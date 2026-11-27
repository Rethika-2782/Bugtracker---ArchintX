/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: '#F5F0E6',
        cream: '#FFFCF5',
        burgundy: {
          DEFAULT: '#641E2B',
          dark: '#48131D',
          light: '#822738'
        },
        charcoal: {
          DEFAULT: '#202020',
          dark: '#141414',
          light: '#2D2D2D'
        },
        gold: {
          DEFAULT: '#B69A62',
          light: '#CDB788',
          dark: '#937843'
        },
        espresso: '#332923',
        status: {
          green: '#2A5A3B',
          amber: '#8F6612',
          red: '#7D1C24',
          grey: '#595959'
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'luxury': '0 4px 20px -2px rgba(32, 32, 32, 0.08), 0 2px 6px -1px rgba(32, 32, 32, 0.04)',
        'luxury-hover': '0 10px 25px -3px rgba(100, 30, 43, 0.15), 0 4px 10px -2px rgba(182, 154, 98, 0.12)',
      }
    },
  },
  plugins: [],
}
