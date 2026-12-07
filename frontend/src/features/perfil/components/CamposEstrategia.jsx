import {
  CATEGORIAS_ESTRATEGIA,
  CONTEXTOS_ESTRATEGIA,
  ICONOS_ESTRATEGIA,
  RESULTADOS_ESTRATEGIA,
  TONOS_ESTRATEGIA,
} from '../camposAporte.js'
import CasillaOvillo from '../../../components/ui/CasillaOvillo.jsx'
import CampoFormulario from '../../../components/ui/CampoFormulario.jsx'
import CampoDetalleOtro from './CampoDetalleOtro.jsx'
import SelectorCategoria from '../../../components/ui/SelectorCategoria.jsx'

export default function CamposEstrategia({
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
        etiqueta="Categoría"
        ayuda="Seleccioná el tipo de estrategia que querés compartir."
        obligatorio
        opciones={CATEGORIAS_ESTRATEGIA}
        valor={extra.categoria}
        onCambiar={(valor) =>
          cambiarCampo('categoria', valor)
        }
        iconos={ICONOS_ESTRATEGIA}
        tonos={TONOS_ESTRATEGIA}
        disabled={disabled}
        error={errores.categoria}
      />
    )
  }

  return (
    <div className="space-y-5">
      <CampoFormulario
        id="situacion-estrategia"
        label="¿En qué situación?"
        hint="Describí en qué momento o circunstancia aplicaste la estrategia."
        ayudaAntes
        obligatorio
        error={errores.situacion}
      >
        <textarea
          value={extra.situacion ?? ''}
          onChange={(evento) =>
            cambiarCampo('situacion', evento.target.value)
          }
          placeholder="Ej. Durante la transición del recreo al aula, cuando le cuesta retomar las actividades."
          maxLength={2000}
          rows={3}
          required
          disabled={disabled}
          className="w-full resize-y rounded-md border border-borde bg-superficie px-4 py-3 text-base text-texto placeholder:text-texto-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario"
        />
      </CampoFormulario>

      <fieldset
        aria-describedby={[
          'resultado-estrategia-ayuda',
          errores.resultado && 'resultado-estrategia-error',
        ].filter(Boolean).join(' ')}
      >
        <legend className="mb-1 font-semibold">
          Resultado
          <span
            aria-hidden="true"
            className="ml-1 text-primario"
          >
            *
          </span>
        </legend>

        <p
          id="resultado-estrategia-ayuda"
          className="mb-2 text-sm text-texto-suave"
        >
          Indicá cómo respondió a la estrategia cuando la
          pusiste en práctica.
        </p>

        <div className="flex flex-wrap gap-2">
          {RESULTADOS_ESTRATEGIA.map(([valor, etiqueta]) => (
            <CasillaOvillo
              key={valor}
              tipo="radio"
              tamano="chico"
              name="resultadoEstrategia"
              className="min-h-11 rounded-full border border-borde bg-superficie px-3 has-checked:border-primario has-checked:bg-fondo"
              checked={extra.resultado === valor}
              onChange={() =>
                cambiarCampo('resultado', valor)
              }
              disabled={disabled}
            >
              {etiqueta}
            </CasillaOvillo>
          ))}
        </div>

        {errores.resultado && (
          <p
            id="resultado-estrategia-error"
            role="alert"
            className="mt-1 text-sm text-error"
          >
            {errores.resultado}
          </p>
        )}
      </fieldset>

      <fieldset aria-describedby="contextos-estrategia-ayuda">
        <legend className="mb-1 font-semibold">
          ¿Dónde suele funcionar?
          <span
            aria-hidden="true"
            className="ml-2 text-sm font-normal text-texto-suave"
          >
            Opcional
          </span>
        </legend>

        <p
          id="contextos-estrategia-ayuda"
          className="mb-2 text-sm text-texto-suave"
        >
          Seleccioná los contextos en los que observaste
          resultados positivos. Podés elegir más de uno.
        </p>

        <div className="flex flex-wrap gap-2">
          {CONTEXTOS_ESTRATEGIA.map(([valor, etiqueta]) => (
            <CasillaOvillo
              key={valor}
              tamano="chico"
              className="min-h-11 rounded-full border border-borde bg-superficie px-3 has-checked:border-primario has-checked:bg-fondo"
              checked={extra.contextos?.includes(valor) ?? false}
              onChange={(evento) =>
                setExtra((actual) => ({
                  ...actual,
                  contextos: evento.target.checked
                    ? [...(actual.contextos ?? []), valor]
                    : (actual.contextos ?? []).filter(
                        (item) => item !== valor,
                      ),
                }))
              }
              disabled={disabled}
            >
              {etiqueta}
            </CasillaOvillo>
          ))}
        </div>

        {extra.contextos?.includes('OTRO') && (
          <CampoDetalleOtro
            id="contexto-otro-estrategia"
            etiqueta="Especificá el contexto"
            placeholder="Ej. Colonia de vacaciones"
            valor={extra.contextoOtro}
            onCambiar={(texto) =>
              cambiarCampo('contextoOtro', texto)
            }
            disabled={disabled}
            error={errores?.contextoOtro}
          />
        )}
      </fieldset>
    </div>
  )
}