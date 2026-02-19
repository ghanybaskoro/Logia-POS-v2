/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2D8CF0',
          light: '#5BA8F5',
          dark: '#1A6FC4',
        },
        secondary: '#0D1B2A',
        accent: '#42B4F5',
        background: '#0F1923',
        surface: {
          DEFAULT: '#162433',
          elevated: '#1C2E42',
        },
        'text-primary': '#E8F1FA',
        'text-secondary': '#8BA3BC',
        border: '#253545',
        error: '#EF4444',
        warning: '#F59E0B',
        success: '#22C55E',
        info: '#3B82F6',
      },
      fontFamily: {
        sans: ["'Inter'", "'Segoe UI'", "'Roboto'", 'sans-serif'],
      },
      fontSize: {
        base: '16px',
      },
      borderRadius: {
        DEFAULT: '10px',
        sm: '6px',
        lg: '14px',
        full: '9999px',
      },
      boxShadow: {
        sm: '0 1px 3px rgba(0,0,0,0.3)',
        md: '0 4px 8px rgba(0,0,0,0.35)',
        lg: '0 10px 20px rgba(0,0,0,0.4)',
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #1A6FC4, #42B4F5)',
      },
    },
  },
  plugins: [],
};
