import type { Config } from 'tailwindcss';

/**
 * Dos temas sobre los mismos nombres de token:
 *  · Claro (estándar), tomado del dashboard de contratos de Isarco: azul
 *    petróleo (#073b52 → #0b5f7e → #18a3c5) con naranja de acento (#ff8a3d).
 *  · Oscuro "Grafito neutro" (dic 2026), opcional por persona con el botón
 *    del encabezado (`darkMode: 'class'`).
 * Los valores viven como variables CSS en `app/globals.css` (`:root` y
 * `.dark`); aquí sólo se nombran. Los nombres viejos se conservan para no
 * tocar los componentes.
 */
const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        card: 'rgb(var(--c-card) / <alpha-value>)',
        panel2: 'rgb(var(--c-panel2) / <alpha-value>)',
        border: 'rgb(var(--c-border) / <alpha-value>)',
        text: 'rgb(var(--c-text) / <alpha-value>)',
        dim: 'rgb(var(--c-dim) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        indigo: 'rgb(var(--c-indigo) / <alpha-value>)',
        gold: 'rgb(var(--c-gold) / <alpha-value>)',
        cyan: 'rgb(var(--c-cyan) / <alpha-value>)',
        green: 'rgb(var(--c-green) / <alpha-value>)',
        red: 'rgb(var(--c-red) / <alpha-value>)',
        orange: 'rgb(var(--c-orange) / <alpha-value>)',
        pop: 'rgb(var(--c-orange) / <alpha-value>)',
        grid: 'rgb(var(--c-grid) / <alpha-value>)',
        accent: {
          DEFAULT: 'rgb(var(--c-accent) / <alpha-value>)',
          soft: 'var(--c-accent-soft)',
          border: 'var(--c-accent-border)',
          tint: 'var(--c-accent-tint)',
          2: 'rgb(var(--c-accent-2) / <alpha-value>)',
          d: 'rgb(var(--c-accent-d) / <alpha-value>)',
        },
      },
      backgroundImage: {
        grad: 'var(--grad)',
        'grad-head': 'var(--grad-head)',
      },
      boxShadow: {
        panel: 'var(--sh-panel)',
        soft: 'var(--sh-soft)',
        tab: 'var(--sh-tab)',
      },
      fontFamily: {
        sans: ['var(--font-montserrat)', 'Montserrat', 'sans-serif'],
      },
      fontSize: {
        '2xs': '10px',
        '3xs': '9px',
      },
    },
  },
  plugins: [],
};

export default config;
