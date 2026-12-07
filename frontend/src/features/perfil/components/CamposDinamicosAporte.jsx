import Campo from '../../../components/ui/Campo.jsx'
import CampoFecha from '../../../components/ui/CampoFecha.jsx'
import CampoDetalleOtro from './CampoDetalleOtro.jsx'
import { DETALLES_OTRO, eligioOtro } from '../camposAporte.js'
import { hoyIso } from '../../../utils/fechas.js'
import SelectorCategoria from '../../../components/ui/SelectorCategoria.jsx'
import CasillaOvillo from '../../../components/ui/CasillaOvillo.jsx'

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
      {campos.map(({ nombre, etiqueta, opciones, tipo, maximo, control, placeholder, tituloMobile, etiquetaCerrar, iconos, tonos,}) => (
        <div key={nombre}>
            {control === 'selector' ? (
                <SelectorCategoria
                etiqueta={etiqueta}
                opciones={opciones}
                valor={extra[nombre]}
                iconos={iconos}
                tonos={tonos}
                onCambiar={(valor) => cambiarCampo(nombre, valor)}
                placeholder={placeholder}
                tituloMobile={tituloMobile}
                etiquetaCerrar={etiquetaCerrar}
                disabled={disabled}
                error={errores[nombre]}
                />
            ) : control === 'radio' ? (
                <fieldset>
                <legend className="mb-2 font-semibold">
                    {etiqueta}
                </legend>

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
                    <p role="alert" className="mt-1 text-sm text-error">
                    {errores[nombre]}
                    </p>
                )}
                </fieldset>
            ) : (
                <>
                <label
                    htmlFor={`${nombre}-aporte-${tipoAporte}`}
                    className="mb-2 block font-semibold"
                >
                    {etiqueta}
                </label>

                {tipo === 'texto' ? (
                    <Campo
                    id={`${nombre}-aporte-${tipoAporte}`}
                    name={nombre}
                    value={extra[nombre] ?? ''}
                    maxLength={maximo}
                    onChange={(event) =>
                        cambiarCampo(nombre, event.target.value)
                    }
                    disabled={disabled}
                    />
                ) : tipo === 'fecha' ? (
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