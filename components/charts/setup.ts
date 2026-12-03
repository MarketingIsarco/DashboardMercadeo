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

let registered = false;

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
  Chart.defaults.color = '#a3acba';
  Chart.defaults.borderColor = '#232833';
  Chart.defaults.maintainAspectRatio = false;
  // Línea gráfica: tooltip en azul petróleo y barras con esquinas suaves.
  Chart.defaults.plugins.tooltip.backgroundColor = '#0b0d11';
  Chart.defaults.plugins.tooltip.borderColor = '#2e3440';
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.titleColor = '#ffffff';
  Chart.defaults.plugins.tooltip.bodyColor = '#d5dae3';
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 10;
  Chart.defaults.plugins.tooltip.titleFont = { family: "'Montserrat', sans-serif", weight: 'bold', size: 12 };
  Chart.defaults.elements.bar.borderRadius = 4;
  registered = true;
}

export const GRID_COLOR = '#232833';
export const TICK_COLOR = '#a3acba';

/** Ejes con la retícula tenue del diseño original. */
export const baseScales = {
  x: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
  y: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR }, beginAtZero: true },
} as const;

export const legendBottom = {
  position: 'bottom' as const,
  labels: { color: TICK_COLOR, padding: 8, font: { size: 11 } },
};
