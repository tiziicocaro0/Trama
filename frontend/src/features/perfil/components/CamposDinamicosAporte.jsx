import Campo from '../../../components/ui/Campo.jsx'
import CampoFecha from '../../../components/ui/CampoFecha.jsx'
import CampoDetalleOtro from './CampoDetalleOtro.jsx'
import { DETALLES_OTRO, eligioOtro } from '../camposAporte.js'
import { hoyIso } from '../../../utils/fechas.js'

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
      {campos.map(({ nombre, etiqueta, opciones, tipo, maximo }) => (
        <div key={nombre}>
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