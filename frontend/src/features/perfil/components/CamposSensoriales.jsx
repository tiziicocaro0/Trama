import CampoDetalleOtro from './CampoDetalleOtro.jsx'
import CasillaOvillo from '../../../components/ui/CasillaOvillo.jsx'
import { CATEGORIAS_SENSORIALES, CONTEXTOS_SENSORIALES, ICONOS_SENSORIALES, TONOS_SENSORIALES } from '../camposAporte.js'
import SelectorCategoria from '../../../components/ui/SelectorCategoria.jsx'

export default function CamposSensoriales({ parte, extra, setExtra, errores, disabled }) {
  if (parte === 'contexto') return (
    <fieldset>
      <legend className="mb-2 font-semibold">¿Dónde ocurrió? <span className="font-normal text-texto-suave">Opcional</span></legend>
      <div className="flex flex-wrap gap-2">
        {CONTEXTOS_SENSORIALES.map(([valor, etiqueta]) => <CasillaOvillo key={valor} tipo="radio" tamano="chico" name="contextoSensorial" className="min-h-11 rounded-full border border-borde bg-superficie px-3 has-checked:border-primario has-checked:bg-fondo" checked={extra.contexto === valor} onChange={() => setExtra((actual) => ({ ...actual, contexto: actual.contexto === valor ? '' : valor }))} disabled={disabled}>{etiqueta}</CasillaOvillo>)}
      </div>
      {extra.contexto === 'OTRO' && <CampoDetalleOtro id="contexto-otro-sensorial" valor={extra.contextoOtro} onCambiar={(texto) => setExtra((actual) => ({ ...actual, contextoOtro: texto }))} disabled={disabled} error={errores?.contextoOtro} />}
    </fieldset>
  )

  return (
    <div className="space-y-4">
      <SelectorCategoria
        etiqueta="¿Sobre qué aspecto querés aportar?"
        opciones={CATEGORIAS_SENSORIALES}
        valor={extra.categoria}
        onCambiar={(valor) =>
          setExtra((actual) => ({
            ...actual,
            categoria: valor,
          }))
        }
        iconos={ICONOS_SENSORIALES}
        tonos={TONOS_SENSORIALES}
        disabled={disabled}
        error={errores.categoria}
      />

      <fieldset>
        <legend className="mb-2 font-semibold">
          ¿Cómo le resulta?
        </legend>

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
                setExtra((actual) => ({
                  ...actual,
                  lista: valor,
                }))
              }
              disabled={disabled}
            >
              {etiqueta}
            </CasillaOvillo>
          ))}
        </div>

        {errores.lista && (
          <p role="alert" className="text-sm text-error">
            {errores.lista}
          </p>
        )}
      </fieldset>
    </div>
  )
}
