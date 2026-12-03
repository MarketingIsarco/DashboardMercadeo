/**
 * ─────────────────────────────────────────────────────────────────────────────
 * TEMA CLARO / OSCURO
 *
 * El claro es el estándar. El oscuro ("Grafito neutro", dic 2026) es una
 * opción por persona: el botón del encabezado pone la clase `dark` en <html>
 * y la guarda en localStorage. Un script en `app/layout.tsx` la aplica antes
 * del primer pintado para que no parpadee.
 *
 * Los colores de la interfaz (fondos, textos, bordes) son variables CSS en
 * `app/globals.css`. Los colores de datos viven en hex por todo el código; en
 * vez de duplicar cada paleta, `tc()` traduce el hex claro a su par oscuro
 * cuando el tema está activo. Al cambiar de tema el contenido de la pestaña se
 * vuelve a montar (ver `DashboardShell`), así que todo se recalcula.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type Tema = 'claro' | 'oscuro';
export const TEMA_KEY = 'isarco-tema';

export function esOscuro(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
}

export function temaActual(): Tema {
  return esOscuro() ? 'oscuro' : 'claro';
}

export function aplicarTema(t: Tema): void {
  document.documentElement.classList.toggle('dark', t === 'oscuro');
  try {
    localStorage.setItem(TEMA_KEY, t);
  } catch {
    /* navegador sin almacenamiento: el tema dura lo que dure la pestaña */
  }
}

/**
 * Hex de la línea clara → su par en el oscuro. Sólo los tonos que sobre fondo
 * grafito no se leen (petróleos, verdes y rojos oscuros de texto, grises de
 * borde y fondos pastel). Los colores medios (naranja, ámbar, morado, verde de
 * marca) y los de marca de redes sirven en los dos temas y no están aquí.
 */
export const PAR_OSCURO: Record<string, string> = {
  '0b5f7e': '3fb6d8', '18a3c5': '8fdcf0', '073b52': '2f86c4', '6d4fa8': 'a58be0',
  '0e8a59': '2fd08f', '0b6e47': '5fe0a8', '65a30d': '9bd35a',
  '9b2335': 'ff7a8c', 'b8324a': 'ff7a8c', 'c23a4f': 'ff7a8c',
  'b7791f': 'f2b134', '8a5a00': 'f2b134', 'b07a1e': 'f2b134',
  '64748b': 'a3acba', '475569': 'a3acba',
  'e2e8f0': '2e3440', 'eef2f6': '232833', 'cbd5e1': '2e3440', 'e2e5ef': '2e3440', 'c3c3d1': '5a6272',
  '4a4a63': 'd5dae3',
  'fff4dc': '3a2f17', 'fff1d0': '3a2f17', 'dcf7ea': '133528', 'f3f6fa': '1b1f27', 'f8fafc': '181b22', 'e8f4f9': '1d2a33',
  'eef2f7': '0d0f13',
};

const HEX = /#([0-9a-f]{6})([0-9a-f]{2})?\b/gi;

function traducir(s: string, extra?: Record<string, string>): string {
  return s.replace(HEX, (m, hex: string, alfa: string | undefined) => {
    const k = hex.toLowerCase();
    const par = extra?.[k] ?? PAR_OSCURO[k];
    return par ? `#${par}${alfa ?? ''}` : m;
  });
}

/** Color del tema activo: en claro devuelve lo mismo; en oscuro, su par. */
export function tc<T>(color: T): T {
  if (typeof color !== 'string' || !esOscuro()) return color;
  return traducir(color) as T;
}

/** En gráficas, el blanco de los separadores de donas pasa al gris de la tarjeta. */
const EXTRA_GRAFICAS: Record<string, string> = {};
const BLANCO = /^#(fff|ffffff)$/i;

/**
 * Copia profunda de `data` u `options` de Chart.js con los colores traducidos.
 * Las funciones (opciones scriptables) se envuelven para traducir lo que
 * devuelven. No toca el original: los componentes memorizan sus objetos.
 */
export function colorearGrafica<T>(v: T): T {
  if (!esOscuro()) return v;
  return mapear(v, new WeakMap()) as T;
}

function mapear(v: unknown, vistos: WeakMap<object, unknown>): unknown {
  if (typeof v === 'string') return BLANCO.test(v) ? '#15181e' : traducir(v, EXTRA_GRAFICAS);
  if (typeof v === 'function') {
    const f = v as (...a: unknown[]) => unknown;
    return (...a: unknown[]) => mapear(f(...a), vistos);
  }
  if (Array.isArray(v)) {
    // Las series numéricas son la mayor parte del volumen: se copian tal cual.
    if (v.length && typeof v[0] === 'number') return v;
    return v.map((x) => mapear(x, vistos));
  }
  if (v && typeof v === 'object') {
    // Sólo objetos planos: instancias (Date, plugins, canvas) pasan intactas.
    const proto = Object.getPrototypeOf(v);
    if (proto !== Object.prototype && proto !== null) return v;
    if (vistos.has(v)) return vistos.get(v);
    const out: Record<string, unknown> = {};
    vistos.set(v, out);
    for (const [k, x] of Object.entries(v)) out[k] = mapear(x, vistos);
    return out;
  }
  return v;
}
