import Campo from '../../../components/ui/Campo.jsx'
import CampoFormulario from '../../../components/ui/CampoFormulario.jsx'
import CasillaOvillo from '../../../components/ui/CasillaOvillo.jsx'
import SelectorCategoria from '../../../components/ui/SelectorCategoria.jsx'
import {
  CATEGORIAS_COMUNICACION,
  FORMAS_COMUNICACION,
  ICONOS_COMUNICACION,
  TONOS_COMUNICACION,
} from '../camposAporte.js'

const CAMPOS_COMPLEMENTARIOS = [
  {
    nombre: 'comoHablarle',
    etiqueta: '¿Cómo conviene hablarle?',
    ayuda:
      'Describí las maneras de dirigirse a él que favorecen su comprensión y participación.',
    placeholder:
      'Ej. Usar frases cortas, acompañar las consignas con imágenes y darle tiempo para responder.',
  },
  {
    nombre: 'queEvitar',
    etiqueta: '¿Qué evitar?',
    ayuda:
      'Indicá qué formas de comunicación pueden dificultar su comprensión o generarle incomodidad.',
    placeholder:
      'Ej. Dar varias instrucciones al mismo tiempo o insistir para que responda rápidamente.',
  },
]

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
        etiqueta="Categoría"
        ayuda="Seleccioná el aspecto de la comunicación que querés registrar."
        obligatorio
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
    <div className="space-y-5">
      <fieldset
        aria-describedby={
          [
            'formas-comunicacion-ayuda',
            errores.formasComunicacion &&
              'formas-comunicacion-error',
          ].filter(Boolean).join(' ')
        }
      >
        <legend className="mb-1 font-semibold">
          ¿Cómo se comunica?
          <span
            aria-hidden="true"
            className="ml-1 text-primario"
          >
            *
          </span>
        </legend>

        <p
          id="formas-comunicacion-ayuda"
          className="mb-2 text-sm text-texto-suave"
        >
          Seleccioná las formas que utiliza para expresarse.
          Podés elegir más de una.
        </p>

        <div className="flex flex-wrap gap-2">
          {FORMAS_COMUNICACION.map(([valor, etiqueta]) => (
            <CasillaOvillo
              key={valor}
              tamano="chico"
              className="min-h-11 rounded-full border border-borde bg-superficie px-4 has-checked:border-primario has-checked:bg-fondo"
              checked={
                extra.formasComunicacion?.includes(valor) ?? false
              }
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
          <p
            id="formas-comunicacion-error"
            role="alert"
            className="mt-1 text-sm text-error"
          >
            {errores.formasComunicacion}
          </p>
        )}
      </fieldset>

      {extra.formasComunicacion?.includes('OTRA') && (
        <CampoFormulario
          id="otra-forma-comunicacion"
          label="Otra forma de comunicación"
          hint="Especificá qué otra forma utiliza para comunicarse."
          error={errores.otraForma}
          ayudaAntes
          obligatorio
        >
          <Campo
            value={extra.otraForma ?? ''}
            placeholder="Ej. Tablero de comunicación"
            maxLength={150}
            onChange={(event) =>
              cambiarCampo('otraForma', event.target.value)
            }
            disabled={disabled}
            tamanio="base"
            compacto
            required
          />
        </CampoFormulario>
      )}

      {CAMPOS_COMPLEMENTARIOS.map(({
        nombre,
        etiqueta,
        ayuda,
        placeholder,
      }) => (
        <CampoFormulario
          key={nombre}
          id={nombre}
          label={etiqueta}
          hint={ayuda}
          error={errores[nombre]}
          ayudaAntes
          obligatorio
        >
          <textarea
            value={extra[nombre] ?? ''}
            placeholder={placeholder}
            onChange={(event) =>
              cambiarCampo(nombre, event.target.value)
            }
            maxLength={2000}
            rows={3}
            disabled={disabled}
            required
            className={`w-full resize-y rounded-md border bg-superficie px-4 py-3 text-base text-texto placeholder:text-texto-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario ${
              errores[nombre] ? 'border-error' : 'border-borde'
            }`}
          />
        </CampoFormulario>
      ))}
    </div>
  )
}