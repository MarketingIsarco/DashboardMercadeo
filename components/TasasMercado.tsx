import { tasasDesdeInteresado } from '@/lib/config/negocio';
import { tc } from '@/lib/tema';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Banda de tasas de conversión de mercado.
 *
 * Va en el capítulo 01 de las cinco pestañas. Es una **referencia fija**: los
 * porcentajes vienen de `TASAS_MERCADO` en la configuración de negocio y no se
 * calculan con los leads del tablero. Por eso el pie de la banda lo dice en
 * voz alta — una fila de porcentajes en medio de un dashboard se lee como una
 * medición si nadie aclara que no lo es.
 *
 * Muestra el **acumulado desde Interesado**, no el paso a paso: de cada 100
 * interesados, cuántos llegan a esa etapa. La configuración guarda el paso a
 * paso y `tasasDesdeInteresado()` lo encadena, así que editar un paso mueve
 * esa tarjeta y todas las que vienen después — que es justo lo que pasa en la
 * realidad.
 *
 * Un solo componente para las cinco pestañas, no cinco copias: son cifras que
 * Mercadeo va a querer actualizar, y actualizarlas en cinco archivos es la
 * forma segura de que tres queden viejas.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * Dos decimales por debajo de 10, uno por encima. El fondo del embudo digital
 * cae a 1,23% y redondearlo a un decimal borra la diferencia entre etapas que
 * en la práctica son muy distintas.
 */
function pct(v: number): string {
  return v >= 10 ? v.toFixed(1) : v.toFixed(2);
}

export function TasasMercado({
  /**
   * El filtro de Canal de la barra principal: `true` = sólo digital,
   * `false` = sólo no digital, `null` = ambos.
   *
   * La banda lo sigue porque cada canal tiene su propio estándar y mostrar los
   * dos cuando el usuario ya escogió uno es ruido. Sin filtro no hay un
   * estándar único que aplique —el universo es mixto— así que muestra los dos
   * en vez de escoger uno por su cuenta.
   */
  digital,
  /** Texto extra para la pestaña que no tiene filtro de canal. */
  nota,
}: {
  digital: boolean | null;
  nota?: string;
}) {
  const ambos = digital === null;
  const canal = ambos ? 'Digital y No digital' : digital ? 'Digital' : 'No digital';
  const tasas = tasasDesdeInteresado();

  return (
    <div className="mt-5">
      <h3 className="mb-1 text-xs font-semibold text-dim">
        Tasas de conversión de mercado · <span className="text-muted">{canal}</span>
      </h3>
      <p className="mb-2 text-2xs text-muted">
        Estándar del sector, acumulado <b>desde Interesado</b>: de cada 100 interesados, cuántos llegan a esa etapa.{' '}
        {nota}
      </p>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {tasas.map((t, i) => (
          <div
            key={t.etapa}
            className="rounded-lg border border-[#e2e8f0] dark:border-[#2e3440] bg-card px-3 py-2"
            // El color del paso va en el borde izquierdo y en la cifra. Sólo en
            // la cifra se perdía en la retícula; sólo en el borde no se asocia
            // con el número.
            style={{ borderLeft: `3px solid ${t.color}` }}
          >
            <div className="flex items-center gap-1.5">
              <span
                className="text-[10px] font-bold tabular-nums"
                style={{ color: tc(t.color) }}
              >
                {i + 1}
              </span>
              <span className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-dim">
                {t.etapa}
              </span>
            </div>

            {ambos ? (
              <div className="mt-1 flex items-baseline gap-3">
                <span>
                  <span className="text-[19px] font-extrabold leading-none" style={{ color: tc(t.color) }}>
                    {pct(t.digital)}%
                  </span>
                  <span className="ml-1 text-[10px] text-muted">dig.</span>
                </span>
                <span>
                  <span className="text-[19px] font-extrabold leading-none" style={{ color: tc(t.color) }}>
                    {pct(t.noDigital)}%
                  </span>
                  <span className="ml-1 text-[10px] text-muted">no dig.</span>
                </span>
              </div>
            ) : (
              <div className="mt-1 text-[26px] font-extrabold leading-none" style={{ color: tc(t.color) }}>
                {pct(digital ? t.digital : t.noDigital)}%
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="mt-1.5 text-2xs text-muted">
        Cifras de referencia cargadas a mano, no calculadas con los leads del tablero: no se mueven con los filtros de
        periodo, proyecto ni etapa. En <code>TASAS_MERCADO</code> se edita la tasa de cada paso; lo que se ve aquí es
        el encadenado desde Interesado.
      </p>
    </div>
  );
}
