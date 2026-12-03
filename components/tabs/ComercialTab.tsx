'use client';

import { useMemo } from 'react';
import { Bar, Doughnut } from '@/components/charts/themed';
import { ChartBox } from '@/components/charts/ChartBox';
import { GRID_COLOR, TICK_COLOR, legendBottom } from '@/components/charts/setup';
import { TasasMercado } from '@/components/TasasMercado';
import { DataTable } from '@/components/ui/DataTable';
import { Kpi, KpiGrid } from '@/components/ui/Kpi';
import { Section } from '@/components/ui/Section';
import { PrioridadCois } from '@/components/tabs/PrioridadCois';
import {
  ADVISOR_COLORS,
  LOSS_GROUPS,
  LOSS_GROUP_COLORS,
  LOSS_GROUP_LABEL,
  SIN_MOTIVO,
  SIN_MOTIVO_COLOR,
  STAGES,
} from '@/lib/config/negocio';
import { firstName, pct } from '@/lib/format';

import {
  computeKpis,
  goalFor,
  isAbierto,
  isCita,
  isPerdido,
  isSeparacion,
  isVisita,
  ventasDelPeriodo,
} from '@/lib/selectors';
import type { TabProps } from '@/lib/selectors';
import type { Lead, LossGroup } from '@/lib/types';
import { tc } from '@/lib/tema';

// ── Helpers locales portados del HTML ────────────────────────────────

/**
 * Lunes ISO de la semana de `date` (`YYYY-MM-DD`). Se calcula sobre UTC para
 * que el resultado sea determinista entre servidor y cliente (evita el desfase
 * de zona horaria que tendría `new Date('...T00:00:00')` local + `toISOString`).
 */
function weekOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay() || 7; // Domingo (0) → 7
  dt.setUTCDate(dt.getUTCDate() - day + 1); // retrocede al lunes
  return dt.toISOString().slice(0, 10);
}

function weekLabel(week: string): string {
  const [, m, d] = week.split('-');
  return `${Number(d)}/${Number(m)}`;
}

/**
 * `fmtAge`/`ageColor` del HTML trabajaban en MINUTOS. Ahora la antigüedad llega
 * como `l.ageDays` (días), así que la convertimos a minutos y reutilizamos los
 * mismos umbrales de bucket del original: <1h, 1h–24h, 1–7d, 7–30d, 30d+.
 */
function ageMinutes(l: Lead): number {
  return l.ageDays * 1440;
}

function fmtAge(min: number): string {
  if (min < 60) return `${Math.round(min)}min`;
  if (min < 1440) return `${(min / 60).toFixed(1)}h`;
  if (min < 10080) return `${Math.round(min / 1440)}d ${Math.round((min % 1440) / 60)}h`;
  return `${Math.round(min / 1440)}d`;
}

function ageColor(min: number, alpha: boolean): string {
  const s = alpha ? '66' : '';
  if (min < 1440) return `#12a56b${s}`;
  if (min < 10080) return `#18a3c5${s}`;
  if (min < 43200) return `#f2b134${s}`;
  return `#d6455a${s}`;
}

function ageBucket(min: number): number {
  return min < 60 ? 0 : min < 1440 ? 1 : min < 10080 ? 2 : min < 43200 ? 3 : 4;
}

// Colores de etapa (7 etapas). Los 6 primeros vienen del HTML; añadimos un gris
// para "Firma & Entrega", que el original no coloreaba.
const STAGE_BG = ['#0b5f7e66', '#8a6bbf66', '#f2b13466', '#12a56b66', '#18a3c566', '#ff8a3d66', '#94a3b866'];
const STAGE_BRD = ['#0b5f7e', '#8a6bbf', '#f2b134', '#12a56b', '#18a3c5', '#ff8a3d', '#94a3b8'];

interface PresentAdvisor {
  name: string;
  short: string;
  i: number;
  color: string;
}

/**
 * Capítulo 01 de **Comercial INM**. Hasta nov 2026 también era el 01 de
 * Comercial COIS; allá lo reemplazaron los indicadores de prioridad de leads
 * (`PrioridadCois`). Se deja aquí para no mover lo que INM ya importa.
 */
export function KpisGenerales({
  filtered,
  ganados,
  filters,
}: Pick<TabProps, 'filtered' | 'ganados' | 'filters'>) {
  const k = useMemo(() => computeKpis(filtered, ganados), [filtered, ganados]);
  return (
    <Section
      title="01 · KPIs Generales"
      sub={`${filtered.length.toLocaleString('es-CO')} leads en el filtro actual`}
    >
      <KpiGrid cols={8}>
        <Kpi size="xs" label="Total Leads" value={k.total.toLocaleString('es-CO')} meta="Activos, perdidos y ganados" />
        <Kpi size="xs" label="Citas agendadas" value={k.citas} meta={`${pct(k.citas, k.total)}% del total`} />
        <Kpi size="xs" label="Visitas realizadas" value={k.visitas} meta={`${pct(k.visitas, k.total)}% del total`} />
        {/* Etapa alcanzada, igual que citas y visitas. */}
        <Kpi
          size="xs"
          label="Negociaciones"
          value={k.negociaciones}
          meta={`${pct(k.negociaciones, k.total)}% del total`}
          sub={`${pct(k.negociaciones, k.visitas)}% de las visitas`}
        />
        {/* Venta = trato ganado, por fecha de ganado. Las separaciones no suman. */}
        <Kpi
          size="xs"
          label="Ventas"
          value={k.ganados}
          meta={`${pct(k.ganados, k.total)}% del total`}
          sub={`${pct(k.ganados, k.visitas)}% de las visitas`}
        />
        <Kpi size="xs" label="Tasa Lead→Cita" value={`${pct(k.citas, k.total)}%`} meta={`${k.citas} citas de ${k.total} leads`} />
        <Kpi
          size="xs"
          label="Tasa Visita→Sep"
          value={`${pct(k.separaciones + k.ganados, k.visitas)}%`}
          meta={`${k.separaciones + k.ganados} cierres de ${k.visitas} visitas`}
        />
        <Kpi size="xs" label="Tasa de pérdida" value={`${pct(k.perdidos, k.total)}%`} meta={`${k.perdidos} de ${k.total}`} />
      </KpiGrid>
      <TasasMercado digital={filters.digital} />
    </Section>
  );
}

// ── Componente principal ─────────────────────────────────────────────

export function ComercialTab({ data, filtered, ganados, filters, meta }: TabProps) {
  // Los ganados vienen por fecha de ganado; el resto, por creación.
  const k = useMemo(() => computeKpis(filtered, ganados), [filtered, ganados]);

  // Sólo asesores con al menos un lead en el filtro actual. Reemplaza el hack
  // `i!==10&&i!==5` del HTML, que excluía índices a mano sobre una lista fija.
  const advisors = useMemo<PresentAdvisor[]>(
    () =>
      meta.advisors
        .map((name, i) => ({
          name,
          short: firstName(name),
          i,
          color: ADVISOR_COLORS[i % ADVISOR_COLORS.length],
        }))
        // Un asesor que sólo tiene ganados del periodo (de leads más viejos)
        // también aparece: si no, sus cierres se perderían de la tabla.
        .filter((a) => filtered.some((l) => l.advisor === a.i) || ganados.some((l) => l.advisor === a.i)),
    [meta.advisors, filtered, ganados],
  );

  return (
    <>
      {/* 01–04 · Prioridad de leads de la constructora (indicadores, alarmas,
          atiende primero, rendimiento por asesor). Reemplazó a los KPIs
          generales en esta pestaña (nov 2026); Comercial INM los sigue usando. */}
      <PrioridadCois data={data} filtered={filtered} ganados={ganados} filters={filters} meta={meta} />

      {/* 05 · Gestión Comercial */}
      <Section title="05 · Gestión Comercial" sub="Actividad y eficiencia del equipo comercial">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Leads por Asesor</h3>
            <p className="mb-2 text-2xs text-muted">Leads · Contactados · Citas · Visitas · Cierres</p>
            <LeadsPorAsesor leads={filtered} ganados={ganados} advisors={advisors} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Cumplimiento de Visitas</h3>
            <p className="mb-2 text-2xs text-muted">Citas agendadas vs visitas realizadas por asesor</p>
            <Cumplimiento leads={filtered} filters={filters} kCitas={k.citas} kVisitas={k.visitas} advisors={advisors} />
          </div>
        </div>

        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold text-dim">Antigüedad del Pipeline por Etapa</h3>
          <p className="mb-2 text-2xs text-muted">Semana de creación de leads activos, agrupada por etapa actual</p>
          <WeeklyStage leads={filtered} />
          <p className="mt-2 text-2xs text-muted">
            Barras más antiguas (izquierda) con muchos &quot;Interesados&quot; indican leads acumulados sin avanzar.
          </p>
        </div>

        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold text-dim">Tabla de Conversión por Asesor</h3>
          <p className="mb-2 text-2xs text-muted">Métricas de gestión y eficiencia individual</p>
          <TablaAsesor leads={filtered} ganados={ganados} advisors={advisors} />
        </div>
      </Section>

      {/* 06 · Antigüedad de Leads */}
      <Section title="06 · Antigüedad de Leads" sub="Tiempo de los leads abiertos dentro del pipeline">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Distribución por Antigüedad</h3>
            <p className="mb-2 text-2xs text-muted">Leads abiertos por rango de tiempo en el pipeline</p>
            <AgeDistribution leads={filtered} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Leads en Espera de Primer Contacto</h3>
            <p className="mb-2 text-2xs text-muted">Leads aún en &quot;Interesado&quot; sin contactar — por asesor</p>
            <EsperaContacto leads={filtered} advisors={advisors} />
          </div>
        </div>
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold text-dim">Aging de Pipeline por Asesor</h3>
          <p className="mb-2 text-2xs text-muted">Leads abiertos segmentados por rango de antigüedad (min · horas · días)</p>
          <AgingTable leads={filtered} advisors={advisors} />
        </div>
      </Section>

      {/* 07 · Negocios Perdidos */}
      <Section title="07 · Negocios Perdidos" sub="Dónde y por qué se pierden los leads">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Pérdida vs Ganados por Asesor</h3>
            <p className="mb-2 text-2xs text-muted">% de leads perdidos y ganados/sep sobre total gestionado</p>
            <PerdidaVsGanados leads={filtered} ganados={ganados} advisors={advisors} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-dim">Razones de Pérdida Generales</h3>
            <p className="mb-2 text-2xs text-muted">Distribución de motivos sobre el total de perdidos</p>
            <RazonesGenerales leads={filtered} lossReasons={meta.lossReasons} />
          </div>
        </div>
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold text-dim">Motivos específicos más frecuentes</h3>
          <p className="mb-2 text-2xs text-muted">Los 8 motivos con más leads perdidos en el filtro actual</p>
          <MotivosEspecificos leads={filtered} lossReasons={meta.lossReasons} />
        </div>
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold text-dim">Etapa de Pérdida por Asesor</h3>
          <p className="mb-2 text-2xs text-muted">En qué etapa del funnel se pierden los leads de cada asesor</p>
          <EtapaPerdida leads={filtered} advisors={advisors} />
        </div>
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold text-dim">Razones de Pérdida por Asesor</h3>
          <p className="mb-2 text-2xs text-muted">Principales motivos agrupados por asesor</p>
          <RazonesPorAsesor leads={filtered} advisors={advisors} />
        </div>
      </Section>
    </>
  );
}

// ── 05 · Gestión ─────────────────────────────────────────────────────

interface AsesoresProps {
  leads: Lead[];
  /** Ganados del periodo por fecha de ganado. */
  ganados: Lead[];
  advisors: PresentAdvisor[];
}

function LeadsPorAsesor({ leads, ganados, advisors }: AsesoresProps) {
  const rows = advisors.map((a) => {
    const af = leads.filter((l) => l.advisor === a.i);
    return {
      l: af.length,
      ct: af.filter((x) => x.stage >= 1).length,
      c: af.filter(isCita).length,
      v: af.filter(isVisita).length,
      // Sep+Cierres: separaciones + ganados formales, como sumaba el HTML.
      g: af.filter(isSeparacion).length + ganados.filter((l) => l.advisor === a.i).length,
    };
  });

  return (
    <ChartBox height={300}>
      <Bar
        data={{
          labels: advisors.map((a) => a.short),
          datasets: [
            { label: 'Leads', data: rows.map((r) => r.l), backgroundColor: '#0b5f7e44', borderColor: '#0b5f7e', borderWidth: 2 },
            { label: 'Contactados', data: rows.map((r) => r.ct), backgroundColor: '#8a6bbf44', borderColor: '#8a6bbf', borderWidth: 2 },
            { label: 'Citas', data: rows.map((r) => r.c), backgroundColor: '#18a3c544', borderColor: '#18a3c5', borderWidth: 2 },
            { label: 'Visitas', data: rows.map((r) => r.v), backgroundColor: '#12a56b44', borderColor: '#12a56b', borderWidth: 2 },
            { label: 'Sep+Cierres', data: rows.map((r) => r.g), backgroundColor: '#ff8a3d44', borderColor: '#ff8a3d', borderWidth: 2 },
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

function Cumplimiento({
  leads,
  filters,
  kCitas,
  kVisitas,
  advisors,
}: {
  leads: Lead[];
  filters: TabProps['filters'];
  kCitas: number;
  kVisitas: number;
  advisors: PresentAdvisor[];
}) {
  const rows = advisors.map((a) => {
    const af = leads.filter((l) => l.advisor === a.i);
    const citas = af.filter(isCita).length;
    const vis = af.filter(isVisita).length;
    return { citas, vis, tasa: citas ? Number(pct(vis, citas)) : 0 };
  });

  // Meta mensual agregada de la constructora. `goalFor` devuelve null cuando no
  // hay meta comparable (p. ej. filtro sólo inmobiliaria): en ese caso no se
  // muestra cumplimiento, para no inventar un denominador. La meta es mensual;
  // si el filtro abarca varios meses, la escalamos por la cantidad de meses
  // distintos presentes (supuesto: la meta se repite igual cada mes).
  const goal = goalFor(filters);
  const months = new Set(leads.map((l) => l.month)).size || 1;
  // Las metas de etapa dependen del canal filtrado. Sin canal escogido no hay
  // una sola meta que aplique, así que esta banda de cumplimiento no se pinta.
  const metaCitas = goal?.etapas ? goal.etapas.citas * months : null;
  const metaVisitas = goal?.etapas ? goal.etapas.visitas * months : null;

  return (
    <>
      {goal && metaCitas !== null && metaVisitas !== null ? (
        <div className="mb-2 flex flex-wrap gap-4 text-2xs text-muted">
          <span>
            Meta citas ({months} {months === 1 ? 'mes' : 'meses'}): <b className="text-text">{metaCitas}</b> · logradas{' '}
            <b style={{ color: tc('#0b5f7e') }}>{kCitas}</b> ({pct(kCitas, metaCitas)}%)
          </span>
          <span>
            Meta visitas: <b className="text-text">{metaVisitas}</b> · logradas{' '}
            <b style={{ color: tc('#0e8a59') }}>{kVisitas}</b> ({pct(kVisitas, metaVisitas)}%)
          </span>
        </div>
      ) : null}
      <ChartBox height={goal ? 268 : 300}>
        <Bar
          data={{
            labels: advisors.map((a) => a.short),
            datasets: [
              { label: 'Citas agendadas', data: rows.map((r) => r.citas), backgroundColor: '#0b5f7e44', borderColor: '#0b5f7e', borderWidth: 2 },
              { label: 'Visitas realizadas', data: rows.map((r) => r.vis), backgroundColor: '#12a56b66', borderColor: '#12a56b', borderWidth: 2 },
            ],
          }}
          options={{
            plugins: {
              legend: legendBottom,
              tooltip: {
                mode: 'index',
                intersect: false,
                callbacks: { afterBody: (items) => `Efectividad cita→visita: ${rows[items[0].dataIndex]?.tasa ?? 0}%` },
              },
            },
            scales: {
              x: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
              y: { beginAtZero: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
            },
          }}
        />
      </ChartBox>
    </>
  );
}

function WeeklyStage({ leads }: { leads: Lead[] }) {
  // Sólo leads abiertos, agrupados por semana de creación + etapa actual.
  const open = leads.filter(isAbierto);
  const weeks = [...new Set(open.map((l) => weekOf(l.date)))].sort();
  const datasets = STAGES.map((s, si) => ({
    label: s,
    data: weeks.map((w) => open.filter((l) => l.stage === si && weekOf(l.date) === w).length),
    backgroundColor: STAGE_BG[si],
    borderColor: STAGE_BRD[si],
    borderWidth: 1,
  })).filter((d) => d.data.some((v) => v > 0));

  return (
    <ChartBox height={320}>
      <Bar
        data={{ labels: weeks.map(weekLabel), datasets }}
        options={{
          plugins: {
            legend: { ...legendBottom, labels: { ...legendBottom.labels, padding: 6, font: { size: 10 } } },
            tooltip: {
              mode: 'index',
              callbacks: {
                afterBody: (items) => {
                  const tot = items.reduce((s, it) => s + (it.raw as number), 0);
                  return tot ? `Total semana: ${tot}` : '';
                },
              },
            },
          },
          scales: {
            x: { stacked: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR, maxRotation: 45 } },
            y: { stacked: true, beginAtZero: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
          },
        }}
      />
    </ChartBox>
  );
}

function TablaAsesor({ leads, ganados, advisors }: AsesoresProps) {
  const rows = advisors.map((a) => {
    const af = leads.filter((l) => l.advisor === a.i);
    const total = af.length;
    const citas = af.filter(isCita).length;
    const vis = af.filter(isVisita).length;
    const sep = af.filter(isSeparacion).length;
    const gan = ganados.filter((l) => l.advisor === a.i).length;
    const per = af.filter(isPerdido).length;
    return {
      name: a.short,
      total,
      citas,
      vis,
      sepCie: sep + gan,
      per,
      tLC: pct(citas, total),
      tCV: pct(vis, citas || 1),
      tVS: pct(sep + gan, vis || 1),
      tPer: pct(per, total),
    };
  });

  return (
    <DataTable
      rows={rows}
      columns={[
        { header: 'Asesor', cell: (r) => <b>{r.name}</b> },
        { header: 'Leads', cell: (r) => r.total, align: 'right' },
        { header: 'Citas', cell: (r) => r.citas, align: 'right' },
        { header: 'Visitas', cell: (r) => r.vis, align: 'right' },
        { header: 'Sep+Cie', cell: (r) => r.sepCie, align: 'right' },
        {
          header: 'Perdidos',
          align: 'right',
          cell: (r) => (
            <span style={Number(r.tPer) > 70 ? { color: tc('#d6455a'), fontWeight: 700 } : undefined}>{r.per}</span>
          ),
        },
        { header: 'L→Cita', cell: (r) => `${r.tLC}%`, align: 'right' },
        {
          header: 'C→Visita',
          align: 'right',
          cell: (r) => (
            <span style={Number(r.tCV) > 60 ? { color: tc('#0e8a59'), fontWeight: 700 } : undefined}>{r.tCV}%</span>
          ),
        },
        {
          header: 'V→Sep',
          align: 'right',
          cell: (r) => (
            <span style={Number(r.tVS) > 20 ? { color: tc('#0e8a59'), fontWeight: 700 } : undefined}>{r.tVS}%</span>
          ),
        },
        {
          header: 'Pérdida',
          align: 'right',
          cell: (r) => (
            <span style={Number(r.tPer) > 70 ? { color: tc('#d6455a'), fontWeight: 700 } : undefined}>{r.tPer}%</span>
          ),
        },
      ]}
    />
  );
}

// ── 06 · Antigüedad ──────────────────────────────────────────────────

function AgeDistribution({ leads }: { leads: Lead[] }) {
  // La distribución sólo tiene sentido sobre leads abiertos, como el original.
  const open = leads.filter(isAbierto);
  const buckets = ['< 1 hora', '1h–24h', '1–7 días', '7–30 días', '30d+'];
  const colors = ['#12a56b', '#18a3c5', '#f2b134', '#e0662b', '#d6455a'];
  const counts = [0, 0, 0, 0, 0];
  open.forEach((l) => {
    counts[ageBucket(ageMinutes(l))] += 1;
  });
  const total = open.length || 1;

  return (
    <ChartBox height={280}>
      <Doughnut
        data={{
          labels: buckets,
          datasets: [{ data: counts, backgroundColor: colors.map((c) => `${c}66`), borderColor: colors, borderWidth: 2 }],
        }}
        options={{
          plugins: {
            legend: { ...legendBottom, labels: { ...legendBottom.labels, padding: 6, font: { size: 10 } } },
            tooltip: {
              callbacks: { label: (c) => `${c.label}: ${c.raw as number} leads (${pct(c.raw as number, total)}%)` },
            },
          },
        }}
      />
    </ChartBox>
  );
}

function EsperaContacto({ leads, advisors }: { leads: Lead[]; advisors: PresentAdvisor[] }) {
  // Leads en espera: Interesado (stage 0) + abiertos (nunca contactados).
  const espera = leads.filter((l) => l.stage === 0 && isAbierto(l));
  const rows = advisors
    .map((a) => {
      const af = espera.filter((l) => l.advisor === a.i);
      if (!af.length) return null;
      const mins = af.map(ageMinutes);
      const avg = Math.round(mins.reduce((s, v) => s + v, 0) / af.length);
      const sorted = [...mins].sort((x, y) => x - y);
      const med = sorted[Math.floor(af.length / 2)];
      return { label: `${a.short} (${af.length})`, avg, med };
    })
    .filter((r): r is { label: string; avg: number; med: number } => r !== null);

  if (rows.length === 0) {
    return <p className="mt-2 text-xs text-muted">Ningún lead en espera de primer contacto en el filtro actual.</p>;
  }

  return (
    <ChartBox height={280}>
      <Bar
        data={{
          labels: rows.map((r) => r.label),
          datasets: [
            {
              label: 'Espera promedio sin contactar',
              data: rows.map((r) => Number((r.avg / 60).toFixed(1))),
              backgroundColor: rows.map((r) => ageColor(r.avg, true)),
              borderColor: rows.map((r) => ageColor(r.avg, false)),
              borderWidth: 2,
            },
          ],
        }}
        options={{
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: { label: (c) => `Promedio: ${fmtAge(rows[c.dataIndex].avg)}  |  Mediana: ${fmtAge(rows[c.dataIndex].med)}` },
            },
          },
          scales: {
            x: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
            y: {
              beginAtZero: true,
              grid: { color: GRID_COLOR },
              ticks: { color: TICK_COLOR, callback: (v) => (Number(v) >= 24 ? `${Math.round(Number(v) / 24)}d` : `${v}h`) },
              title: { display: true, text: 'Horas en espera (sin primer contacto)', color: TICK_COLOR, font: { size: 10 } },
            },
          },
        }}
      />
    </ChartBox>
  );
}

function AgingTable({ leads, advisors }: { leads: Lead[]; advisors: PresentAdvisor[] }) {
  const open = leads.filter(isAbierto);
  const rows = advisors
    .map((a) => {
      const af = open.filter((l) => l.advisor === a.i);
      if (!af.length) return null;
      const mins = af.map(ageMinutes);
      const bucks = [0, 0, 0, 0, 0];
      mins.forEach((m) => {
        bucks[ageBucket(m)] += 1;
      });
      const avg = Math.round(mins.reduce((s, v) => s + v, 0) / af.length);
      return { name: a.short, total: af.length, bucks, avg, min: Math.min(...mins), max: Math.max(...mins) };
    })
    .filter((r): r is { name: string; total: number; bucks: number[]; avg: number; min: number; max: number } => r !== null);

  return (
    <DataTable
      rows={rows}
      columns={[
        { header: 'Asesor', cell: (r) => <b>{r.name}</b> },
        { header: 'Abiertos', cell: (r) => r.total, align: 'right' },
        { header: '<1h', cell: (r) => <span style={{ color: tc('#0e8a59') }}>{r.bucks[0]}</span>, align: 'right' },
        { header: '1h–24h', cell: (r) => <span style={{ color: tc('#18a3c5') }}>{r.bucks[1]}</span>, align: 'right' },
        { header: '1–7d', cell: (r) => <span style={{ color: tc('#f2b134') }}>{r.bucks[2]}</span>, align: 'right' },
        { header: '7–30d', cell: (r) => <span style={{ color: tc('#e0662b') }}>{r.bucks[3]}</span>, align: 'right' },
        { header: '30d+', cell: (r) => <span style={{ color: tc('#d6455a') }}>{r.bucks[4]}</span>, align: 'right' },
        { header: 'Promedio', cell: (r) => <b style={{ color: tc(ageColor(r.avg, false)) }}>{fmtAge(r.avg)}</b>, align: 'right' },
        { header: 'Más reciente', cell: (r) => <span style={{ color: tc('#0e8a59') }}>{fmtAge(r.min)}</span>, align: 'right' },
        { header: 'Más antiguo', cell: (r) => <span style={{ color: tc('#d6455a') }}>{fmtAge(r.max)}</span>, align: 'right' },
      ]}
    />
  );
}

// ── 07 · Perdidos ────────────────────────────────────────────────────

function PerdidaVsGanados({ leads, ganados, advisors }: AsesoresProps) {
  const rows = advisors
    .map((a) => {
      const af = leads.filter((l) => l.advisor === a.i);
      const lost = af.filter(isPerdido).length;
      const won = ventasDelPeriodo(af, ganados.filter((l) => l.advisor === a.i)).length;
      return {
        name: a.short,
        n: af.length,
        tasaPer: af.length ? Number(pct(lost, af.length)) : 0,
        tasaGan: af.length ? Number(pct(won, af.length)) : 0,
      };
    })
    .filter((r) => r.n > 0)
    .sort((a, b) => b.tasaPer - a.tasaPer);

  return (
    <ChartBox height={280}>
      <Bar
        data={{
          labels: rows.map((r) => r.name),
          datasets: [
            {
              label: '% Pérdida',
              data: rows.map((r) => r.tasaPer),
              backgroundColor: rows.map((r) => (r.tasaPer > 70 ? '#d6455a44' : r.tasaPer > 50 ? '#f2b13444' : '#12a56b22')),
              borderColor: rows.map((r) => (r.tasaPer > 70 ? '#d6455a' : r.tasaPer > 50 ? '#f2b134' : '#12a56b')),
              borderWidth: 2,
            },
            { label: '% Ganados/Sep', data: rows.map((r) => r.tasaGan), backgroundColor: '#12a56b44', borderColor: '#12a56b', borderWidth: 2 },
          ],
        }}
        options={{
          plugins: {
            legend: legendBottom,
            tooltip: {
              mode: 'index',
              intersect: false,
              callbacks: { label: (c) => `${c.dataset.label}: ${c.raw as number}% (${rows[c.dataIndex]?.n ?? 0} leads)` },
            },
          },
          scales: {
            x: { grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
            y: { beginAtZero: true, max: 100, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR, callback: (v) => `${v}%` } },
          },
        }}
      />
    </ChartBox>
  );
}

function RazonesGenerales({ leads, lossReasons }: { leads: Lead[]; lossReasons: string[] }) {
  const lost = leads.filter(isPerdido);
  const total = lost.length || 1;

  // Torta por grupo. Los perdidos sin motivo registrado van en su propia porción:
  // no son "Otro" (motivo registrado que no encajó), son un hueco de dato.
  const sinMotivo = lost.filter((l) => l.lossGroup === '').length;
  const gLabels = [...LOSS_GROUPS.map((g) => LOSS_GROUP_LABEL[g]), SIN_MOTIVO];
  const gCounts = [...LOSS_GROUPS.map((g) => lost.filter((l) => l.lossGroup === g).length), sinMotivo];
  const gColors = [...LOSS_GROUPS.map((g) => LOSS_GROUP_COLORS[g]), SIN_MOTIVO_COLOR];

  // Recuperables vs pérdidas duras.
  const recuperables = lost.filter((l) => l.recoverable).length;
  const duras = lost.length - recuperables;

  return (
    <>
      <ChartBox height={260}>
        <Doughnut
          data={{
            labels: gLabels,
            datasets: [
              {
                data: gCounts,
                backgroundColor: gColors.map((c) => `${c}66`),
                borderColor: gColors,
                borderWidth: 2,
              },
            ],
          }}
          options={{
            plugins: {
              legend: legendBottom,
              tooltip: { callbacks: { label: (c) => `${c.label}: ${c.raw as number} (${pct(c.raw as number, total)}%)` } },
            },
          }}
        />
      </ChartBox>
      <p className="mt-2 text-2xs text-muted">
        <b style={{ color: tc('#12a56b') }}>{recuperables}</b> recuperables ·{' '}
        <b style={{ color: tc('#d6455a') }}>{duras}</b> pérdidas duras · de {lost.length} perdidos
      </p>
    </>
  );
}

/**
 * Motivos específicos, a todo el ancho.
 *
 * Vive fuera de `RazonesGenerales` —que ocupa media rejilla junto al gráfico de
 * asesores— porque los motivos del CRM son frases largas y en media columna se
 * partían en tres renglones.
 */
function MotivosEspecificos({ leads, lossReasons }: { leads: Lead[]; lossReasons: string[] }) {
  const lost = leads.filter(isPerdido);

  // Los `-1` (el asesor no registró motivo) se muestran como "Sin motivo
  // registrado" en vez de omitirse: ese hueco de dato también es información.
  const conteo = new Map<number, number>();
  for (const l of lost) conteo.set(l.lossReason, (conteo.get(l.lossReason) ?? 0) + 1);

  const rows = [...conteo.entries()]
    .map(([idx, n]) => ({ label: idx === -1 ? 'Sin motivo registrado' : lossReasons[idx] ?? `#${idx}`, n }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 8);

  if (rows.length === 0) return null;

  return (
    <DataTable
      rows={rows}
      columns={[
        { header: 'Motivo', cell: (r) => r.label },
        { header: 'Perdidos', cell: (r) => r.n, align: 'right' },
        { header: '% de los perdidos', cell: (r) => `${pct(r.n, lost.length)}%`, align: 'right' },
      ]}
    />
  );
}

function EtapaPerdida({ leads, advisors }: { leads: Lead[]; advisors: PresentAdvisor[] }) {
  const lost = leads.filter(isPerdido);
  const datasets = STAGES.map((s, si) => ({
    label: s,
    data: advisors.map((a) => lost.filter((l) => l.advisor === a.i && l.stage === si).length),
    backgroundColor: STAGE_BG[si],
    borderColor: STAGE_BRD[si],
    borderWidth: 1,
  })).filter((d) => d.data.some((v) => v > 0));

  return (
    <ChartBox height={300}>
      <Bar
        data={{ labels: advisors.map((a) => a.short), datasets }}
        options={{
          plugins: {
            legend: { ...legendBottom, labels: { ...legendBottom.labels, padding: 6, font: { size: 10 } } },
            tooltip: { mode: 'index' },
          },
          scales: {
            x: { stacked: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
            y: { stacked: true, beginAtZero: true, grid: { color: GRID_COLOR }, ticks: { color: TICK_COLOR } },
          },
        }}
      />
    </ChartBox>
  );
}

interface AdvisorLossRow {
  name: string;
  total: number;
  counts: Record<LossGroup, number>;
  sinMotivo: number;
  /** `null` cuando el asesor no registró el motivo de ninguna pérdida. */
  top: LossGroup | null;
}

function RazonesPorAsesor({ leads, advisors }: { leads: Lead[]; advisors: PresentAdvisor[] }) {
  const rows = advisors
    .map((a): AdvisorLossRow | null => {
      const af = leads.filter((l) => l.advisor === a.i && isPerdido(l));
      if (!af.length) return null;

      const counts = {} as Record<LossGroup, number>;
      LOSS_GROUPS.forEach((g) => {
        counts[g] = 0;
      });
      let sinMotivo = 0;
      af.forEach((l) => {
        if (l.lossGroup === '') sinMotivo += 1;
        else counts[l.lossGroup] += 1;
      });

      // "Principal razón" se elige sólo entre motivos realmente registrados:
      // "no lo registró" no es una razón de pérdida y ganaría por goleada.
      const registrados = LOSS_GROUPS.filter((g) => counts[g] > 0);
      const top = registrados.length
        ? registrados.reduce((best, g) => (counts[g] > counts[best] ? g : best), registrados[0])
        : null;

      return { name: a.short, total: af.length, counts, sinMotivo, top };
    })
    .filter((r): r is AdvisorLossRow => r !== null);

  return (
    <DataTable
      rows={rows}
      columns={[
        { header: 'Asesor', cell: (r) => <b>{r.name}</b> },
        { header: 'Perdidos', cell: (r) => r.total, align: 'right' },
        ...LOSS_GROUPS.map((g) => ({
          header: LOSS_GROUP_LABEL[g],
          align: 'right' as const,
          cell: (r: AdvisorLossRow) => (
            <span>
              <span style={{ color: tc(LOSS_GROUP_COLORS[g]) }}>{r.counts[g]}</span>{' '}
              <small className="text-muted">({pct(r.counts[g], r.total)}%)</small>
            </span>
          ),
        })),
        {
          header: SIN_MOTIVO,
          align: 'right' as const,
          cell: (r) => (
            <span>
              <span style={{ color: tc(SIN_MOTIVO_COLOR) }}>{r.sinMotivo}</span>{' '}
              <small className="text-muted">({pct(r.sinMotivo, r.total)}%)</small>
            </span>
          ),
        },
        {
          header: 'Principal razón',
          cell: (r) =>
            r.top ? (
              <span
                className="rounded-full px-2 py-0.5 text-2xs font-semibold"
                style={{ background: tc(`${LOSS_GROUP_COLORS[r.top]}22`), color: tc(LOSS_GROUP_COLORS[r.top]) }}
              >
                {LOSS_GROUP_LABEL[r.top]}
              </span>
            ) : (
              <span className="text-2xs text-muted">—</span>
            ),
        },
      ]}
    />
  );
}
