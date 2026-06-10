/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#0F172A',
          50:  '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          900: '#0F172A',
        },
        accent: {
          DEFAULT: '#7C3AED',
          light: '#8B5CF6',
          dark:  '#6D28D9',
        },
        surface: {
          DEFAULT: '#1E293B',
          light:   '#334155',
          border:  '#334155',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

