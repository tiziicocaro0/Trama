import Campo from '../../../components/ui/Campo.jsx'
import CasillaOvillo from '../../../components/ui/CasillaOvillo.jsx'
import SelectorCategoria from '../../../components/ui/SelectorCategoria.jsx'
import {
  CATEGORIAS_COMUNICACION,
  FORMAS_COMUNICACION,
  ICONOS_COMUNICACION,
  TONOS_COMUNICACION,
} from '../camposAporte.js'

export default function CamposComunicacion({
  parte,
  extra,
  setExtra,
  errores,
  disabled,
}) {
  function cambiarCampo(nombre, valor) {
    setExtra((actual) => ({
      ...actual,
      [nombre]: valor,
    }))
  }

  if (parte === 'categoria') {
    return (
      <SelectorCategoria
        etiqueta="¿Sobre qué aspecto querés aportar?"
        opciones={CATEGORIAS_COMUNICACION}
        iconos={ICONOS_COMUNICACION}
        tonos={TONOS_COMUNICACION}
        valor={extra.categoria}
        onCambiar={(valor) => cambiarCampo('categoria', valor)}
        disabled={disabled}
        error={errores.categoria}
      />
    )
  }

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 font-semibold">
          ¿Cómo se comunica?
        </legend>

        <div className="flex flex-wrap gap-2">
          {FORMAS_COMUNICACION.map(([valor, etiqueta]) => (
            <CasillaOvillo
              key={valor}
              tamano="chico"
              className="rounded-full border border-borde bg-superficie px-3 py-2 has-checked:border-primario has-checked:bg-fondo"
              checked={extra.formasComunicacion?.includes(valor) ?? false}
              onChange={(event) =>
                setExtra((actual) => ({
                  ...actual,
                  formasComunicacion: event.target.checked
                    ? [...(actual.formasComunicacion ?? []), valor]
                    : (actual.formasComunicacion ?? []).filter(
                        (forma) => forma !== valor,
                      ),
                }))
              }
              disabled={disabled}
            >
              {etiqueta}
            </CasillaOvillo>
          ))}
        </div>

        {errores.formasComunicacion && (
          <p role="alert" className="mt-1 text-sm text-error">
            {errores.formasComunicacion}
          </p>
        )}
      </fieldset>

      {extra.formasComunicacion?.includes('OTRA') && (
        <div>
          <label
            htmlFor="otra-forma-comunicacion"
            className="mb-2 block font-semibold"
          >
            Otra forma de comunicación
          </label>

          <Campo
            id="otra-forma-comunicacion"
            value={extra.otraForma ?? ''}
            maxLength={150}
            onChange={(event) =>
              cambiarCampo('otraForma', event.target.value)
            }
            disabled={disabled}
            aria-invalid={Boolean(errores.otraForma)}
          />

          {errores.otraForma && (
            <p role="alert" className="mt-1 text-sm text-error">
              {errores.otraForma}
            </p>
          )}
        </div>
      )}

      {[
        ['comoHablarle', '¿Cómo conviene hablarle?'],
        ['queEvitar', '¿Qué evitar?'],
      ].map(([nombre, etiqueta]) => (
        <div key={nombre}>
          <label
            htmlFor={nombre}
            className="mb-2 block font-semibold"
          >
            {etiqueta}
          </label>

          <textarea
            id={nombre}
            value={extra[nombre] ?? ''}
            onChange={(event) =>
              cambiarCampo(nombre, event.target.value)
            }
            maxLength={2000}
            rows={3}
            disabled={disabled}
            aria-invalid={Boolean(errores[nombre])}
            className="w-full rounded-md border border-borde bg-superficie p-4 text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario"
          />

          {errores[nombre] && (
            <p role="alert" className="mt-1 text-sm text-error">
              {errores[nombre]}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}