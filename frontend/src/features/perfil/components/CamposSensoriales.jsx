import CampoDetalleOtro from './CampoDetalleOtro.jsx'
import CasillaOvillo from '../../../components/ui/CasillaOvillo.jsx'
import SelectorCategoria from '../../../components/ui/SelectorCategoria.jsx'
import {
  CATEGORIAS_SENSORIALES,
  CONTEXTOS_SENSORIALES,
  ICONOS_SENSORIALES,
  TONOS_SENSORIALES,
} from '../camposAporte.js'

export default function CamposSensoriales({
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

  if (parte === 'contexto') {
    return (
      <fieldset aria-describedby="contexto-sensorial-ayuda">
        <legend className="mb-1 font-semibold">
          ¿Dónde ocurrió?
          <span
            aria-hidden="true"
            className="ml-2 text-sm font-normal text-texto-suave"
          >
            Opcional
          </span>
        </legend>

        <p
          id="contexto-sensorial-ayuda"
          className="mb-2 text-sm text-texto-suave"
        >
          Seleccioná el contexto en el que realizaste esta
          observación.
        </p>

        <div className="flex flex-wrap gap-2">
          {CONTEXTOS_SENSORIALES.map(([valor, etiqueta]) => (
            <CasillaOvillo
              key={valor}
              tipo="radio"
              tamano="chico"
              name="contextoSensorial"
              className="min-h-11 rounded-full border border-borde bg-superficie px-4 has-checked:border-primario has-checked:bg-fondo"
              checked={extra.contexto === valor}
              onChange={() =>
                setExtra((actual) => ({
                  ...actual,
                  contexto:
                    actual.contexto === valor ? '' : valor,
                }))
              }
              disabled={disabled}
            >
              {etiqueta}
            </CasillaOvillo>
          ))}
        </div>

        {extra.contexto === 'OTRO' && (
          <CampoDetalleOtro
            id="contexto-otro-sensorial"
            etiqueta="Especificá el lugar"
            placeholder="Ej. Plaza, club o supermercado"
            valor={extra.contextoOtro}
            onCambiar={(texto) =>
              cambiarCampo('contextoOtro', texto)
            }
            disabled={disabled}
            error={errores?.contextoOtro}
          />
        )}
      </fieldset>
    )
  }

  return (
    <div className="space-y-5">
      <SelectorCategoria
        etiqueta="Categoría sensorial"
        ayuda="Seleccioná el aspecto sensorial relacionado con tu observación."
        obligatorio
        opciones={CATEGORIAS_SENSORIALES}
        valor={extra.categoria}
        onCambiar={(valor) =>
          cambiarCampo('categoria', valor)
        }
        iconos={ICONOS_SENSORIALES}
        tonos={TONOS_SENSORIALES}
        disabled={disabled}
        error={errores.categoria}
      />

      <fieldset
        aria-describedby={
          [
            'lista-sensorial-ayuda',
            errores.lista && 'lista-sensorial-error',
          ].filter(Boolean).join(' ')
        }
      >
        <legend className="mb-1 font-semibold">
          ¿Cómo le resulta?
          <span
            aria-hidden="true"
            className="ml-1 text-primario"
          >
            *
          </span>
        </legend>

        <p
          id="lista-sensorial-ayuda"
          className="mb-2 text-sm text-texto-suave"
        >
          Indicá si el estímulo favorece su bienestar o le
          genera incomodidad o dificultad.
        </p>

        <div className="flex flex-wrap gap-2">
          {[
            ['AYUDA', 'Le ayuda'],
            ['CUESTA', 'Le cuesta'],
          ].map(([valor, etiqueta]) => (
            <CasillaOvillo
              key={valor}
              tipo="radio"
              tamano="chico"
              name="listaSensorial"
              className="min-h-11 rounded-full border border-borde bg-superficie px-4 has-checked:border-primario has-checked:bg-fondo"
              checked={extra.lista === valor}
              onChange={() =>
                cambiarCampo('lista', valor)
              }
              disabled={disabled}
            >
              {etiqueta}
            </CasillaOvillo>
          ))}
        </div>

        {errores.lista && (
          <p
            id="lista-sensorial-error"
            role="alert"
            className="mt-1 text-sm text-error"
          >
            {errores.lista}
          </p>
        )}
      </fieldset>
    </div>
  )
}