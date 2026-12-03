'use client';

import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  RadialLinearScale,
  Title,
  Tooltip,
} from 'chart.js';
import { esOscuro } from '@/lib/tema';

let registered = false;

/**
 * Colores por defecto de Chart.js según el tema (texto, bordes y tooltip).
 * Se llama al registrar y cada vez que cambia el tema, antes de volver a
 * montar las gráficas. Los colores de cada gráfica los traduce `themed.tsx`.
 */
export function aplicarTemaGraficas(): void {
  const oscuro = esOscuro();
  Chart.defaults.color = oscuro ? '#a3acba' : '#475569';
  Chart.defaults.borderColor = oscuro ? '#232833' : 'rgba(0,0,0,0.1)';
  // Tooltip en azul petróleo (claro) o casi negro con borde (oscuro).
  Chart.defaults.plugins.tooltip.backgroundColor = oscuro ? '#0b0d11' : '#073b52';
  Chart.defaults.plugins.tooltip.borderColor = oscuro ? '#2e3440' : 'rgba(0,0,0,0)';
  Chart.defaults.plugins.tooltip.borderWidth = oscuro ? 1 : 0;
  Chart.defaults.plugins.tooltip.titleColor = '#ffffff';
  Chart.defaults.plugins.tooltip.bodyColor = oscuro ? '#d5dae3' : '#e2f1f7';
}

/**
 * Chart.js registra por efecto secundario, así que esto debe correr una sola
 * vez y antes del primer render de un chart.
 */
export function ensureChartsRegistered(): void {
  if (registered) return;
  Chart.register(
    CategoryScale,
    LinearScale,
    RadialLinearScale,
    BarElement,
    LineElement,
    PointElement,
    ArcElement,
    Filler,
    Title,
    Tooltip,
    Legend,
  );
  Chart.defaults.font.family = "'Montserrat', sans-serif";
  Chart.defaults.font.size = 11;
  aplicarTemaGraficas();
  Chart.defaults.maintainAspectRatio = false;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 10;
  Chart.defaults.plugins.tooltip.titleFont = { family: "'Montserrat', sans-serif", weight: 'bold', size: 12 };
  Chart.defaults.elements.bar.borderRadius = 4;
  registered = true;
}

export const GRID_COLOR = '#eef2f6';
export const TICK_COLOR = '#475569';

/** Ejes con la retícula tenue del diseño original. */
export const baseScales = {
  x: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
  y: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR }, beginAtZero: true },
} as const;

export const legendBottom = {
  position: 'bottom' as const,
  labels: { color: TICK_COLOR, padding: 8, font: { size: 11 } },
};
