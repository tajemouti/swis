/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        pine: {
          950: '#071A17',
          900: '#0D2824',
          800: '#133731',
          700: '#1C4B43',
          600: '#2A665C',
        },
        eco: {
          mist: '#F2FAF7',
          sky: '#EFF8FF',
          forest: '#0F2922',
          muted: '#47625B',
        },
        // Keep legacy obsidian tokens mapped to Deep Pine so no utility breaks
        obsidian: {
          950: '#071A17',
          900: '#0D2824',
          800: '#133731',
          700: '#1C4B43',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        civic: '0 4px 20px -4px rgba(5, 150, 105, 0.08), 0 2px 8px -2px rgba(2, 132, 199, 0.06)',
        'civic-lg': '0 12px 32px -8px rgba(5, 150, 105, 0.14), 0 4px 14px -4px rgba(2, 132, 199, 0.10)',
      },
    },
  },
  plugins: [],
};
