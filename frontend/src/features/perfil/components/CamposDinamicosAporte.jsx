import Campo from '../../../components/ui/Campo.jsx'
import CampoFecha from '../../../components/ui/CampoFecha.jsx'
import CampoDetalleOtro from './CampoDetalleOtro.jsx'
import { DETALLES_OTRO, eligioOtro } from '../camposAporte.js'
import { hoyIso } from '../../../utils/fechas.js'
import SelectorCategoria from '../../../components/ui/SelectorCategoria.jsx'
import CasillaOvillo from '../../../components/ui/CasillaOvillo.jsx'
import CampoFormulario from '../../../components/ui/CampoFormulario.jsx'

export default function CamposDinamicosAporte({
  campos,
  tipoAporte,
  extra,
  setExtra,
  errores,
  disabled,
}) {
  const reglaOtro = DETALLES_OTRO[tipoAporte]

  function cambiarCampo(nombre, valor) {
    setExtra((actual) => ({
      ...actual,
      [nombre]: valor,
    }))
  }

  return (
    <>
      {campos.map(({
        nombre,
        etiqueta,
        opciones,
        tipo,
        maximo,
        control,
        placeholder,
        tituloMobile,
        etiquetaCerrar,
        iconos,
        tonos,
        ayuda,
        obligatorio,
        multilinea,
      }) => (
        <div key={nombre}>
          {control === 'selector' ? (
            <SelectorCategoria
              etiqueta={etiqueta}
              opciones={opciones}
              valor={extra[nombre]}
              iconos={iconos}
              tonos={tonos}
              ayuda={ayuda}
              obligatorio={obligatorio}
              onCambiar={(valor) => cambiarCampo(nombre, valor)}
              placeholder={placeholder}
              tituloMobile={tituloMobile}
              etiquetaCerrar={etiquetaCerrar}
              disabled={disabled}
              error={errores[nombre]}
            />
          ) : control === 'radio' ? (
            <fieldset
              aria-describedby={
                [
                  ayuda && `${nombre}-aporte-${tipoAporte}-ayuda`,
                  errores[nombre] && `${nombre}-aporte-${tipoAporte}-error`,
                ].filter(Boolean).join(' ') || undefined
              }
            >
              <legend className={`font-semibold ${ayuda ? 'mb-1' : 'mb-2'}`}>
                {etiqueta}

                {obligatorio === true && (
                  <span
                    aria-hidden="true"
                    className="ml-1 text-primario"
                  >
                    *
                  </span>
                )}
              </legend>

              {ayuda && (
                <p
                  id={`${nombre}-aporte-${tipoAporte}-ayuda`}
                  className="mb-2 text-sm text-texto-suave"
                >
                  {ayuda}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                {opciones.map(([valor, texto]) => (
                  <CasillaOvillo
                    key={valor}
                    tipo="radio"
                    tamano="chico"
                    name={`${nombre}-aporte-${tipoAporte}`}
                    className="min-h-11 rounded-full border border-borde bg-superficie px-4 has-checked:border-primario has-checked:bg-fondo"
                    checked={extra[nombre] === valor}
                    onChange={() => cambiarCampo(nombre, valor)}
                    disabled={disabled}
                  >
                    {texto}
                  </CasillaOvillo>
                ))}
              </div>

              {errores[nombre] && (
                <p
                  id={`${nombre}-aporte-${tipoAporte}-error`}
                  role="alert"
                  className="mt-1 text-sm text-error"
                >
                  {errores[nombre]}
                </p>
              )}
            </fieldset>
          ) : tipo === 'texto' ? (
            <CampoFormulario
              id={`${nombre}-aporte-${tipoAporte}`}
              label={etiqueta}
              hint={ayuda}
              ayudaAntes
              obligatorio={obligatorio}
              error={errores[nombre]}
            >
              {multilinea ? (
                <textarea
                  name={nombre}
                  value={extra[nombre] ?? ''}
                  placeholder={placeholder}
                  maxLength={maximo}
                  rows={2}
                  onChange={(event) =>
                    cambiarCampo(nombre, event.target.value)
                  }
                  disabled={disabled}
                  required={obligatorio === true}
                  className={`w-full resize-y rounded-md border bg-superficie px-4 py-3 text-base text-texto placeholder:text-texto-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario ${
                    errores[nombre] ? 'border-error' : 'border-borde'
                  }`}
                />
              ) : (
                <Campo
                  name={nombre}
                  value={extra[nombre] ?? ''}
                  placeholder={placeholder}
                  maxLength={maximo}
                  onChange={(event) =>
                    cambiarCampo(nombre, event.target.value)
                  }
                  disabled={disabled}
                  required={obligatorio === true}
                  tamanio="base"
                  compacto
                />
              )}
            </CampoFormulario>
          ) : (
            <>
              <label
                htmlFor={`${nombre}-aporte-${tipoAporte}`}
                className="mb-2 block font-semibold"
              >
                {etiqueta}
              </label>

              {tipo === 'fecha' ? (
                <CampoFecha
                  id={`${nombre}-aporte-${tipoAporte}`}
                  name={nombre}
                  value={extra[nombre]}
                  max={hoyIso()}
                  aria-invalid={Boolean(errores[nombre])}
                  aria-describedby={
                    errores[nombre]
                      ? `${nombre}-aporte-${tipoAporte}-error`
                      : undefined
                  }
                  onChange={(event) =>
                    cambiarCampo(nombre, event.target.value)
                  }
                  disabled={disabled}
                  required
                />
              ) : (
                <select
                  id={`${nombre}-aporte-${tipoAporte}`}
                  name={nombre}
                  value={extra[nombre]}
                  onChange={(event) =>
                    cambiarCampo(nombre, event.target.value)
                  }
                  disabled={disabled}
                  className="min-h-14 w-full rounded-md border border-borde bg-superficie px-4 py-3 text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario"
                >
                  {opciones.map(([valor, texto]) => (
                    <option key={valor} value={valor}>
                      {texto}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}

          {tipo === 'fecha' && errores[nombre] && (
            <p
              id={`${nombre}-aporte-${tipoAporte}-error`}
              role="alert"
              className="mt-1 text-sm text-error"
            >
              {errores[nombre]}
            </p>
          )}

          {reglaOtro?.campo === nombre &&
            eligioOtro(extra[nombre]) && (
              <CampoDetalleOtro
                id={`${nombre}-otro-${tipoAporte}`}
                valor={extra[reglaOtro.detalle]}
                onCambiar={(texto) =>
                  cambiarCampo(reglaOtro.detalle, texto)
                }
                disabled={disabled}
                error={errores[reglaOtro.detalle]}
              />
            )}
        </div>
      ))}
    </>
  )
}