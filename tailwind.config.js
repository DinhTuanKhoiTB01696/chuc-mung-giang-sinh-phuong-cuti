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
        plum: '#0b0610',
        obsidian: '#040308',
        cream: '#faf3f0',
        espresso: '#2b1e21',
        champagne: '#f5d293',
        rosegold: '#e8a0b0',
        blush: {
          50: '#fff5f8',
          100: '#ffe4ee',
          200: '#ffc7dc',
          300: '#ff9ec2',
          400: '#f472a2',
          500: '#e25287',
        },
      },
    },
  },
  plugins: [],
};
