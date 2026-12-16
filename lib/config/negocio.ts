import type { LossGroup } from '@/lib/types';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * CONFIGURACIÓN DE NEGOCIO
 *
 * Todo lo que NO vive en Pipedrive se edita aquí. El resto (leads, etapas,
 * fuentes, campañas, asesores, motivos de pérdida) se lee del CRM en vivo.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Orden canónico de proyectos. Debe coincidir con los pipelines de Pipedrive. */
export const PROJECTS = [
  'Inari 101',
  'Tinguazul 2A',
  'Tinguazul 1',
  'Bodegas',
  'Otros Inmuebles',
  'Locales',
  'Coworking',
  'Oficinas',
] as const;

/** Proyectos de obra propia vs. intermediación inmobiliaria. */
export const CONSTRUCTORA_IDX = [0, 1, 2];
export const INMOBILIARIA_IDX = [3, 4, 5, 6, 7];

/**
 * Pipeline de Pipedrive → índice en `PROJECTS`.
 * Se empareja por nombre (no por id) para sobrevivir a cambios de id.
 */
export const PIPELINE_TO_PROJECT: Record<string, number> = {
  'Inari 101': 0,
  'Tinguazul 2A': 1,
  'Tinguazul 1': 2,
  Bodegas: 3,
  'Otros Inmuebles': 4,
  Locales: 5,
  Coworking: 6,
  Oficinas: 7,
};

/** Embudo unificado. Los pipelines de constructora e inmobiliaria convergen aquí. */
export const STAGES = [
  'Interesado',
  'Contactado',
  'Cita Agendada',
  'Visitado',
  'Negociación',
  'Separación',
  'Firma & Entrega',
] as const;

/**
 * Nombre de etapa en Pipedrive → índice en `STAGES`.
 *
 * Los pipelines de inmobiliaria tienen una etapa "Segunda Visita" que el embudo
 * unificado no modela. La mapeamos a "Visitado" en lugar de "Negociación":
 * una segunda visita no implica que haya arrancado la negociación, y contarla
 * como tal inflaría la conversión del fondo del embudo.
 */
export const STAGE_TO_IDX: Record<string, number> = {
  Interesado: 0,
  Contactado: 1,
  'Cita Agendada': 2,
  Visitado: 3,
  'Segunda Visita': 3,
  Negociación: 4,
  Separación: 5,
  'Firma & Entrega': 6,
};

/** Umbrales del embudo, por índice de etapa. */
export const STAGE_CONTACTADO = 1;
export const STAGE_CITA = 2;
export const STAGE_VISITA = 3;
export const STAGE_NEGOCIACION = 4;
export const STAGE_SEPARACION = 5;

/**
 * Etapas que se ofrecen en el filtro "Etapa" de la barra principal.
 *
 * El filtro lee la etapa **actual** del trato —dónde está parado hoy—, no la
 * más avanzada que alcanzó. Es la lectura que el equipo comercial ya tiene en
 * la cabeza porque es la del CRM, y en los perdidos dice dónde se cayeron.
 *
 * ⚠️ No confundir con los umbrales `STAGE_*` de arriba: los KPIs del embudo
 * (citas, visitas, separaciones) siguen contando por etapa alcanzada
 * (`stage >= X`). Filtrar por "Interesado" deja esos KPIs en cero, y eso es
 * correcto: nadie que siga en Interesado ha llegado a una cita.
 *
 * "Firma & Entrega" queda fuera por decisión de Mercadeo — el filtro cubre la
 * gestión comercial, no la posventa. Consecuencia: un trato ya en firma no
 * aparece bajo ninguna opción del filtro.
 */
export const STAGE_FILTER_IDX = [0, 1, 2, 3, 4, 5];

/**
 * Días máximos que un lead abierto puede pasar sin movimiento antes de contarse
 * como vencido ("rotting"), por índice de proyecto → índice de etapa.
 *
 * ⚠️ No existe en Pipedrive — es una política comercial, se edita a mano.
 *
 * La constructora corre a otro ritmo que la inmobiliaria: 2–5 días vs. 7–10.
 * Tinguazul 1 va en `null` porque está en cierre de inventario y no se audita.
 * Una etapa sin umbral (p. ej. "Separación" en inmobiliaria) tampoco se audita.
 */
export const ROTTEN_DAYS: Record<number, Record<number, number> | null> = {
  0: { 0: 2, 1: 2, 2: 3, 3: 5, 4: 3, 5: 3 },
  1: { 0: 2, 1: 2, 2: 3, 3: 5, 4: 3, 5: 3 },
  2: null,
  3: { 0: 7, 1: 10, 2: 10, 3: 10, 4: 10, 6: 10 },
  4: { 0: 7, 1: 10, 2: 10, 3: 10, 4: 10, 6: 10 },
  5: { 0: 7, 1: 10, 2: 10, 3: 10, 4: 10, 6: 10 },
  6: { 0: 7, 1: 10, 2: 10, 3: 10, 4: 10, 6: 10 },
  7: { 0: 7, 1: 10, 2: 10, 3: 10, 4: 10, 6: 10 },
};

/**
 * Proyectos que cada asesor tiene asignados. Alimenta la alerta de gestión
 * cruzada del capítulo 04 de Gerencia.
 *
 * ⚠️ No existe en Pipedrive — es una asignación comercial, se edita a mano.
 *
 * La política es exclusividad dentro de la constructora: los asesores de Inari
 * no atienden Tinguazul, y al contrario. Una actividad sobre un proyecto que no
 * está en su lista no es gestión, es un error de operación del CRM —gestión
 * cargada al usuario equivocado, o una automatización disparando con el token
 * de otro— y el tablero la **marca sin descontarla**: la cifra tiene que seguir
 * cuadrando con el CRM mientras el error se corrige.
 *
 * La llave se compara contra el **primer nombre** del usuario de Pipedrive,
 * normalizado (minúsculas, sin tildes). Amarrar la política al nombre completo
 * la rompería en silencio el día que a alguien le agreguen un apellido o le
 * corrijan un tilde en el CRM.
 *
 * Sólo se auditan los asesores listados aquí. Uno que no aparezca —los de
 * inmobiliaria, un apoyo comercial, un usuario nuevo— no genera alerta nunca.
 */
export const ADVISOR_PROJECTS: Record<string, number[]> = {
  cristhiam: [0],
  damariz: [0],
  oscar: [1, 2],
};

/**
 * Proyectos donde la exclusividad se audita.
 *
 * Sólo la constructora. Un asesor de Inari que registre gestión en Bodegas u
 * Oficinas no se marca: la regla que pidió Gerencia es Inari ↔ Tinguazul, y
 * ampliarla de más llenaría el tablero de alertas que nadie pidió.
 */
export const ADVISOR_SCOPE_IDX = CONSTRUCTORA_IDX;

/**
 * Tipos de actividad que cuentan como reunión agendada con el cliente.
 *
 * Son los `key_string` de `/activityTypes`. Hoy la cuenta tiene un solo tipo
 * para esto (`meeting` = "Reunión"), y bajo él se agendan reuniones, citas y
 * visitas; el resto (`call`, `whatsapp`, `email`, `task`) es gestión de
 * contacto, no un bloque de agenda.
 */
export const MEETING_TYPES = ['meeting'];

/**
 * Etiquetas de trato que **no** son una campaña outbound.
 *
 * En el CRM la etiqueta carga dos cosas distintas: en qué campaña de
 * reactivación entró un lead —lo que mide el capítulo 06 de Mercadeo— y su
 * estado comercial ("Cotizó", "warmlead"), que no es una campaña de nada. Sin
 * esta lista el capítulo mezclaría ambas y la efectividad quedaría diluida.
 *
 * Los tratos sin etiqueta tampoco entran, pero se excluyen aparte en el propio
 * capítulo: "Sin etiqueta" es una etiqueta sintética del dashboard, no una del
 * CRM, y ponerla aquí escondería la regla.
 *
 * Se compara normalizado (sin tildes ni mayúsculas): da igual cómo lo escriban
 * en Pipedrive.
 */
export const OUTBOUND_EXCLUDED_LABELS = ['Cotizó', 'warmlead'];

/**
 * Usuarios de Pipedrive que **no son personas**: lo que crean lo crea una
 * automatización.
 *
 * · 25619101 — dueño del token de la API (Sebastián Gilede). Con su usuario
 *   escriben ISA (agente de CIFRA) y el cron de reactivación: notas "Resumen
 *   ISA", "Llamada de reactivación de ISA", "Reactivación V1/V2/V3 enviada".
 *   También es el **propietario por defecto** de los leads que ISA todavía no
 *   le pasó a un asesor.
 * · 25982717 — Quiiven (Miguel Rojas): notas "Respuestas del formulario".
 *
 * El capítulo de prioridad de Comercial COIS los usa para dos cosas: no contar
 * sus actividades como gestión del asesor, y marcar como "sin asesor" un trato
 * que siga a su nombre. Se identifican por id, que no cambia aunque se edite el
 * nombre del usuario.
 */
export const USUARIOS_AUTOMATIZACION = [25619101, 25982717];

/**
 * Cuántos días de notas se leen de Pipedrive para calificar los leads abiertos
 * de la constructora (formulario de pauta y conversaciones de ISA). Más atrás
 * casi no hay leads abiertos, y cada 500 notas es una request más por hora.
 */
export const PRIO_NOTAS_DIAS = 90;

/** Etiqueta sintética que el dashboard le pone a los tratos sin etiquetar. */
export const SIN_ETIQUETA = 'Sin etiqueta';

/**
 * Desfase entre la hora que devuelve Pipedrive (UTC) y la hora de Bogotá.
 *
 * Sólo importa donde la **hora del día** es el dato — el mapa de calor de
 * reuniones. Sin corregirlo, la agenda comercial aparece cinco horas corrida y
 * el pico de las 3 p. m. se lee a las 8 p. m. Colombia no aplica horario de
 * verano, así que el desfase es constante todo el año.
 */
export const CRM_UTC_OFFSET_HOURS = -5;

/** Paleta por índice de `PROJECTS`. */
export const PROJECT_COLORS = [
  '#0b5f7e', '#f2b134', '#8a6bbf', '#18a3c5',
  '#12a56b', '#ff8a3d', '#d6455a', '#94a3b8',
];

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * INVERSIÓN EN MERCADEO
 *
 * ⚠️ No existe en Pipedrive — sale del P&G de Mercadeo y se actualiza a mano.
 *
 * La fuente de verdad es la matriz `INVERSION_RUBROS` (rubro × mes × bolsa).
 * Los totales de Digital / No-Digital NO se guardan: se derivan sumando los
 * rubros según su bandera `digital`. Guardarlos duplicados fue el error del
 * prototipo HTML — dos números que dicen lo mismo terminan discrepando.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Bolsa presupuestal. Cada una cubre uno o varios proyectos. */
export type Bolsa = 'inari' | 'tng' | 'dep' | 'ter' | 'loc' | 'cow' | 'ofi';

/** Bolsas de la unidad inmobiliaria: una por embudo, como los cuadros del P&G. */
export const BOLSAS_INMOBILIARIA: Bolsa[] = ['dep', 'ter', 'loc', 'cow', 'ofi'];

/** Índices de `PROJECTS` que consume cada bolsa. */
export const BOLSA_PROJECTS: Record<Bolsa, number[]> = {
  inari: [0],
  tng: [1, 2],
  dep: [3],
  ter: [4],
  loc: [5],
  cow: [6],
  ofi: [7],
};

export const BOLSA_LABEL: Record<Bolsa, string> = {
  inari: 'Inari 101',
  tng: 'Tinguazul',
  dep: 'Bodegas / Depósitos',
  ter: 'Otros Inmuebles (Op. terceros)',
  loc: 'Locales',
  cow: 'Coworking',
  ofi: 'Oficinas',
};

/** Meses con presupuesto cargado, en orden cronológico. */
export const INVERSION_MESES = [
  '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11',
];

export interface Rubro {
  label: string;
  /**
   * Clasificación digital / no-digital definida por Mercadeo. Es la que parte
   * el gasto en las dos bolsas del capítulo 05 y la que alimenta el CPL:
   * el CPL digital sólo puede dividir la inversión **digital**.
   */
  digital: boolean;
  /**
   * Fuente(s) del CRM a las que Mercadeo atribuye el rubro. No se usa para
   * calcular — queda documentada y visible en el desglose para que la
   * clasificación sea auditable frente al P&G.
   */
  fuentes: string[];
}

/** 16 conceptos del P&G. El orden fija los índices de `INVERSION_RUBROS`. */
export const RUBROS: Rubro[] = [
  { label: 'Publicidad Digital', digital: true, fuentes: ['Facebook', 'Instagram', 'LinkedIn', 'Redes Sociales'] },
  { label: 'Portales Inmobiliarios', digital: true, fuentes: ['Finca Raiz', 'Proppit'] },
  { label: 'Campañas CRM-WhatsApp', digital: true, fuentes: ['Whatsapp'] },
  { label: 'Banderas', digital: false, fuentes: ['Sala de Negocios'] },
  { label: 'Valla', digital: false, fuentes: ['Valla'] },
  { label: 'Volantes y otros', digital: false, fuentes: ['Volante'] },
  { label: 'Brochures - Ayuda de ventas', digital: false, fuentes: ['Sala de Negocios'] },
  { label: 'Eventos / Ruedas de negocio', digital: false, fuentes: ['Activaciones de marca'] },
  { label: 'Desarrollo Chat IA', digital: true, fuentes: ['Whatsapp'] },
  { label: 'Página Web', digital: true, fuentes: ['Página Web'] },
  { label: 'Tour Virtuales', digital: true, fuentes: ['Página Web'] },
  { label: '1 Módulo con equipos', digital: false, fuentes: ['Activaciones de marca'] },
  { label: 'Obsequio para clientes', digital: false, fuentes: ['Sala de Negocios'] },
  { label: 'Activaciones / Ferias', digital: false, fuentes: ['Activaciones de marca'] },
  { label: 'Relaciones públicas / PR', digital: false, fuentes: ['Referidos'] },
  { label: 'Merchandising', digital: false, fuentes: ['Sala de Negocios'] },
];

/**
 * Inversión en COP: `[bolsa][índice de RUBROS][índice de INVERSION_MESES]`.
 * Las filas van en el mismo orden que `RUBROS` y las columnas que `INVERSION_MESES`.
 */
export const INVERSION_RUBROS: Record<Bolsa, number[][]> = {
  inari: [
    /*  0 Publicidad Digital*/ [0, 5_800_000, 200_000, 5_600_000, 3_400_000, 5_500_000, 5_404_688, 5_100_000, 21_514_001, 6_938_408, 6_285_580],
    /*  1 Portales           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  2 CRM-WhatsApp       */ [56_478, 85_133, 84_306, 283_615, 0, 0, 111_580, 0, 5_000_000, 2_370_712, 0],
    /*  3 Banderas           */ [0, 3_478_370, 606_900, 0, 0, 0, 606_900, 0, 0, 0, 0],
    /*  4 Valla              */ [374_078, 0, 890_477, 0, 306_425, 0, 4_998_000, 0, 353_430, 3_989_475, 1_007_930],
    /*  5 Volantes           */ [0, 1_391_110, 119_000, 142_800, 1_582_700, 0, 756_840, 0, 0, 309_400, 82_110],
    /*  6 Brochures          */ [0, 0, 4_581_500, 0, 0, 0, 0, 0, 0, 0, 92_439],
    /*  7 Eventos            */ [0, 0, 1_326_255, 0, 0, 0, 684_250, 0, 333_200, 1_100_000, 0],
    /*  8 Chat IA            */ [1_900_947, 1_565_253, 1_530_537, 1_494_080, 6_411_909, 902_524, 2_000_000, 375_000, 2_659_800, 375_000, 375_000],
    /*  9 Página Web         */ [0, 0, 0, 0, 0, 0, 61_600, 0, 235_618, 3_041_181, 0],
    /* 10 Tour Virtuales     */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 11 1 Módulo           */ [0, 0, 0, 0, 0, 0, 0, 0, 10_000_000, 3_933_029, 0],
    /* 12 Obsequio           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 13 Activaciones       */ [314_262, 971_778, 993_849, 0, 2_204_910, 1_000_500, 0, 3_795_022, 0, 0, 1_918_280],
    /* 14 PR                 */ [73_800, 0, 0, 0, 300_000, 1_785_000, 0, 0, 0, 0, 0],
    /* 15 Merchandising      */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  tng: [
    /*  0 Publicidad Digital*/ [4_760_000, 3_000_000, 3_000_000, 2_987_520, 2_512_480, 3_642_000, 5_041_027, 0, 2_040_000, 2_641_666, 2_550_000],
    /*  1 Portales           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  2 CRM-WhatsApp       */ [48_239, 67_948, 77_237, 236_054, 0, 0, 94_501, 0, 3_000_000, 2_204_822, 0],
    /*  3 Banderas           */ [0, 0, 0, 1_213_800, 0, 0, 1_213_800, 0, 0, 0, 809_200],
    /*  4 Valla              */ [60_000, 676_872, 0, 0, 0, 0, 0, 2_499_000, 2_526_370, 0, 0],
    /*  5 Volantes           */ [0, 198_730, 404_600, 353_352, 2_084_788, 557_289, 351_050, 0, 0, 589_050, 148_274],
    /*  6 Brochures          */ [0, 202_300, 0, 440_300, 0, 0, 0, 0, 0, 0, 0],
    /*  7 Eventos            */ [272_462, 1_140_568, 1_198_092, 0, 2_311_700, 0, 684_250, 0, 349_990, 0, 0],
    /*  8 Chat IA            */ [989_687, 937_981, 1_033_922, 890_121, 6_594_266, 813_284, 2_000_000, 375_000, 375_000, 375_000, 375_000],
    /*  9 Página Web         */ [0, 0, 53_000, 3_374_388, 0, 0, 0, 0, 0, 0, 0],
    /* 10 Tour Virtuales     */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 11 1 Módulo           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 12 Obsequio           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 13 Activaciones       */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 14 PR                 */ [0, 0, 60_000, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 15 Merchandising      */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // ── Inmobiliaria: un cuadro del P&G por embudo ───────────────────────────
  //
  // La suma de las cinco bolsas da peso a peso el cuadro consolidado
  // "Inmobiliaria" de Gasto INMO. Contabilidad prorratea en quintos los gastos
  // compartidos (portales, Chat IA, CRM-WhatsApp, PR, eventos) y las cifras
  // traen centavos: se redondearon de modo que el consolidado cuadre exacto.
  // Lo que sí es propio de cada embudo es la pauta, la valla, los volantes y
  // el tour virtual.
  //
  // Julio trae un valor **negativo** en Portales Inmobiliarios (−$792.362 en
  // total): es la reversión contable de cargos de portales. Se carga tal cual
  // viene del P&G — ajustarlo a cero haría que el dashboard dejara de cuadrar
  // contra el estado de resultados, que es la única razón por la que esta
  // matriz existe.
  // Gasto INMO › Depósitos (fila 113)
  dep: [
    /*  0 Publicidad Digital*/ [870_622, 892_360, 0, 215_977, 0, 293_757, 2_675_782, 473_603, 500_735, 583_930, 524_898],
    /*  1 Portales           */ [22_000, 266_489, 202_094, 0, 244_489, 0, -158_472, 195_076, 374_000, 244_489, 0],
    /*  2 CRM-WhatsApp       */ [1_518, 1_025, 1_014, 0, 0, 2_947, 4_871, 0, 0, 0, 0],
    /*  3 Banderas           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  4 Valla              */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  5 Volantes           */ [0, 0, 380_000, 0, 0, 163_324, 0, 81_662, 0, 0, 0],
    /*  6 Brochures          */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  7 Eventos            */ [12_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  8 Chat IA            */ [0, 223_509, 59_094, 105_578, 56_338, 80_408, 0, 0, 0, 0, 0],
    /*  9 Página Web         */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 10 Tour Virtuales     */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 11 1 Módulo           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 12 Obsequio           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 13 Activaciones       */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 14 PR                 */ [150_925, 150_925, 75_462, 75_462, 0, 0, 0, 0, 0, 75_462, 75_463],
    /* 15 Merchandising      */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // Gasto INMO › Operación de terceros (fila 25)
  ter: [
    /*  0 Publicidad Digital*/ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  1 Portales           */ [22_000, 266_489, 202_093, 0, 244_489, 0, -158_473, 195_075, 374_000, 244_489, 0],
    /*  2 CRM-WhatsApp       */ [1_517, 1_025, 1_015, 0, 0, 2_946, 4_872, 0, 0, 0, 0],
    /*  3 Banderas           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  4 Valla              */ [0, 0, 250_000, 0, 651_750, 0, 0, 0, 0, 0, 0],
    /*  5 Volantes           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  6 Brochures          */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  7 Eventos            */ [12_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  8 Chat IA            */ [0, 223_508, 59_093, 105_579, 56_337, 80_409, 0, 0, 0, 0, 0],
    /*  9 Página Web         */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 10 Tour Virtuales     */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 11 1 Módulo           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 12 Obsequio           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 13 Activaciones       */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 14 PR                 */ [150_924, 150_924, 75_463, 75_463, 0, 0, 0, 0, 0, 75_463, 75_463],
    /* 15 Merchandising      */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // Gasto INMO › Locales propios (fila 47)
  loc: [
    /*  0 Publicidad Digital*/ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  1 Portales           */ [22_000, 266_489, 202_094, 0, 244_489, 0, -158_473, 195_076, 374_000, 244_489, 0],
    /*  2 CRM-WhatsApp       */ [1_517, 1_025, 1_014, 0, 0, 2_946, 4_872, 0, 0, 0, 0],
    /*  3 Banderas           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  4 Valla              */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 484_000],
    /*  5 Volantes           */ [0, 244_986, 230_000, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  6 Brochures          */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  7 Eventos            */ [12_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  8 Chat IA            */ [0, 223_508, 59_093, 105_578, 56_338, 80_409, 0, 0, 0, 0, 0],
    /*  9 Página Web         */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 10 Tour Virtuales     */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 11 1 Módulo           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 12 Obsequio           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 13 Activaciones       */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 14 PR                 */ [150_925, 150_925, 75_463, 75_463, 0, 0, 0, 0, 0, 75_463, 75_462],
    /* 15 Merchandising      */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // Gasto INMO › Coworking (fila 91)
  cow: [
    /*  0 Publicidad Digital*/ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  1 Portales           */ [22_000, 266_489, 202_094, 0, 244_489, 0, -158_472, 195_076, 374_000, 244_489, 0],
    /*  2 CRM-WhatsApp       */ [1_518, 1_025, 1_014, 0, 0, 2_947, 4_871, 0, 0, 0, 0],
    /*  3 Banderas           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  4 Valla              */ [0, 0, 0, 0, 0, 0, 86_000, 0, 0, 0, 0],
    /*  5 Volantes           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  6 Brochures          */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  7 Eventos            */ [12_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  8 Chat IA            */ [0, 223_509, 59_094, 105_578, 56_338, 80_408, 0, 0, 0, 0, 0],
    /*  9 Página Web         */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 10 Tour Virtuales     */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 11 1 Módulo           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 12 Obsequio           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 13 Activaciones       */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 14 PR                 */ [150_925, 150_925, 75_462, 75_462, 0, 0, 0, 0, 0, 75_462, 75_462],
    /* 15 Merchandising      */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // Gasto INMO › Oficinas propias (fila 69)
  ofi: [
    /*  0 Publicidad Digital*/ [0, 0, 0, 800_000, 0, 0, 0, 0, 0, 0, 0],
    /*  1 Portales           */ [22_000, 266_489, 202_094, 0, 367_984, 123_495, -158_472, 195_076, 374_000, 244_489, 0],
    /*  2 CRM-WhatsApp       */ [1_518, 1_025, 1_014, 0, 0, 2_947, 4_871, 0, 0, 0, 0],
    /*  3 Banderas           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  4 Valla              */ [0, 0, 0, 1_704_000, 0, 1_116_000, 0, 0, 0, 0, 2_140_000],
    /*  5 Volantes           */ [0, 0, 260_000, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  6 Brochures          */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  7 Eventos            */ [12_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /*  8 Chat IA            */ [0, 223_509, 59_094, 105_578, 56_338, 80_408, 0, 0, 0, 0, 0],
    /*  9 Página Web         */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 10 Tour Virtuales     */ [0, 1_200_000, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 11 1 Módulo           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 12 Obsequio           */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 13 Activaciones       */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    /* 14 PR                 */ [150_925, 150_925, 75_462, 75_462, 0, 0, 0, 0, 0, 75_462, 75_462],
    /* 15 Merchandising      */ [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
};

/**
 * Notas de gasto atípico: el desglose que Contabilidad deja como comentario en
 * una celda del P&G. El valor de la matriz NO se toca —sigue cuadrando contra
 * el estado de resultados—; la nota sólo explica de qué está hecho.
 *
 * La suma de `items` tiene que dar exactamente la celda
 * `INVERSION_RUBROS[bolsa][rubro][mes]`. Si no cuadra, la tabla no pinta la nota.
 */
/** Tipos en el orden en que la nota los agrupa. */
export const NOTA_TIPOS = [
  'Pauta Meta · agosto',
  'Pauta Meta · septiembre',
  'Influenciador',
  'Producción',
  'Data de mercado',
] as const;
export type InversionNotaTipo = (typeof NOTA_TIPOS)[number];

export interface InversionNotaItem {
  fecha: string;
  proveedor: string;
  concepto: string;
  contrato: string;
  valor: number;
  /** Qué compró realmente la plata, aunque el P&G lo cargue a pauta. */
  tipo: InversionNotaTipo;
}

export interface InversionNota {
  bolsa: Bolsa;
  /** Índice de `RUBROS`. */
  rubro: number;
  /** Mes de `INVERSION_MESES`. */
  mes: string;
  resumen: string;
  items: InversionNotaItem[];
}

export const INVERSION_NOTAS: InversionNota[] = [
  {
    // P&G 50-Mercadeo, Gasto COIS!AB28 (ejecutado, corte octubre).
    // Corte noviembre: Contabilidad subió la celda a $21.514.001 sin actualizar el
    // comentario (sigue en $21.254.000). La nota no cuadra y queda oculta.
    bolsa: 'inari',
    rubro: 0,
    mes: '2026-09',
    resumen:
      'Gasto atípico. Del total, sólo $8,26M es pauta Meta de septiembre: $4,74M es pauta Meta de agosto causada en ' +
      'septiembre, $0,4M es influenciador, y $7,85M no es compra de medios (producción de video y data de mercado). ' +
      'El CPL de septiembre de Inari queda inflado y el de agosto subestimado.',
    items: [
      { fecha: '01-sep', proveedor: 'Meta', concepto: 'Pauta Facebook agosto 2026 (pago 18-ago)', contrato: '1730451', valor: 2_500_000, tipo: 'Pauta Meta · agosto' },
      { fecha: '01-sep', proveedor: 'GoBig Agency', concepto: 'Video pauta con modelo (producción, no pauta)', contrato: '1730436', valor: 3_094_000, tipo: 'Producción' },
      { fecha: '01-sep', proveedor: 'Meta', concepto: 'Pauta Facebook agosto 2026 (pago 31-ago)', contrato: '1730458', valor: 500_000, tipo: 'Pauta Meta · agosto' },
      { fecha: '01-sep', proveedor: 'Meta', concepto: 'Pauta Facebook agosto 2026 (pago 31-ago)', contrato: '1730458', valor: 1_735_019, tipo: 'Pauta Meta · agosto' },
      { fecha: '04-sep', proveedor: 'Meta', concepto: 'Pauta Facebook septiembre 2026 (pago 1-sep)', contrato: '1730460', valor: 2_264_981, tipo: 'Pauta Meta · septiembre' },
      { fecha: '15-sep', proveedor: 'Faber Yamit Corredor Alvarado', concepto: 'Pauta influenciador Faber', contrato: '1730465', valor: 400_000, tipo: 'Influenciador' },
      { fecha: '16-sep', proveedor: 'Meta', concepto: 'Pauta Facebook septiembre 2026 (pago 9-sep)', contrato: '1730463', valor: 3_000_000, tipo: 'Pauta Meta · septiembre' },
      { fecha: '22-sep', proveedor: 'La Galería Inmobiliaria', concepto: 'Koggi & LGI (data de mercado, no pauta)', contrato: '1730452', valor: 4_760_000, tipo: 'Data de mercado' },
      { fecha: '24-sep', proveedor: 'Meta', concepto: 'Pauta Facebook septiembre 2026 (pago 21-sep)', contrato: '1730467', valor: 2_000_000, tipo: 'Pauta Meta · septiembre' },
      { fecha: '29-sep', proveedor: 'Meta', concepto: 'Pauta Facebook septiembre 2026 (pago 25-sep), contrato abierto', contrato: '1730474', valor: 1_000_000, tipo: 'Pauta Meta · septiembre' },
    ],
  },
];

/** Colores de la partición digital / no-digital. Se usan en chart y tabla. */
export const DIGITAL_COLOR = '#60a5fa';
export const NO_DIGITAL_COLOR = '#ffb27a';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * BUYER PERSONA — campos de perfilamiento del CRM
 *
 * Son campos personalizados de Pipedrive que el asesor diligencia a mano en la
 * sala. Se resuelven **por nombre**, no por hash: los hashes cambian si alguien
 * recrea el campo, y un hash muerto deja el capítulo en blanco sin avisar. Un
 * campo que no aparezca en `dealFields` se marca `ausente` y el capítulo lo
 * dibuja como tarjeta apagada con el nombre que buscó, para que se vea cuál
 * hay que corregir.
 *
 * ⚠️ El sesgo que hay que tener presente al leer todo este capítulo: el asesor
 * perfila al lead que le interesa. Con índices de diligenciamiento bajos, esto
 * describe a quien el asesor decidió perfilar, no a quien consulta.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Cómo se dibuja un campo de perfilamiento. */
export type PerfilViz =
  /** Pocas categorías sin orden natural → dona. */
  | 'torta'
  /** Categorías con orden propio (edad, hijos) → barra vertical en ese orden. */
  | 'barra'
  /** Texto libre con cola larga (localidad, profesión) → barra horizontal top-N. */
  | 'ranking'
  /** Numérico continuo → histograma sobre `buckets`. */
  | 'histograma';

/** Eje de lectura del perfil. */
export type PerfilGrupo = 'demo' | 'psico' | 'econ';

export const PERFIL_GRUPO_LABEL: Record<PerfilGrupo, string> = {
  demo: 'Demográfico',
  psico: 'Psicográfico',
  econ: 'Económico',
};

export interface PerfilBucket {
  label: string;
  /** Límite inferior inclusivo; `null` = sin piso. */
  min: number | null;
  /** Límite superior exclusivo; `null` = sin techo. */
  max: number | null;
}

export interface PerfilCampo {
  label: string;
  /**
   * Nombres aceptados del campo en Pipedrive. Se comparan normalizados (sin
   * tildes ni mayúsculas), así que basta con listar las variantes de redacción.
   * El primero es el que se le muestra a Mercadeo cuando el campo no aparece.
   */
  alias: string[];
  viz: PerfilViz;
  grupo: PerfilGrupo;
  /**
   * Orden canónico de las categorías. Los valores que el CRM traiga fuera de
   * esta lista se dibujan después, ordenados por frecuencia.
   */
  orden?: string[];
  /** Cuántas categorías muestra un `ranking` antes de agrupar en "Otros". */
  topN?: number;
  /** Cortes del histograma, sólo para `viz: 'histograma'`. */
  buckets?: PerfilBucket[];
  /**
   * `true` cuando el 0 significa "sin diligenciar", no "cero".
   *
   * Presupuesto y Área exportan 0 por defecto en casi toda la base: contarlos
   * como diligenciados inflaría la cobertura con miles de ceros que nadie
   * escribió.
   */
  ceroEsVacio?: boolean;
}

/**
 * Los 13 campos del capítulo. El orden fija los índices de `Lead.perfil`, así
 * que insertar uno en la mitad invalida los datos ya servidos: agregar al final.
 */
export const PERFIL_CAMPOS: PerfilCampo[] = [
  { label: 'Género', alias: ['Genero', 'Género'], viz: 'torta', grupo: 'demo', orden: ['Masculino', 'Femenino'] },
  {
    label: 'Edad',
    alias: ['Edad'],
    viz: 'barra',
    grupo: 'demo',
    orden: ['18 a 25', '26 a 35', '36 a 45', '46 a 55', '56 a 65', 'Más de 66'],
  },
  {
    label: 'Interés',
    alias: ['Interés', 'Interes'],
    viz: 'torta',
    grupo: 'psico',
    orden: ['Habitar', 'Invertir', 'Invertir, Habitar'],
  },
  {
    label: 'Estado civil',
    alias: ['Estado civil'],
    viz: 'torta',
    grupo: 'demo',
    orden: ['Soltera/o', 'Casada/o', 'Unión Libre', 'Divorciada/o', 'Viuda/o', 'No Informa'],
  },
  { label: 'Localidad', alias: ['Localidad'], viz: 'ranking', grupo: 'demo', topN: 12 },
  { label: 'Profesión', alias: ['Profesión', 'Profesion'], viz: 'ranking', grupo: 'econ', topN: 12 },
  {
    label: 'Número de hijos',
    alias: ['Número de hijos', 'Numero de hijos'],
    viz: 'barra',
    grupo: 'demo',
    orden: ['0', '1', '2', '3', '4'],
  },
  {
    label: 'Mascotas',
    alias: ['Mascotas'],
    viz: 'torta',
    grupo: 'psico',
    orden: ['Si tiene', 'No tiene', 'No responde'],
  },
  {
    label: 'Número de vehículos',
    alias: ['Número de vehiculos', 'Numero de vehiculos', 'Número de vehículos'],
    viz: 'barra',
    grupo: 'econ',
    orden: ['0', '1', '2', '3'],
  },
  {
    label: 'Entrega con acabados',
    alias: ['Entrega con Acabados (Si/No)', 'Entrega con acabados', 'Entrega con Acabados'],
    viz: 'torta',
    grupo: 'psico',
    orden: ['Si', 'No'],
  },
  {
    // No lo pidió Mercadeo en la primera lista, pero es la variable económica
    // que decide tipología en un producto premium y ya está en el CRM.
    label: 'Ingresos mensuales',
    alias: ['Ingresos mensuales'],
    viz: 'barra',
    grupo: 'econ',
    orden: [
      '1.3 a 3', '3.1 a 5', '5.1 a 7', '7.1 a 10', '10.1 a 13', '13.1 a 15',
      '15.1 a 18', '18.1 a 20', '20.1 a 25', '25.1 a 30', '30.1 a 40',
      '40.1 a 50', 'Más 50',
    ],
  },
  {
    label: 'Presupuesto apartamento',
    alias: ['Presupuesto Apartamento', 'Presupuesto apartamento'],
    viz: 'histograma',
    grupo: 'econ',
    ceroEsVacio: true,
    buckets: [
      { label: 'Menos de $500M', min: null, max: 500_000_000 },
      { label: '$500M a $1.000M', min: 500_000_000, max: 1_000_000_000 },
      { label: '$1.000M a $1.500M', min: 1_000_000_000, max: 1_500_000_000 },
      { label: '$1.500M a $2.000M', min: 1_500_000_000, max: 2_000_000_000 },
      { label: 'Más de $2.000M', min: 2_000_000_000, max: null },
    ],
  },
  {
    label: 'Área requerida',
    alias: ['Área Requerida', 'Area Requerida', 'Área requerida'],
    viz: 'histograma',
    grupo: 'econ',
    ceroEsVacio: true,
    buckets: [
      { label: 'Hasta 50 m²', min: null, max: 51 },
      { label: '51 a 70 m²', min: 51, max: 71 },
      { label: '71 a 90 m²', min: 71, max: 91 },
      { label: '91 a 110 m²', min: 91, max: 111 },
      { label: 'Más de 110 m²', min: 111, max: null },
    ],
  },
];

/** Índices en `PERFIL_CAMPOS`, para no escribir números mágicos. */
export const PERFIL_GENERO = 0;
export const PERFIL_EDAD = 1;
export const PERFIL_INTERES = 2;
export const PERFIL_ESTADO_CIVIL = 3;
export const PERFIL_LOCALIDAD = 4;
export const PERFIL_PROFESION = 5;
export const PERFIL_HIJOS = 6;
export const PERFIL_MASCOTAS = 7;
export const PERFIL_VEHICULOS = 8;
export const PERFIL_ACABADOS = 9;
export const PERFIL_INGRESOS = 10;
export const PERFIL_PRESUPUESTO = 11;
export const PERFIL_AREA = 12;

/**
 * Campos que tienen que estar los cuatro para que el trato cuente como
 * "núcleo completo".
 *
 * Es la muestra sobre la que se puede cruzar dos variables sin inventar: un
 * trato con género pero sin edad no sirve para decir "hombres de 36 a 45".
 */
export const PERFIL_NUCLEO = [PERFIL_GENERO, PERFIL_EDAD, PERFIL_INTERES, PERFIL_LOCALIDAD];

/**
 * Semáforo de suficiencia sobre el número de tratos con núcleo completo.
 * Debajo de 1.000 no se llama buyer persona: se llama perfil preliminar.
 */
export const PERFIL_UMBRALES = { descriptivo: 400, accionable: 1_000 } as const;

/**
 * Debajo de este índice de perfilamiento, el perfil describe a quien el asesor
 * decidió perfilar y no a quien consulta. El capítulo lo dice en pantalla.
 */
export const PERFIL_SESGO_PCT = 40;

/** Paleta de las categorías de perfil. 12 tonos, se repite si hacen falta más. */
export const PERFIL_COLORS = [
  '#ff8a3d', '#0b5f7e', '#18a3c5', '#f2b134', '#6d4fa8', '#12a56b',
  '#d6455a', '#5b8def', '#ffb27a', '#9be3c3', '#c7b2fb', '#64748b',
];

export const SIN_PERFIL = 'Sin diligenciar';
export const SIN_PERFIL_COLOR = '#94a3b8';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * TASAS DE CONVERSIÓN DE MERCADO
 *
 * ⚠️ No salen de Pipedrive ni se calculan: son el **estándar del sector** que
 * Mercadeo usa como referencia, y se actualizan a mano.
 *
 * Son una regla, no una medición. El dashboard las muestra al lado de sus
 * propias cifras para dar contexto, pero nunca las mezcla con ellas: si alguna
 * vez estos números terminan alimentando un cálculo, deja de ser una referencia
 * y se convierte en un dato inventado circulando por el tablero.
 *
 * Los cinco pasos calzan uno a uno con las transiciones de `STAGES`:
 * Interesado → Contactado → Cita Agendada → Visitado → Negociación →
 * Separación. "Firma & Entrega" queda fuera porque es posventa, igual que en
 * el filtro de etapa.
 *
 * ⚠️ AQUÍ SE GUARDA LA TASA **ETAPA A ETAPA**, QUE ES COMO LA ENTREGA LA FUENTE.
 * Lo que el tablero **muestra** es el acumulado desde Interesado, que calcula
 * `tasasDesdeInteresado()`. El acumulado no se guarda: sería el mismo dato dos
 * veces y terminaría discrepando, igual que habría pasado con los totales de
 * inversión. Para cambiar lo que se ve en pantalla se edita el paso de abajo,
 * no el resultado.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export interface TasaMercado {
  /** Etapa que se alcanza en este paso, con los nombres de `STAGES`. */
  etapa: string;
  /** Versión corta para las tarjetas angostas. */
  corto: string;
  /** Tasa etapa a etapa del canal digital (contra la etapa anterior), en %. */
  digital: number;
  /** Tasa etapa a etapa del canal no digital (contra la etapa anterior), en %. */
  noDigital: number;
  /**
   * Color propio del paso. Siguen el orden del embudo y están escogidos para
   * distinguirse entre sí de un vistazo, que es justo para lo que sirven.
   */
  color: string;
}

export const TASAS_MERCADO: TasaMercado[] = [
  { etapa: 'Contactado', corto: 'Contacto', digital: 67, noDigital: 95, color: '#0b5f7e' },
  { etapa: 'Cita agendada', corto: 'Cita', digital: 20, noDigital: 80, color: '#18a3c5' },
  { etapa: 'Visitado', corto: 'Visita', digital: 55, noDigital: 95, color: '#f2b134' },
  { etapa: 'Negociación', corto: 'Negociación', digital: 25, noDigital: 28, color: '#d6455a' },
  { etapa: 'Separación', corto: 'Separación', digital: 67, noDigital: 77, color: '#12a56b' },
];

/**
 * La misma referencia, leída desde el arranque del embudo: de cada 100
 * interesados, cuántos llegan a esta etapa.
 *
 * Es la lectura que pidió Mercadeo y la que sirve para planear: dice cuántos
 * leads hay que meter arriba para sacar una separación abajo. La tasa etapa a
 * etapa no lo dice —un 67% de Negociación a Separación suena bien y esconde
 * que sólo 1,8 de cada 100 llegaron a negociar.
 */
export interface TasaAcumulada extends Omit<TasaMercado, 'digital' | 'noDigital'> {
  /** % de los interesados que llega a esta etapa, canal digital. */
  digital: number;
  /** % de los interesados que llega a esta etapa, canal no digital. */
  noDigital: number;
}

export function tasasDesdeInteresado(): TasaAcumulada[] {
  let dig = 100;
  let nodig = 100;
  return TASAS_MERCADO.map((t) => {
    dig = (dig * t.digital) / 100;
    nodig = (nodig * t.noDigital) / 100;
    return { ...t, digital: dig, noDigital: nodig };
  });
}

/**
 * Metas de las etapas intermedias del embudo.
 *
 * No se cargan a mano: salen de la meta de leads multiplicada por las tasas de
 * `tasasDesdeInteresado()`. Por eso viven aparte de `META` —ahí sólo va lo que
 * Mercadeo teclea— y por eso dependen del canal.
 */
export interface MetasEtapa {
  contactados: number;
  citas: number;
  visitas: number;
  negociaciones: number;
  separaciones: number;
}

/** Metas base que Mercadeo carga a mano. Todo lo demás se deriva de aquí. */
export interface MetaBase {
  leads: number;
  cierres: number;
}

export interface Goal {
  leads: number;
  cierres: number;
  /** Tasa de cierre objetivo, en %. Derivada: `cierres / leads`. */
  tasa: number;
  /**
   * Metas de etapa del canal filtrado. `null` cuando la barra no tiene canal
   * escogido: cada canal tiene su propia tasa y no hay una sola que aplique.
   * Promediarlas inventaría un número que no es de nadie.
   */
  etapas: MetasEtapa | null;
  /** Las dos referencias, para mostrarlas lado a lado cuando no hay canal. */
  porCanal: { digital: MetasEtapa; noDigital: MetasEtapa };
}

/**
 * Metas mensuales por proyecto.
 * ⚠️ No existe en Pipedrive — se actualiza a mano.
 * La clave es el índice en `PROJECTS`; Tinguazul 1 comparte la meta de 2A.
 *
 * Sólo dos números por proyecto: los leads que Mercadeo se compromete a meter
 * arriba del embudo, y los cierres que Comercial se compromete a sacar abajo.
 * Citas, visitas, negociaciones y separaciones ya **no** se teclean: son el
 * resultado de aplicarle a los leads las tasas de mercado, así que no pueden
 * contradecirlas.
 *
 * Los cierres siguen siendo la meta comercial pactada (3/mes) y no el 4,4% que
 * darían las tasas — decisión de Sebas el 23-sep-2026. Es el único punto donde
 * la meta se aparta de la fórmula, y es a propósito: subirla a 13 cuadruplica
 * el compromiso con Gerencia y eso no se cambia desde un archivo de config.
 */
export const META: Record<number, MetaBase> = {
  0: { leads: 296, cierres: 3 },
  1: { leads: 296, cierres: 3 },
  2: { leads: 296, cierres: 3 },
};

/**
 * Metas de etapa para una meta de leads y un canal.
 *
 * `null` en `digital` significa "sin canal escogido", y entonces no hay metas
 * de etapa: ver el comentario de `Goal.etapas`.
 */
export function metasEtapa(leads: number, digital: boolean): MetasEtapa {
  const t = tasasDesdeInteresado();
  const pct = (i: number) => Math.round((leads * (digital ? t[i].digital : t[i].noDigital)) / 100);
  // Los índices siguen el orden de TASAS_MERCADO: 0 Contactado, 1 Cita,
  // 2 Visitado, 3 Negociación, 4 Separación.
  return {
    contactados: pct(0),
    citas: pct(1),
    visitas: pct(2),
    negociaciones: pct(3),
    separaciones: pct(4),
  };
}

/**
 * Fuentes que cuentan como tráfico digital. Se comparan normalizadas
 * (sin tildes, minúsculas) contra el campo "Fuente" de Pipedrive.
 */
export const DIGITAL_SOURCES = [
  'instagram',
  'facebook',
  'whatsapp',
  'pagina web',
  'pag. web',
  'google',
  'redes sociales',
  'redes soc.',
  'campana email',
  'email',
  'finca raiz',
  'proppit',
  'linkedin',
  'internet',
  'organico sitio web',
  'estrenar vivienda',
];

/** Fuentes con pauta pagada en Meta Ads. */
export const META_ADS_SOURCES = ['instagram', 'facebook'];

/** Pauta digital total: Meta Ads + WhatsApp. */
export const PAID_SOURCES = ['instagram', 'facebook', 'whatsapp'];

/**
 * Clasificación de los `lost_reason` de Pipedrive en grupos accionables.
 * El primer patrón que coincide gana, así que el orden importa.
 */
export const LOSS_GROUP_RULES: Array<{ pattern: RegExp; group: LossGroup }> = [
  { pattern: /no contesta|datos de contacto|faltan datos|no solicit/i, group: 'Contactabilidad' },
  { pattern: /no califica|presupuesto|no cumple condicional|busca vis|otra ciudad|busca renta/i, group: 'Mal segmento' },
  { pattern: /^producto|proveedor/i, group: 'Producto' },
  { pattern: /no est[aá] interesad|perdi[oó] inter[eé]s|no es el momento|curioso|desisti|otra inversi[oó]n|ya compr/i, group: 'Interes' },
  { pattern: /duplicado|prueba/i, group: 'Otro' },
];

/**
 * Un lead "recuperable" es uno al que se le puede volver a tocar la puerta:
 * nunca contestó, o dijo que no era el momento. Lo contrario es una pérdida
 * "dura" — no califica, el producto no le sirve, o ya compró.
 */
export const RECOVERABLE_RULES = [
  /no contesta/i,
  /no es el momento/i,
  /faltan datos/i,
  /no solicit/i,
  /perdi[oó] inter[eé]s/i,
  /curioso/i,
];

/** Paleta por fuente. Las no listadas caen al gris de `SOURCE_FALLBACK`. */
export const SOURCE_COLORS: Record<string, string> = {
  Instagram: '#e1306c',
  Facebook: '#1877f2',
  Whatsapp: '#25d366',
  WhatsApp: '#25d366',
  'Sala de Negocios': '#e0662b',
  'Pagina Web': '#0b5f7e',
  'Pág. Web': '#0b5f7e',
  Google: '#ea4335',
  Referidos: '#8a6bbf',
  'Redes Sociales': '#ec4899',
  'Activaciones de marca': '#1f9e8f',
  Broker: '#6d4fa8',
  'Valla Comercial': '#5fd8a5',
  'Campaña Email': '#5b8def',
  'Finca Raiz': '#f2b134',
  Proppit: '#10b981',
  'Por definir': '#64748b',
};
export const SOURCE_FALLBACK = '#94a3b8';

export const ADVISOR_COLORS = [
  '#e1306c', '#1877f2', '#25d366', '#f2b134', '#0b5f7e',
  '#ea4335', '#8a6bbf', '#1f9e8f', '#e0662b', '#5b8def', '#5fd8a5',
];

export const LOSS_GROUPS: LossGroup[] = [
  'Contactabilidad',
  'Interes',
  'Producto',
  'Mal segmento',
  'Otro',
];

/** Etiqueta de presentación. La llave `Interes` va sin tilde por compatibilidad. */
export const LOSS_GROUP_LABEL: Record<LossGroup, string> = {
  Contactabilidad: 'Contactabilidad',
  Interes: 'Interés',
  Producto: 'Producto',
  'Mal segmento': 'Mal segmento',
  Otro: 'Otro',
};

export const LOSS_GROUP_COLORS: Record<LossGroup, string> = {
  Contactabilidad: '#d6455a',
  Interes: '#f2b134',
  Producto: '#0b5f7e',
  'Mal segmento': '#18a3c5',
  Otro: '#94a3b8',
};

/**
 * Etiqueta para los perdidos a los que nadie les registró el motivo (741 hoy).
 *
 * No son "Otro": "Otro" es un motivo que sí se registró y no encajó en ningún
 * grupo. Estos son un hueco de calidad de dato, y mezclarlos escondería el
 * problema. El HTML original los omitía en silencio, y por eso su donut de
 * motivos no sumaba el total de perdidos.
 */
export const SIN_MOTIVO = 'Sin motivo registrado';
export const SIN_MOTIVO_COLOR = '#94a3b8';

export const MONTH_SHORT = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

/** Los charts ignoran datos anteriores a este año. */
export const MIN_YEAR = '2025';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * COMERCIAL INM — ficha del cliente de la inmobiliaria
 *
 * Los cinco campos de Pipedrive que describen lo que busca un cliente de
 * Oficinas, Locales, Bodegas, Coworking u Otros Inmuebles. Alimentan el
 * capítulo 02 de la pestaña **Comercial INM**, que es el panel del asesor.
 *
 * Igual que el buyer persona, se resuelven **por nombre** (ver `perfil.ts`):
 * si alguien recrea un campo en el CRM y cambia el hash, la columna no se queda
 * en blanco en silencio, se marca ausente. La fuente no va aquí porque ya viaja
 * en `Lead.source`.
 *
 * El orden fija los índices de `Lead.ficha`: agregar siempre al final.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const FICHA_INM_CAMPOS: PerfilCampo[] = [
  { label: 'Inmueble', alias: ['Inmueble'], viz: 'ranking', grupo: 'econ', topN: 12 },
  {
    label: 'Tipo de inmueble',
    alias: ['Tipo de inmueble', 'Tipo inmueble'],
    viz: 'torta',
    grupo: 'econ',
    orden: ['Oficinas', 'Locales', 'Bodegas', 'Coworking', 'Otros Inmuebles', 'Apartamentos en venta'],
  },
  {
    // En el CRM el campo se llama "Entrega" y trae el estado de entrega
    // (Obra Gris, Obra Blanca, Adecuado, Amoblado). El Sí/No de acabados se
    // deriva de aquí con `ACABADOS_SI`, para no pedirle al equipo un campo nuevo.
    label: 'Entrega',
    alias: ['Entrega con Acabados (Si/No)', 'Entrega con acabados', 'Entrega'],
    viz: 'torta',
    grupo: 'econ',
    orden: ['Obra Gris', 'Obra Blanca', 'Adecuado', 'Amoblado'],
  },
  {
    label: 'Presupuesto',
    alias: ['Presupuesto'],
    viz: 'histograma',
    grupo: 'econ',
    ceroEsVacio: true,
    // Conviven cánones de arriendo y precios de venta: los cortes cubren los dos.
    buckets: [
      { label: 'Hasta $10M', min: null, max: 10_000_000 },
      { label: '$10M a $50M', min: 10_000_000, max: 50_000_000 },
      { label: '$50M a $500M', min: 50_000_000, max: 500_000_000 },
      { label: '$500M a $2.000M', min: 500_000_000, max: 2_000_000_000 },
      { label: 'Más de $2.000M', min: 2_000_000_000, max: null },
    ],
  },
  {
    label: 'Área requerida',
    alias: ['Área Requerida', 'Area Requerida', 'Área requerida'],
    viz: 'histograma',
    grupo: 'econ',
    ceroEsVacio: true,
    buckets: [
      { label: 'Hasta 50 m²', min: null, max: 51 },
      { label: '51 a 100 m²', min: 51, max: 101 },
      { label: '101 a 300 m²', min: 101, max: 301 },
      { label: '301 a 1.000 m²', min: 301, max: 1_001 },
      { label: 'Más de 1.000 m²', min: 1_001, max: null },
    ],
  },
];

export const FICHA_INMUEBLE = 0;
export const FICHA_TIPO = 1;
export const FICHA_ENTREGA = 2;
export const FICHA_PRESUPUESTO = 3;
export const FICHA_AREA = 4;

/**
 * Valores del campo "Entrega" que cuentan como **entrega con acabados**.
 *
 * ⚠️ Es una regla comercial, no un dato del CRM: se edita aquí. Obra gris y
 * obra blanca se leen como "sin acabados"; adecuado y amoblado, como "con
 * acabados". Cualquier valor nuevo que aparezca en el CRM y no esté en ninguna
 * de las dos listas se muestra como "Sin dato" hasta que se clasifique.
 */
export const ACABADOS_SI = ['Adecuado', 'Amoblado'];
export const ACABADOS_NO = ['Obra Gris', 'Obra Blanca'];
