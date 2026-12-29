/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        studio: {
          paper: 'var(--paper)',
          ink: 'var(--ink)',
          secondary: 'var(--muted)',
          line: 'var(--line)',
          soft: 'var(--soft)',
          brand: 'var(--button)',
          tint: 'var(--tint)',
          active: 'var(--active)',
          accent: 'var(--accent)',
        },
        cream: {
          50: '#FFFDFB',
          100: '#FFF9F4',
          200: '#FFF1E8',
          300: '#FBE5D8',
        },
        sakura: {
          50: '#FFF5F8',
          100: '#FFE8F0',
          200: '#FFD0E0',
          300: '#FFAEC9',
          400: '#FF85AE',
          500: '#F45D91',
          600: '#DC3D74',
        },
        lavender: {
          50: '#F8F6FF',
          100: '#EFEAFF',
          200: '#DFD5FF',
          400: '#A388FA',
          500: '#8462F6',
        },
        sky: {
          50: '#F3FAFF',
          100: '#E2F3FF',
          200: '#C4E6FF',
          400: '#64B5F6',
          500: '#3B9AE8',
        },
        ink: {
          900: '#352B3B',
          700: '#5A4D63',
          500: '#8A7C94',
          300: '#C5B9CE',
        },
      },
      fontFamily: {
        sans: [
          '"Quicksand"',
          '"Nunito"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
      },
      boxShadow: {
        soft: '0 8px 28px -6px rgba(126, 86, 122, 0.14)',
        card: '0 4px 16px -4px rgba(126, 86, 122, 0.1)',
        pill: '0 6px 20px -4px rgba(244, 93, 145, 0.28)',
      },
    },
  },
  plugins: [],
};
