import type { Config } from 'tailwindcss';

/**
 * Línea gráfica oscura "Grafito neutro" (dic 2026): fondo gris casi negro sin
 * tinte, paneles en grafito y el color reservado a los datos. Acento cian
 * claro (#3fb6d8) y naranja de marca (#ff8a3d). Reemplaza la versión clara
 * de oct 2026 tomada del dashboard de contratos.
 * Los nombres de los tokens se conservan para no tocar los componentes.
 */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0d0f13',
        card: '#15181e',
        panel2: '#1b1f27',
        border: '#262b35',
        text: '#eceff4',
        dim: '#a3acba',
        muted: '#7d8696',
        indigo: '#3fb6d8',
        gold: '#f2b134',
        cyan: '#18a3c5',
        green: '#2fd08f',
        red: '#ff6b7f',
        orange: '#ff8a3d',
        pop: '#ff8a3d',
        grid: '#232833',
        accent: {
          DEFAULT: '#3fb6d8',
          soft: '#3fb6d81f',
          border: '#3fb6d899',
          tint: '#3fb6d80d',
          2: '#18a3c5',
          d: '#111318',
        },
      },
      backgroundImage: {
        grad: 'linear-gradient(135deg,#1c6f8c 0%,#2a95b8 60%,#3fb6d8 100%)',
        'grad-head': 'linear-gradient(120deg,#0f1115 0%,#141820 100%)',
      },
      boxShadow: {
        panel: '0 12px 32px -14px rgba(0,0,0,.65)',
        soft: '0 4px 14px -8px rgba(0,0,0,.55)',
        tab: '0 8px 18px -8px rgba(63,182,216,.45)',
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
