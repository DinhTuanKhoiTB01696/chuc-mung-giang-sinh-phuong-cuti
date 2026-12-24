/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        script: ['"Dancing Script"', 'cursive'],
      },
      colors: {
        champagne: '#ffd782',
        starlight: '#fff6e5',
        rose: { glow: '#ff7aa8' },
        ice: '#8ec5ff',
        void: '#030510',
      },
    },
  },
  plugins: [],
};
