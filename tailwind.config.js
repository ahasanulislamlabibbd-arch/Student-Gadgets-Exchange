/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071124',
          900: '#0B1D3A',
          800: '#132B52',
          700: '#1E3A6D'
        },
        electric: {
          500: '#2563EB',
          400: '#3B82F6',
          600: '#1D4ED8'
        },
        royal: {
          500: '#7C3AED',
          600: '#6D28D9',
          400: '#8B5CF6'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(11, 29, 58, 0.12)',
        glow: '0 10px 30px -5px rgba(37, 99, 235, 0.35)'
      }
    }
  },
  plugins: []
};
