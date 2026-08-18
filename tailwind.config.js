/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        emergency: {
          50: '#fff1f2',
          100: '#ffe0e3',
          200: '#ffc6cb',
          300: '#ff9da6',
          400: '#ff6475',
          500: '#f83447',
          600: '#e5152a',
          700: '#c10e20',
          800: '#a01020',
          900: '#841220',
          950: '#480409',
        },
        medical: {
          50: '#eff8ff',
          100: '#daeeff',
          200: '#bde0ff',
          300: '#90ccff',
          400: '#5caeff',
          500: '#368af8',
          600: '#206ded',
          700: '#1857da',
          800: '#1a47b0',
          900: '#1b3e8b',
          950: '#152754',
        },
        success: {
          50: '#f0fdf4',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
        },
        warning: {
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04',
        },
        dark: {
          900: '#0a0e1a',
          800: '#0f1629',
          700: '#151e38',
          600: '#1c2847',
          500: '#243057',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-slow': 'bounce 2s infinite',
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'ping-slow': 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-gradient': 'linear-gradient(135deg, #0a0e1a 0%, #152754 50%, #1b3e8b 100%)',
        'card-gradient': 'linear-gradient(135deg, rgba(21,30,56,0.8) 0%, rgba(24,40,71,0.6) 100%)',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'glow-red': '0 0 20px rgba(248, 52, 71, 0.4)',
        'glow-blue': '0 0 20px rgba(54, 138, 248, 0.4)',
        'glow-green': '0 0 20px rgba(34, 197, 94, 0.3)',
        'card': '0 4px 24px rgba(0,0,0,0.4)',
      }
    },
  },
  plugins: [],
}
