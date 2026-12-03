import { PROJECTS } from '@/lib/config/negocio';
import { QR_CODIGOS, QR_ESCANEOS, QR_MESES } from '@/lib/config/qr';
import type { QrMedio } from '@/lib/config/qr';
import type { FilterState } from '@/lib/selectors';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * CÓDIGOS QR — derivaciones del capítulo 09 de Mercadeo.
 *
 * Los datos no vienen de Pipedrive (ver `lib/config/qr.ts`). Aquí se recortan
 * con los mismos filtros de la barra principal:
 *   · Proyecto: un código entra si su proyecto está seleccionado. Los códigos
 *     sin proyecto (Otros) sólo aparecen cuando no hay proyecto puesto.
 *   · Fechas: por mes calendario completo, igual que la inversión del cap. 06 —
 *     el escaneo está cargado al mes y no se prorratea por días.
 * El resto de filtros (fuente, etapa, asesor…) no aplica: un escaneo no es un
 * trato y no tiene esos atributos.
 *
 * La comparación de estado es **mes contra mes calendario** (el último mes del
 * periodo vs. el anterior), no ventanas móviles de 30 días: una ventana móvil
 * no se puede cruzar con el filtro de meses.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const QR_GRUPOS = ['Inari 101', 'Tinguazul', 'Isarco Inmobiliaria', 'Otros'] as const;
export type QrGrupo = (typeof QR_GRUPOS)[number];
export const QR_GRUPO_COLOR: Record<QrGrupo, string> = {
  'Inari 101': '#3fb6d8',
  Tinguazul: '#f2b134',
  'Isarco Inmobiliaria': '#12a56b',
  Otros: '#94a3b8',
};

export const QR_MEDIO_LABEL: Record<QrMedio, string> = {
  valla: 'Valla',
  digital: 'Digital',
  volante: 'Volante',
  pendon: 'Pendón',
  prensa: 'Prensa',
  otro: 'Otro (ascensores, POP…)',
};

/** Ventana del mapa de calor; lo que cae fuera se informa aparte. */
export const QR_HORA_DESDE = 6;
export const QR_HORA_HASTA = 22;

/** Umbrales de estado: crece desde +20 %, cae desde −30 %. */
export const QR_UMBRAL_CRECE = 0.2;
export const QR_UMBRAL_CAE = -0.3;

export type QrEstado = 'Crece' | 'Nuevo' | 'Estable' | 'Cae' | 'Inactivo' | 'Nunca escaneado';

export function grupoDe(proyecto: number | null): QrGrupo {
  if (proyecto === 0) return 'Inari 101';
  if (proyecto === 1 || proyecto === 2) return 'Tinguazul';
  if (proyecto === null) return 'Otros';
  return 'Isarco Inmobiliaria';
}

export function proyectoLabel(proyecto: number | null): string {
  return proyecto === null ? 'Otros' : PROJECTS[proyecto] ?? 'Otros';
}

/** Meses con datos de QR que sobreviven a los filtros de fecha. */
export function qrMeses(filters: FilterState): string[] {
  return QR_MESES.filter((m) => {
    if (filters.year && !m.startsWith(filters.year)) return false;
    if (filters.months.length && !filters.months.includes(m)) return false;
    if (filters.exMonths.includes(m)) return false;
    if (filters.dateFrom && m < filters.dateFrom.slice(0, 7)) return false;
    if (filters.dateTo && m > filters.dateTo.slice(0, 7)) return false;
    return true;
  });
}

/** Índices de `QR_CODIGOS` que pasan el filtro de proyecto. */
export function qrCodigosFiltro(filters: FilterState): number[] {
  const sel = new Set(filters.projects);
  return QR_CODIGOS.map((_, i) => i).filter((i) => {
    if (!sel.size) return true;
    const p = QR_CODIGOS[i].proyecto;
    return p !== null && sel.has(p);
  });
}

export interface QrFila {
  codigo: string;
  pieza: string;
  proyecto: string;
  grupo: QrGrupo;
  medio: QrMedio;
  /** Escaneos en los meses del periodo. */
  periodo: number;
  /** Escaneos del último mes del periodo y del mes anterior a ese. */
  ultimo: number;
  anterior: number;
  /** Acumulado desde la creación hasta el cierre del periodo. */
  acumulado: number;
  /** Escaneos por mes, de `QR_MESES[0]` al cierre del periodo. */
  serie: number[];
  estado: QrEstado;
  sinCampana: boolean;
}

export interface QrResumen {
  vacio: boolean;
  meses: string[];
  /** Último mes del periodo y el anterior (aunque el anterior no esté filtrado). */
  mesFin: string | null;
  mesAnterior: string | null;
  escPeriodo: number;
  escUltimo: number;
  escAnterior: number;
  /** Variación % último vs. anterior; null si el anterior es 0. */
  variacion: number | null;
  activos: number;
  creados: number;
  nunca: number;
  filas: QrFila[];
  /** Escaneos por grupo y mes del periodo (sólo grupos con códigos). */
  mensual: { grupo: QrGrupo; serie: number[] }[];
  medios: { medio: QrMedio; esc: number; activos: number; total: number }[];
  /** `[día 0..6][hora 0..23]` en el periodo. */
  heat: number[][];
  /** Escaneos del periodo fuera de la ventana horaria del mapa. */
  fueraDeHora: number;
  alertas: { tipo: 'Cae' | 'Inactivo' | 'Sin escaneos' | 'Sin campaña'; texto: string }[];
}

export function estadoDe(ultimo: number, anterior: number, acumulado: number): QrEstado {
  if (acumulado === 0) return 'Nunca escaneado';
  if (ultimo === 0) return 'Inactivo';
  if (anterior === 0) return ultimo === acumulado ? 'Nuevo' : 'Crece';
  const v = (ultimo - anterior) / anterior;
  if (v >= QR_UMBRAL_CRECE) return 'Crece';
  if (v <= QR_UMBRAL_CAE) return 'Cae';
  return 'Estable';
}

const ORDEN_ALERTA = { Cae: 0, Inactivo: 1, 'Sin escaneos': 2, 'Sin campaña': 3 } as const;

export function qrResumen(filters: FilterState): QrResumen {
  const meses = qrMeses(filters);
  const vacioBase: QrResumen = {
    vacio: true, meses, mesFin: null, mesAnterior: null, escPeriodo: 0, escUltimo: 0, escAnterior: 0,
    variacion: null, activos: 0, creados: 0, nunca: 0, filas: [], mensual: [], medios: [],
    heat: Array.from({ length: 7 }, () => Array(24).fill(0)), fueraDeHora: 0, alertas: [],
  };
  if (!meses.length) return vacioBase;

  const mesFin = meses[meses.length - 1];
  const fin = QR_MESES.indexOf(mesFin);
  const ant = fin - 1;
  const enPeriodo = new Set(meses.map((m) => QR_MESES.indexOf(m)));
  // Un código creado después del cierre del periodo todavía no existía.
  const codigos = qrCodigosFiltro(filters).filter((i) => QR_CODIGOS[i].creado <= mesFin);
  if (!codigos.length) return { ...vacioBase, mesFin, mesAnterior: ant >= 0 ? QR_MESES[ant] : null };
  const enScope = new Set(codigos);

  const serie = new Map<number, number[]>(codigos.map((i) => [i, Array(fin + 1).fill(0)]));
  const heat = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
  let fueraDeHora = 0;
  for (const [c, m, d, h, n] of QR_ESCANEOS) {
    if (!enScope.has(c) || m > fin) continue;
    serie.get(c)![m] += n;
    if (enPeriodo.has(m)) {
      heat[d][h] += n;
      if (h < QR_HORA_DESDE || h > QR_HORA_HASTA) fueraDeHora += n;
    }
  }

  const filas: QrFila[] = codigos.map((i) => {
    const q = QR_CODIGOS[i];
    const s = serie.get(i)!;
    const periodo = s.reduce((a, v, m) => a + (enPeriodo.has(m) ? v : 0), 0);
    const ultimo = s[fin] ?? 0;
    const anterior = ant >= 0 ? s[ant] ?? 0 : 0;
    const acumulado = s.reduce((a, v) => a + v, 0);
    return {
      codigo: q.codigo, pieza: q.pieza, proyecto: proyectoLabel(q.proyecto), grupo: grupoDe(q.proyecto),
      medio: q.medio, periodo, ultimo, anterior, acumulado, serie: s,
      estado: estadoDe(ultimo, anterior, acumulado), sinCampana: q.sinCampana,
    };
  });
  filas.sort((a, b) => b.periodo - a.periodo || b.acumulado - a.acumulado || a.pieza.localeCompare(b.pieza, 'es'));

  const escPeriodo = filas.reduce((a, f) => a + f.periodo, 0);
  const escUltimo = filas.reduce((a, f) => a + f.ultimo, 0);
  const escAnterior = filas.reduce((a, f) => a + f.anterior, 0);

  const mesesIdx = meses.map((m) => QR_MESES.indexOf(m));
  const mensual = QR_GRUPOS.filter((g) => filas.some((f) => f.grupo === g)).map((g) => ({
    grupo: g,
    serie: mesesIdx.map((m) => filas.filter((f) => f.grupo === g).reduce((a, f) => a + (f.serie[m] ?? 0), 0)),
  }));

  const porMedio = new Map<QrMedio, { esc: number; activos: number; total: number }>();
  for (const f of filas) {
    const r = porMedio.get(f.medio) ?? { esc: 0, activos: 0, total: 0 };
    r.esc += f.periodo;
    r.total += 1;
    if (f.periodo > 0) r.activos += 1;
    porMedio.set(f.medio, r);
  }
  const medios = [...porMedio.entries()]
    .map(([medio, r]) => ({ medio, ...r }))
    .sort((a, b) => b.esc - a.esc || b.total - a.total);

  const alertas: QrResumen['alertas'] = [];
  const nombre = (f: QrFila) => `${f.pieza} (${f.proyecto})`;
  for (const f of filas) {
    if (f.estado === 'Cae') alertas.push({ tipo: 'Cae', texto: `${nombre(f)}: pasó de ${f.anterior} a ${f.ultimo} escaneos mes contra mes.` });
    if (f.estado === 'Inactivo')
      alertas.push({ tipo: 'Inactivo', texto: `${nombre(f)}: ${f.acumulado} ${f.acumulado === 1 ? 'escaneo' : 'escaneos'} en total, ninguno en el último mes.` });
    if (f.estado === 'Nunca escaneado')
      alertas.push({ tipo: 'Sin escaneos', texto: `${nombre(f)}: ningún escaneo desde que se creó. Verificar instalación.` });
    if (f.sinCampana) alertas.push({ tipo: 'Sin campaña', texto: `${nombre(f)}: el código no tiene campaña asignada en el catálogo de QR.` });
  }
  alertas.sort((a, b) => ORDEN_ALERTA[a.tipo] - ORDEN_ALERTA[b.tipo]);

  return {
    vacio: false,
    meses,
    mesFin,
    mesAnterior: ant >= 0 ? QR_MESES[ant] : null,
    escPeriodo,
    escUltimo,
    escAnterior,
    variacion: escAnterior ? ((escUltimo - escAnterior) / escAnterior) * 100 : null,
    activos: filas.filter((f) => f.periodo > 0).length,
    creados: filas.length,
    nunca: filas.filter((f) => f.estado === 'Nunca escaneado').length,
    filas,
    mensual,
    medios,
    heat,
    fueraDeHora,
    alertas,
  };
}
