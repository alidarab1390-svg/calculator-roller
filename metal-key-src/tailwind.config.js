/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        bg2: 'rgb(var(--bg2) / <alpha-value>)',
        card: 'rgb(var(--card) / <alpha-value>)',
        elev: 'rgb(var(--elev) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        tx: 'rgb(var(--tx) / <alpha-value>)',
        tx2: 'rgb(var(--tx2) / <alpha-value>)',
        acc: 'rgb(var(--acc) / <alpha-value>)',
        acc2: 'rgb(var(--acc2) / <alpha-value>)',
        steel: 'rgb(var(--steel) / <alpha-value>)',
        ok: '#22C55E', warn: '#F59E0B', bad: '#EF4444', eng: '#F97316',
      },
      fontFamily: {
        sans: ['Vazirmatn', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { xl: '14px' },
    },
  },
  plugins: [],
};
