/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        midnight: {
          bg: '#212020',
          card: '#2C2B2B',
          elevated: '#393838',
          border: '#4A4848',
          text: '#F6F9FC',
        },
        daylight: {
          bg: '#F6F9FC',
          card: '#FFFFFF',
          elevated: '#EDF1F6',
          border: '#DEE4EC',
          ink: '#393838',
        },
        brand: {
          DEFAULT: 'rgb(var(--brand-rgb) / <alpha-value>)',
          dark: 'rgb(var(--brand-dark-rgb) / <alpha-value>)',
          ink: 'rgb(var(--brand-ink-rgb) / <alpha-value>)',
        },
        emeraldAccent: '#28C76F',
        amberAccent: '#FF9F43',
        coralAccent: '#EA5455',
        cyanAccent: '#00CFE8',
      },
      boxShadow: {
        glow: '0 8px 24px -4px rgba(245, 83, 27, 0.36)',
        card: '0 4px 20px rgba(0, 0, 0, 0.28)',
        lightCard: '0 4px 20px rgba(57, 56, 56, 0.06)',
      },
    },
  },
  plugins: [],
};
