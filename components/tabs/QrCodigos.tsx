'use client';

import { useMemo } from 'react';
import { Bar, Line } from '@/components/charts/themed';
import { ChartBox } from '@/components/charts/ChartBox';
import { GRID_COLOR, TICK_COLOR, legendBottom } from '@/components/charts/setup';
import { valueLabelsBar } from '@/components/charts/valueLabels';
import { DataTable } from '@/components/ui/DataTable';
import { Kpi, KpiGrid } from '@/components/ui/Kpi';
import { QR_CORTE, QR_DESCARTES, QR_MESES } from '@/lib/config/qr';
import { monthLabel } from '@/lib/format';
import {
  QR_GRUPO_COLOR,
  QR_HORA_DESDE,
  QR_HORA_HASTA,
  QR_MEDIO_LABEL,
  qrResumen,
} from '@/lib/qr';
import type { QrEstado, QrFila, QrResumen } from '@/lib/qr';
import type { FilterState } from '@/lib/selectors';
import { esOscuro, tc } from '@/lib/tema';

// ─────────────────────────────────────────────────────────────────────
// 09 · Códigos QR
//
// Datos cargados a mano cada mes desde la plataforma de QR (no Pipedrive).
// La lógica vive en `lib/qr.ts`; aquí sólo se pinta.
// ─────────────────────────────────────────────────────────────────────

const ESTADO_COLOR: Record<QrEstado, string> = {
  Crece: '#0e8a59',
  Nuevo: '#0e8a59',
  Estable: '#64748b',
  Cae: '#d6455a',
  Inactivo: '#b07a1e',
  'Nunca escaneado': '#d6455a',
};
const ALERTA_COLOR = { Cae: '#d6455a', 'Sin escaneos': '#d6455a', Inactivo: '#b07a1e', 'Sin campaña': '#b07a1e' } as const;
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const base = () => (esOscuro() ? '63, 182, 216' : '11, 95, 126'); // #3fb6d8 / #0b5f7e

const fmt = (n: number) => n.toLocaleString('es-CO');

function fechaCorte(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${Number(d)} ${monthLabel(`${y}-${m}`).split(' ')[0]} ${y}`;
}

function Pill({ color, children }: { color: string; children: string }) {
  return (
    <span
      className="inline-block whitespace-nowrap rounded-full border px-2 py-px text-2xs font-semibold"
      style={{ color, borderColor: tc(color) }}
    >
      {children}
    </span>
  );
}

/** Tendencia mensual en miniatura (SVG, no canvas: se lee en el DOM). */
function Sparkline({ serie }: { serie: number[] }) {
  const W = 84;
  const H = 22;
  const mx = Math.max(1, ...serie);
  const pts = serie.map((v, i) => [2 + (i * (W - 4)) / Math.max(1, serie.length - 1), H - 3 - (v / mx) * (H - 6)]);
  const last = pts[pts.length - 1];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Escaneos por mes: ${serie.join(', ')}`}>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={tc("#0b5f7e")} strokeWidth={1.6} />
      {last ? <circle cx={last[0]} cy={last[1]} r={2.4} fill={tc("#0b5f7e")} /> : null}
    </svg>
  );
}

export function QrCodigos({ filters }: { filters: FilterState }) {
  const r = useMemo(() => qrResumen(filters), [filters]);
  const corte = fechaCorte(QR_CORTE);

  if (r.vacio || !r.filas.length) {
    return (
      <p className="text-xs text-muted">
        {r.meses.length
          ? 'Ningún código QR pertenece a los proyectos seleccionados.'
          : `No hay datos de QR para el periodo seleccionado. Último corte cargado: ${corte} (${monthLabel(QR_MESES[0])} a ${monthLabel(QR_MESES[QR_MESES.length - 1])}).`}
      </p>
    );
  }

  return (
    <div>
      <Kpis r={r} />
      <Ranking r={r} />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Mensual r={r} />
        <Medios r={r} />
      </div>
      <Heat r={r} />
      <Alertas r={r} />
      <Pie corte={corte} />
    </div>
  );
}

function Kpis({ r }: { r: QrResumen }) {
  const lider = r.filas[0];
  const mesFin = r.mesFin ? monthLabel(r.mesFin) : '';
  return (
    <KpiGrid>
      <Kpi label="Escaneos del periodo" value={fmt(r.escPeriodo)} meta={`${r.meses.length} ${r.meses.length === 1 ? 'mes' : 'meses'}`} />
      <Kpi
        label={`Escaneos de ${mesFin}`}
        value={fmt(r.escUltimo)}
        meta={r.mesAnterior ? `${monthLabel(r.mesAnterior)}: ${fmt(r.escAnterior)}` : 'Sin mes anterior'}
        delta={r.variacion}
      />
      <Kpi label="QR con escaneos" value={`${r.activos} / ${r.creados}`} meta="en el periodo, de los creados" />
      <Kpi label="QR nunca escaneados" value={fmt(r.nunca)} meta="revisar instalación antes de renovar" />
      <Kpi
        label="QR líder del periodo"
        size="sm"
        value={lider && lider.periodo ? fmt(lider.periodo) : '—'}
        meta={lider && lider.periodo ? `${lider.pieza} · ${lider.proyecto}` : 'Sin escaneos'}
      />
    </KpiGrid>
  );
}

function Ranking({ r }: { r: QrResumen }) {
  const fin = r.mesFin ? monthLabel(r.mesFin) : 'Último mes';
  const ant = r.mesAnterior ? monthLabel(r.mesAnterior) : 'Mes anterior';
  return (
    <div className="mt-6">
      <h3 className="mb-1 text-xs font-semibold text-dim">Ranking de QR</h3>
      <p className="mb-2 text-2xs text-muted">
        Escaneos únicos por código. El estado compara {fin} con {ant}: crece desde +20 %, cae desde −30 %. La tendencia
        va de {monthLabel(QR_MESES[0])} al cierre del periodo.
      </p>
      <DataTable<QrFila>
        rows={r.filas}
        maxHeight={440}
        columns={[
          { header: 'Pieza', cell: (f) => <b>{f.pieza}</b> },
          { header: 'Proyecto', cell: (f) => <span className="text-muted">{f.proyecto}</span> },
          { header: 'Medio', cell: (f) => <span className="text-muted">{QR_MEDIO_LABEL[f.medio].split(' (')[0]}</span> },
          { header: 'Periodo', cell: (f) => <b>{fmt(f.periodo)}</b>, align: 'right' },
          { header: fin, cell: (f) => fmt(f.ultimo), align: 'right' },
          { header: ant, cell: (f) => fmt(f.anterior), align: 'right' },
          { header: 'Tendencia', cell: (f) => <Sparkline serie={f.serie} />, align: 'center' },
          { header: 'Estado', cell: (f) => <Pill color={ESTADO_COLOR[f.estado]}>{f.estado}</Pill> },
        ]}
      />
    </div>
  );
}

function Mensual({ r }: { r: QrResumen }) {
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold text-dim">Escaneos por mes y proyecto</h3>
      <p className="mb-2 text-2xs text-muted">Escaneos únicos por mes calendario.</p>
      <ChartBox height={280}>
        <Line
          data={{
            labels: r.meses.map(monthLabel),
            datasets: r.mensual.map((g) => ({
              label: g.grupo,
              data: g.serie,
              borderColor: QR_GRUPO_COLOR[g.grupo],
              backgroundColor: QR_GRUPO_COLOR[g.grupo],
              borderWidth: 2.2,
              pointRadius: 4,
            })),
          }}
          options={{
            plugins: { legend: legendBottom, tooltip: { mode: 'index', intersect: false } },
            scales: {
              x: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
              y: { beginAtZero: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR, precision: 0 } },
            },
          }}
        />
      </ChartBox>
    </div>
  );
}

function Medios({ r }: { r: QrResumen }) {
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold text-dim">Escaneos por tipo de pieza</h3>
      <p className="mb-2 text-2xs text-muted">Total del periodo y cuántos códigos de cada tipo registran escaneos.</p>
      <ChartBox height={280}>
        <Bar
          data={{
            labels: r.medios.map((m) => [QR_MEDIO_LABEL[m.medio].split(' (')[0], `${m.activos}/${m.total} QR activos`]) as unknown as string[],
            datasets: [
              {
                label: 'Escaneos',
                data: r.medios.map((m) => m.esc),
                backgroundColor: '#0b5f7ecc',
                borderColor: '#0b5f7e',
                borderWidth: 1,
                maxBarThickness: 70,
              },
            ],
          }}
          plugins={[valueLabelsBar]}
          options={{
            layout: { padding: { top: 20 } },
            plugins: {
              legend: { display: false },
              valueLabels: {},
              tooltip: {
                callbacks: {
                  footer: (items) => {
                    const m = r.medios[items[0]?.dataIndex ?? -1];
                    return m ? QR_MEDIO_LABEL[m.medio] : '';
                  },
                },
              },
            },
            scales: {
              x: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
              y: { beginAtZero: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR, precision: 0 } },
            },
          }}
        />
      </ChartBox>
    </div>
  );
}

function Heat({ r }: { r: QrResumen }) {
  const horas = Array.from({ length: QR_HORA_HASTA - QR_HORA_DESDE + 1 }, (_, i) => i + QR_HORA_DESDE);
  const mx = Math.max(1, ...r.heat.flatMap((d) => horas.map((h) => d[h])));
  const porDia = r.heat.map((d) => d.reduce((a, v) => a + v, 0));
  return (
    <div className="mt-6">
      <h3 className="mb-1 text-xs font-semibold text-dim">Cuándo escanean</h3>
      <p className="mb-2 text-2xs text-muted">
        Escaneos del periodo por día de la semana y hora de Bogotá, de {QR_HORA_DESDE} a {QR_HORA_HASTA} h. Sirve para
        programar asesores en sala y obra.
      </p>
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[720px] gap-[3px] text-2xs"
          style={{ gridTemplateColumns: `40px repeat(${horas.length}, minmax(0, 1fr)) 44px` }}
          data-testid="qr-heat"
        >
          <div />
          {horas.map((h) => (
            <div key={h} className="text-center text-muted">
              {h}h
            </div>
          ))}
          <div className="text-right font-semibold text-dim">Total</div>
          {DIAS.map((dia, d) => (
            <Fila key={dia} dia={dia} valores={horas.map((h) => r.heat[d][h])} mx={mx} total={porDia[d]} horas={horas} />
          ))}
        </div>
      </div>
      {r.fueraDeHora > 0 ? (
        <p className="mt-1 text-2xs text-muted">
          {r.fueraDeHora === 1 ? '1 escaneo cae' : `${fmt(r.fueraDeHora)} escaneos caen`} fuera de esa franja (madrugada o
          después de las {QR_HORA_HASTA + 1} h): cuenta en la columna Total.
        </p>
      ) : null}
    </div>
  );
}

function Fila({ dia, valores, mx, total, horas }: { dia: string; valores: number[]; mx: number; total: number; horas: number[] }) {
  return (
    <>
      <div className="self-center font-semibold text-dim">{dia}</div>
      {valores.map((v, i) => {
        const a = v ? 0.1 + 0.9 * Math.sqrt(v / mx) : 0.04;
        return (
          <div
            key={i}
            title={`${dia} ${horas[i]}:00 · ${v} escaneos`}
            className="flex h-7 items-center justify-center rounded font-semibold"
            style={{ background: `rgba(${base()}, ${a.toFixed(3)})`, color: esOscuro() ? (a > 0.55 ? '#0d0f13' : '#eceff4') : a > 0.55 ? '#fff' : '#073b52' }}
          >
            {v || ''}
          </div>
        );
      })}
      <div className="self-center text-right font-semibold text-text">{total}</div>
    </>
  );
}

function Alertas({ r }: { r: QrResumen }) {
  return (
    <div className="mt-6">
      <h3 className="mb-1 text-xs font-semibold text-dim">Alertas</h3>
      <p className="mb-2 text-2xs text-muted">Códigos sin escaneos, caídas fuertes, códigos apagados y códigos sin campaña.</p>
      {r.alertas.length ? (
        <ul className="flex flex-col gap-1.5" data-testid="qr-alertas">
          {r.alertas.map((a, i) => (
            <li key={i} className="flex flex-wrap items-baseline gap-2 text-xs">
              <Pill color={ALERTA_COLOR[a.tipo]}>{a.tipo}</Pill>
              <span>{a.texto}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">Sin alertas para este filtro.</p>
      )}
    </div>
  );
}

function Pie({ corte }: { corte: string }) {
  const d = QR_DESCARTES as Record<string, number>;
  const descartados = Object.values(d).reduce((a, v) => a + v, 0);
  return (
    <p className="mt-6 border-t border-border pt-3 text-2xs leading-relaxed text-muted">
      Fuente: plataforma de QR de Isarco (cargue manual, no Pipedrive). Corte al {corte}. Sólo responde a los filtros de
      Proyecto y de fecha (por mes completo); los códigos sin proyecto aparecen como Otros cuando no hay proyecto
      seleccionado. Limpieza: fuera bots y herramientas automáticas, fuera revisores de links de correo (escritorio desde
      EE. UU.), y un mismo celular en el mismo QR dentro de 30 minutos cuenta una vez ({fmt(descartados)} escaneos
      descartados en todo el histórico). Un escaneo no es un lead: la conversión exige cruzar el parámetro origen con
      Pipedrive.
    </p>
  );
}
