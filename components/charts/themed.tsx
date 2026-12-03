'use client';

/**
 * Las gráficas de react-chartjs-2 con los colores del tema activo.
 *
 * Las pestañas importan `Bar`, `Line`, `Doughnut` y `Chart` desde aquí en vez
 * de `react-chartjs-2`: en el tema claro pasan los props tal cual; en el
 * oscuro, `data` y `options` salen traducidos por `colorearGrafica`.
 */
import { useMemo } from 'react';
import type { ComponentProps } from 'react';
import { Bar as BarBase, Chart as ChartBase, Doughnut as DoughnutBase, Line as LineBase } from 'react-chartjs-2';
import { colorearGrafica, esOscuro } from '@/lib/tema';

function useTemaProps<P extends { data: unknown; options?: unknown }>(props: P): P {
  const oscuro = esOscuro();
  const { data, options } = props;
  const d = useMemo(() => (oscuro ? colorearGrafica(data) : data), [data, oscuro]);
  const o = useMemo(() => (oscuro ? colorearGrafica(options) : options), [options, oscuro]);
  return oscuro ? { ...props, data: d, options: o } : props;
}

export function Bar(props: ComponentProps<typeof BarBase>) {
  return <BarBase {...useTemaProps(props)} />;
}
export function Line(props: ComponentProps<typeof LineBase>) {
  return <LineBase {...useTemaProps(props)} />;
}
export function Doughnut(props: ComponentProps<typeof DoughnutBase>) {
  return <DoughnutBase {...useTemaProps(props)} />;
}
export const Chart = function Chart(props: ComponentProps<typeof ChartBase>) {
  return <ChartBase {...useTemaProps(props)} />;
} as typeof ChartBase;
