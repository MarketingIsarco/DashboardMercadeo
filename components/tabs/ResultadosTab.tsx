'use client';

import { useMemo, useState } from 'react';
import { Bar, Doughnut } from '@/components/charts/themed';
import { ChartBox } from '@/components/charts/ChartBox';
import { MixedChart } from '@/components/charts/MixedChart';
import { GRID_COLOR, TICK_COLOR, legendBottom } from '@/components/charts/setup';
import { TasasMercado } from '@/components/TasasMercado';
import { DataTable } from '@/components/ui/DataTable';
import { Kpi, KpiGrid } from '@/components/ui/Kpi';
import { Section } from '@/components/ui/Section';
import {
  ADVISOR_COLORS,
  SOURCE_COLORS,
  SOURCE_FALLBACK,
  STAGES,
} from '@/lib/config/negocio';
import { firstName, monthLabel, pct, pctNum } from '@/lib/format';
import {
  computeKpis,
  goalFor,
  metaEtapa,
  deltaEtapa,
  isCita,
  isPerdido,
  isVisita,
  keyOf,
  mesGanado,
  timeAxisCon,
} from '@/lib/selectors';
import type { TabProps } from '@/lib/selectors';
import type { Lead, SaleDeal } from '@/lib/types';
import { tc } from '@/lib/tema';

const FUNNEL_COLORS = ['#0b5f7e', '#8a6bbf', '#f2b134', '#12a56b', '#18a3c5', '#ff8a3d'];

function sourceColor(name: string): string {
  return SOURCE_COLORS[name] ?? SOURCE_FALLBACK;
}

export function ResultadosTab({ data, filtered, ganados, filters, meta }: TabProps) {
  const [advisorFilter, setAdvisorFilter] = useState<number | null>(null);

  const k = useMemo(() => computeKpis(filtered, ganados), [filtered, ganados]);
  const goal = useMemo(() => goalFor(filters), [filters]);

  // Venta = trato **ganado**, por fecha de ganado. Las separaciones no suman:
  // son plata comprometida, no una venta cerrada.
  const ventas = ganados;
  const perdidos = useMemo(() => filtered.filter(isPerdido), [filtered]);

  const tasaCierre = pctNum(ventas.length, filtered.length);

  /**
   * Las metas de volumen (leads, citas, visitas) son mensuales. Contrastarlas
   * contra un acumulado de varios meses da porcentajes sin sentido (+956 %),
   * así que el delta sólo aparece cuando el filtro deja un único mes a la vista.
   * La tasa de cierre sí es comparable en cualquier rango: es una razón, no un conteo.
   */
  const unSoloMes = useMemo(() => new Set(filtered.map((l) => l.month)).size === 1, [filtered]);
  const metaVolumen = unSoloMes ? goal : null;

  return (
    <>
      <Section
        title="01 · Indicadores Generales"
        sub={`${filtered.length.toLocaleString('es-CO')} leads en el filtro actual`}
      >
        <KpiGrid cols={9}>
          <Kpi
            size="xxs"
            label="Leads"
            value={k.total.toLocaleString('es-CO')}
            meta={goal ? `Meta ${goal.leads}/mes` : undefined}
            delta={metaVolumen ? pctNum(k.total - metaVolumen.leads, metaVolumen.leads) : null}
          />
          {/* Primer escalón real del embudo: la diferencia contra Leads son
              los que nadie tocó todavía. */}
          <Kpi
            size="xxs"
            label="Contactados"
            value={k.contactados}
            meta={metaEtapa(goal, 'contactados')}
            delta={deltaEtapa(metaVolumen, 'contactados', k.contactados)}
            sub={`${pct(k.contactados, k.total)}% de leads`}
          />
          <Kpi
            size="xxs"
            label="Citas"
            value={k.citas}
            meta={metaEtapa(goal, 'citas')}
            delta={deltaEtapa(metaVolumen, 'citas', k.citas)}
            sub={`${pct(k.citas, k.total)}% de leads`}
          />
          <Kpi
            size="xxs"
            label="Visitas"
            value={k.visitas}
            meta={metaEtapa(goal, 'visitas')}
            delta={deltaEtapa(metaVolumen, 'visitas', k.visitas)}
            sub={`${pct(k.visitas, k.total)}% de leads`}
          />
          {/* Etapa alcanzada, igual que citas y visitas. Cierra el hueco que
              había entre la visita y la separación. */}
          <Kpi
            size="xxs"
            label="Negociaciones"
            value={k.negociaciones}
            meta={metaEtapa(goal, 'negociaciones')}
            delta={deltaEtapa(metaVolumen, 'negociaciones', k.negociaciones)}
            sub={`${pct(k.negociaciones, k.total)}% de leads`}
          />
          <Kpi
            size="xxs"
            label="Separaciones"
            value={k.separaciones}
            meta={metaEtapa(goal, 'separaciones')}
            delta={deltaEtapa(metaVolumen, 'separaciones', k.separaciones)}
            sub={`${pct(k.separaciones, k.total)}% de leads`}
          />
          <Kpi size="xxs" label="Ventas" value={ventas.length} meta="Tratos ganados" />
          <Kpi
            size="xxs"
            label="Tasa de cierre"
            value={`${tasaCierre.toFixed(2)}%`}
            meta={goal ? `Meta ${goal.tasa.toFixed(2)}%` : undefined}
            delta={goal ? tasaCierre - goal.tasa : null}
            deltaSuffix=" pp"
          />
          <Kpi
            size="xxs"
            label="Cierres proyectados"
            value={k.cierresProyectados}
            sub={`${k.enNegociacion} en negociación · ${k.enSeparacion} en separación`}
          />
        </KpiGrid>
        <TasasMercado digital={filters.digital} />
      </Section>

      <Section title="02 · Embudo de Conversión" sub="Leads que alcanzaron cada etapa, acumulado">
        <div className="grid gap-5 lg:grid-cols-2">
          <Funnel leads={filtered} />
          <ConversionTable
            leads={filtered}
            advisors={meta.advisors}
            advisorFilter={advisorFilter}
            onAdvisorChange={setAdvisorFilter}
          />
        </div>
      </Section>

      <Section title="03 · Análisis de Ventas" sub="Composición de las ventas del periodo">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Digital vs. No digital</h3>
            <DigitalDonut ventas={ventas} digitalSources={meta.digitalSources} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Ventas vs. pérdidas por fuente</h3>
            <SourceWinLoss ventas={ventas} perdidos={perdidos} sources={meta.sources} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Ventas por asesor</h3>
            <SalesByAdvisor ventas={ventas} advisors={meta.advisors} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Ventas por proyecto</h3>
            <SalesByProject ventas={ventas} projects={meta.projects} />
          </div>
        </div>
      </Section>

      <Section title="04 · Tendencias" sub="Evolución del embudo y contraste ventas / pérdidas">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Ventas, visitas y citas</h3>
            <TrendChart leads={filtered} ventas={ventas} goalCierres={goal?.cierres ?? null} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Mix de fuentes en ventas</h3>
            <SourceMix ventas={ventas} sources={meta.sources} />
          </div>
        </div>
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold text-dim">Ventas vs. pérdidas por periodo</h3>
          <WinLossTrend leads={filtered} ventas={ventas} goalCierres={goal?.cierres ?? null} />
        </div>
      </Section>

      <SalesTable sales={data.sales} ventas={ventas} />
    </>
  );
}

function Funnel({ leads }: { leads: Lead[] }) {
  const stages = STAGES.slice(0, 6);
  const counts = stages.map((_, si) => leads.filter((l) => l.stage >= si).length);
  const total = counts[0] || 1;

  return (
    <ChartBox height={260}>
      <Bar
        data={{
          labels: [...stages],
          datasets: [
            {
              label: 'Leads',
              data: counts,
              backgroundColor: FUNNEL_COLORS.map((c) => `${c}55`),
              borderColor: FUNNEL_COLORS,
              borderWidth: 2,
            },
          ],
        }}
        options={{
          indexAxis: 'y',
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (c) => `${c.raw as number} leads (${pct(c.raw as number, total)}% del total)`,
              },
            },
          },
          scales: {
            x: { beginAtZero: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
            y: { grid: { display: false }, ticks: { color: TICK_COLOR } },
          },
        }}
      />
    </ChartBox>
  );
}

function ConversionTable({
  leads,
  advisors,
  advisorFilter,
  onAdvisorChange,
}: {
  leads: Lead[];
  advisors: string[];
  advisorFilter: number | null;
  onAdvisorChange: (i: number | null) => void;
}) {
  const present = advisors
    .map((name, i) => ({ name, i }))
    .filter(({ i }) => leads.some((l) => l.advisor === i));

  const sub = advisorFilter !== null ? leads.filter((l) => l.advisor === advisorFilter) : leads;
  const total = sub.length || 1;

  const rows = STAGES.slice(0, 6).map((stage, si) => {
    const n = sub.filter((l) => l.stage >= si).length;
    const prev = si === 0 ? total : sub.filter((l) => l.stage >= si - 1).length || 1;
    return { stage, n, pTot: pct(n, total), pPrev: si === 0 ? '100.0' : pct(n, prev) };
  });

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          className={`pill ${advisorFilter === null ? 'pill-gold' : ''}`}
          onClick={() => onAdvisorChange(null)}
        >
          Todos
        </button>
        {present.map(({ name, i }) => (
          <button
            key={i}
            type="button"
            className={`pill ${advisorFilter === i ? 'pill-gold' : ''}`}
            onClick={() => onAdvisorChange(advisorFilter === i ? null : i)}
          >
            {firstName(name)}
          </button>
        ))}
      </div>

      <DataTable
        rows={rows}
        columns={[
          { header: 'Etapa', cell: (r) => <b>{r.stage}</b> },
          { header: 'N', cell: (r) => r.n, align: 'right' },
          { header: '% del total', cell: (r) => `${r.pTot}%`, align: 'right' },
          { header: '% etapa anterior', cell: (r) => `${r.pPrev}%`, align: 'right' },
          {
            header: 'Avance',
            cell: (r) => (
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-grid">
                <div className="h-full rounded-full bg-accent" style={{ width: `${r.pTot}%` }} />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

function DigitalDonut({ ventas, digitalSources }: { ventas: Lead[]; digitalSources: number[] }) {
  const set = new Set(digitalSources);
  const dig = ventas.filter((l) => set.has(l.source)).length;
  const noDig = ventas.length - dig;
  const total = ventas.length || 1;

  return (
    <ChartBox>
      <Doughnut
        data={{
          labels: ['Digital', 'No digital'],
          datasets: [
            {
              data: [dig, noDig],
              backgroundColor: ['#0b5f7e66', '#f2b13466'],
              borderColor: ['#0b5f7e', '#f2b134'],
              borderWidth: 2,
            },
          ],
        }}
        options={{
          plugins: {
            legend: legendBottom,
            tooltip: {
              callbacks: { label: (c) => `${c.label}: ${c.raw as number} (${pct(c.raw as number, total)}%)` },
            },
          },
        }}
      />
    </ChartBox>
  );
}

function SourceWinLoss({
  ventas,
  perdidos,
  sources,
}: {
  ventas: Lead[];
  perdidos: Lead[];
  sources: string[];
}) {
  const rows = sources
    .map((name, i) => ({
      name,
      v: ventas.filter((l) => l.source === i).length,
      p: perdidos.filter((l) => l.source === i).length,
    }))
    .filter((r) => r.v > 0 || r.p > 0)
    .sort((a, b) => b.v + b.p - (a.v + a.p))
    .slice(0, 8);

  return (
    <ChartBox>
      <Bar
        data={{
          labels: rows.map((r) => r.name),
          datasets: [
            { label: 'Ventas', data: rows.map((r) => r.v), backgroundColor: '#12a56b66', borderColor: '#12a56b', borderWidth: 2 },
            { label: 'Pérdidas', data: rows.map((r) => r.p), backgroundColor: '#d6455a44', borderColor: '#d6455a', borderWidth: 2 },
          ],
        }}
        options={{
          plugins: { legend: legendBottom, tooltip: { mode: 'index', intersect: false } },
          scales: {
            x: { grid: { display: false }, ticks: { color: TICK_COLOR, maxRotation: 45, minRotation: 30 } },
            y: { beginAtZero: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
          },
        }}
      />
    </ChartBox>
  );
}

function SalesByAdvisor({ ventas, advisors }: { ventas: Lead[]; advisors: string[] }) {
  const rows = advisors
    .map((name, i) => ({ name: firstName(name), n: ventas.filter((l) => l.advisor === i).length, i }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n);

  return (
    <ChartBox>
      <Bar
        data={{
          labels: rows.map((r) => r.name),
          datasets: [
            {
              label: 'Ventas',
              data: rows.map((r) => r.n),
              backgroundColor: rows.map((r) => `${ADVISOR_COLORS[r.i % ADVISOR_COLORS.length]}66`),
              borderColor: rows.map((r) => ADVISOR_COLORS[r.i % ADVISOR_COLORS.length]),
              borderWidth: 2,
            },
          ],
        }}
        options={{
          indexAxis: 'y',
          plugins: { legend: { display: false } },
          scales: {
            x: { beginAtZero: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR, precision: 0 } },
            y: { grid: { display: false }, ticks: { color: TICK_COLOR } },
          },
        }}
      />
    </ChartBox>
  );
}

function SalesByProject({ ventas, projects }: { ventas: Lead[]; projects: string[] }) {
  const rows = projects
    .map((name, i) => ({ name, n: ventas.filter((l) => l.project === i).length }))
    .filter((r) => r.n > 0);
  const total = ventas.length || 1;
  const palette = ['#073b52', '#ff8a3d', '#0b5f7e', '#18a3c5', '#12a56b', '#e0662b', '#8a6bbf', '#d6455a'];

  return (
    <ChartBox>
      <Doughnut
        data={{
          labels: rows.map((r) => r.name),
          datasets: [
            {
              data: rows.map((r) => r.n),
              backgroundColor: rows.map((_, i) => `${palette[i % palette.length]}66`),
              borderColor: rows.map((_, i) => palette[i % palette.length]),
              borderWidth: 2,
            },
          ],
        }}
        options={{
          plugins: {
            legend: legendBottom,
            tooltip: {
              callbacks: { label: (c) => `${c.label}: ${c.raw as number} (${pct(c.raw as number, total)}%)` },
            },
          },
        }}
      />
    </ChartBox>
  );
}

function TrendChart({
  leads,
  ventas,
  goalCierres,
}: {
  leads: Lead[];
  ventas: Lead[];
  goalCierres: number | null;
}) {
  const ta = timeAxisCon(leads, ventas);
  const buckets = ta.keys.map((key) => {
    const rows = leads.filter((l) => keyOf(l) === key);
    return {
      // Las ventas se ubican por su mes de venta (ganado → `won_time`); citas
      // y visitas, por el de creación del lead.
      v: ventas.filter((l) => mesGanado(l) === key).length,
      vis: rows.filter(isVisita).length,
      c: rows.filter(isCita).length,
    };
  });

  return (
    <ChartBox height={280}>
      <MixedChart
        data={{
          labels: ta.keys.map(monthLabel),
          datasets: [
            { type: 'bar' as const, label: 'Ventas', data: buckets.map((b) => b.v), backgroundColor: '#ff8a3d44', borderColor: '#ff8a3d', borderWidth: 2, order: 3 },
            { type: 'line' as const, label: 'Visitas', data: buckets.map((b) => b.vis), borderColor: '#12a56b', backgroundColor: 'transparent', borderWidth: 2, pointRadius: 4, tension: 0.3, order: 1 },
            { type: 'line' as const, label: 'Citas', data: buckets.map((b) => b.c), borderColor: '#18a3c5', backgroundColor: 'transparent', borderWidth: 2, pointRadius: 4, tension: 0.3, order: 1 },
            ...(goalCierres !== null
              ? [{
                  type: 'line' as const,
                  label: 'Meta ventas',
                  data: buckets.map(() => goalCierres),
                  borderColor: '#ff8a3daa',
                  borderDash: [5, 4],
                  pointRadius: 0,
                  borderWidth: 1.5,
                  backgroundColor: 'transparent',
                  order: 2,
                }]
              : []),
          ],
        }}
        options={{
          plugins: { legend: legendBottom, tooltip: { mode: 'index', intersect: false } },
          scales: {
            x: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
            y: { beginAtZero: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
          },
        }}
      />
    </ChartBox>
  );
}

function SourceMix({ ventas, sources }: { ventas: Lead[]; sources: string[] }) {
  const rows = sources
    .map((name, i) => ({ name, n: ventas.filter((l) => l.source === i).length }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 8);
  const total = ventas.length || 1;

  return (
    <ChartBox height={280}>
      <Doughnut
        data={{
          labels: rows.map((r) => r.name),
          datasets: [
            {
              data: rows.map((r) => r.n),
              backgroundColor: rows.map((r) => `${sourceColor(r.name)}66`),
              borderColor: rows.map((r) => sourceColor(r.name)),
              borderWidth: 2,
            },
          ],
        }}
        options={{
          plugins: {
            legend: { ...legendBottom, labels: { ...legendBottom.labels, padding: 6, font: { size: 10 } } },
            tooltip: {
              callbacks: { label: (c) => `${c.label}: ${c.raw as number} (${pct(c.raw as number, total)}%)` },
            },
          },
        }}
      />
    </ChartBox>
  );
}

function WinLossTrend({
  leads,
  ventas,
  goalCierres,
}: {
  leads: Lead[];
  ventas: Lead[];
  goalCierres: number | null;
}) {
  const ta = timeAxisCon(leads, ventas);
  const buckets = ta.keys.map((key) => {
    const rows = leads.filter((l) => keyOf(l) === key);
    return { v: ventas.filter((l) => mesGanado(l) === key).length, p: rows.filter(isPerdido).length };
  });

  return (
    <ChartBox height={300}>
      <MixedChart
        data={{
          labels: ta.keys.map(monthLabel),
          datasets: [
            { type: 'bar' as const, label: 'Perdidos', data: buckets.map((b) => b.p), backgroundColor: '#d6455a44', borderColor: '#d6455a', borderWidth: 2, order: 3, yAxisID: 'y' },
            { type: 'line' as const, label: 'Ventas', data: buckets.map((b) => b.v), borderColor: '#12a56b', backgroundColor: '#12a56b15', fill: false, borderWidth: 2.5, pointRadius: 5, pointBackgroundColor: '#12a56b', pointBorderColor: '#fff', pointBorderWidth: 2, tension: 0.3, order: 1, yAxisID: 'y1' },
            ...(goalCierres !== null
              ? [{
                  type: 'line' as const,
                  label: 'Meta ventas',
                  data: buckets.map(() => goalCierres),
                  borderColor: '#ff8a3d',
                  borderDash: [5, 4],
                  pointRadius: 0,
                  borderWidth: 1.5,
                  backgroundColor: 'transparent',
                  order: 2,
                  yAxisID: 'y1',
                }]
              : []),
          ],
        }}
        options={{
          plugins: { legend: legendBottom, tooltip: { mode: 'index', intersect: false } },
          scales: {
            x: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
            y: {
              beginAtZero: true,
              grid: { color: GRID_COLOR },
              ticks: { color: '#d6455a' },
              title: { display: true, text: 'Perdidos', color: '#d6455a', font: { size: 10 } },
            },
            // Eje propio: las ventas son ~1-2 órdenes de magnitud menores que
            // las pérdidas y compartir escala las aplastaría contra el cero.
            y1: {
              type: 'linear' as const,
              position: 'right' as const,
              beginAtZero: true,
              grid: { drawOnChartArea: false },
              ticks: { color: '#12a56b', precision: 0 },
              title: { display: true, text: 'Ventas', color: '#12a56b', font: { size: 10 } },
            },
          },
        }}
      />
    </ChartBox>
  );
}

function SalesTable({ sales, ventas }: { sales: SaleDeal[]; ventas: Lead[] }) {
  // Las ventas se cruzan por id contra las del periodo, así la tabla respeta
  // la barra de filtros — y los ganados, su fecha de ganado.
  const ids = useMemo(() => new Set(ventas.map((l) => l.id)), [ventas]);
  const rows = useMemo(
    () => sales.filter((s) => ids.has(s.id)).sort((a, b) => b.date.localeCompare(a.date)),
    [sales, ids],
  );

  return (
    <Section title="05 · Detalle de Ventas" sub="Tratos ganados en el periodo, por fecha de ganado">
      <DataTable
        rows={rows}
        maxHeight={380}
        empty="Ninguna venta coincide con los filtros activos."
        columns={[
          { header: 'Lead', cell: (r) => <b>{r.name}</b> },
          { header: 'Fecha', cell: (r) => r.date },
          { header: 'Fuente', cell: (r) => r.source },
          {
            header: 'Canal',
            cell: (r) => (
              <span style={{ color: tc(r.isDigital ? '#0b5f7e' : '#f2b134') }}>
                {r.isDigital ? 'Digital' : 'No digital'}
              </span>
            ),
          },
          { header: 'Categoría', cell: (r) => r.category },
          { header: 'Campaña', cell: (r) => r.campaign },
          { header: 'Proyecto', cell: (r) => r.project },
          { header: 'Asesor', cell: (r) => firstName(r.advisor) },
          { header: 'Etapa', cell: (r) => r.stage },
          {
            header: 'Estado',
            cell: (r) => (
              <span
                className="rounded-full px-2 py-0.5 text-2xs font-semibold"
                style={
                  r.status === 'Abierto'
                    ? { background: tc('#fff1d0'), color: tc('#b7791f') }
                    : r.status === 'Perdido'
                      ? { background: tc('#d6455a22'), color: tc('#d6455a') }
                      : { background: tc('#dcf7ea'), color: tc('#12a56b') }
                }
              >
                {r.status}
              </span>
            ),
          },
          { header: 'Teléfono', cell: (r) => <span className="text-[11px] text-dim">{r.phone || '—'}</span> },
        ]}
      />
    </Section>
  );
}
