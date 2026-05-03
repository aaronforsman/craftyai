import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        coral: {
          DEFAULT: '#FF6B5B',
          dark: '#E85D4F',
          soft: '#FFE3DE',
        },
        plum: {
          DEFAULT: '#3D1F5E',
          dark: '#2A1342',
        },
        sunshine: '#FFD166',
        mint: '#B8F2E6',
        lavender: '#C9B8FF',
        sky: '#A8D8EA',
        chalk: '#FAFAF8',
        pebble: '#F0EDE8',
        pencil: '#8C8480',
        ink: '#2B2523',
        amber: '#FF9A3C',
        disabled: '#C8C4C0',
      },
      fontFamily: {
        sans: ['Nunito', 'system-ui', 'sans-serif'],
        display: ['Nunito', 'system-ui', 'sans-serif'],
        mono: ['"Space Grotesk"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        h1: ['1.75rem', { lineHeight: '1.2', fontWeight: '800' }],
        h2: ['1.375rem', { lineHeight: '1.25', fontWeight: '700' }],
        h3: ['1.125rem', { lineHeight: '1.3', fontWeight: '700' }],
        body: ['1rem', { lineHeight: '1.6', fontWeight: '400' }],
        bubble: ['0.9375rem', { lineHeight: '1.55' }],
        caption: ['0.8125rem', { lineHeight: '1.4' }],
        chip: ['0.8125rem', { lineHeight: '1', fontWeight: '500' }],
      },
      borderRadius: {
        chip: '8px',
        card: '12px',
        bubble: '20px',
      },
      boxShadow: {
        card: '0 2px 8px rgba(0,0,0,0.08)',
        cardHover: '0 6px 20px rgba(0,0,0,0.12)',
      },
      spacing: {
        '4.5': '1.125rem',
      },
    },
  },
  plugins: [],
} satisfies Config;
