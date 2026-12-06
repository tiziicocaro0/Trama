
import { CATEGORIAS_RUTINA, CONTEXTOS_RUTINA, ICONOS_RUTINA, TONOS_RUTINA } from '../camposAporte.js'
import CasillaOvillo from '../../../components/ui/CasillaOvillo.jsx'
import CampoDetalleOtro from './CampoDetalleOtro.jsx'
import SelectorCategoria from '../../../components/ui/SelectorCategoria'

export default function CamposRutina({ parte, extra, setExtra, errores, disabled }) {
  if (parte === 'categoria') {
  return (
    <SelectorCategoria
      etiqueta="¿A qué categoría pertenece esta rutina?"
      opciones={CATEGORIAS_RUTINA}
      valor={extra.categoria}
      onCambiar={(valor) =>
        setExtra((actual) => ({
          ...actual,
          categoria: valor,
          categoriaNombre: '',
        }))
      }
      iconos={ICONOS_RUTINA}
      tonos={TONOS_RUTINA}
      disabled={disabled}
      error={errores.categoria}
    />
  )
}

  return <fieldset>
    <legend className="mb-2 font-semibold">¿Dónde suele ocurrir? <span className="font-normal text-texto-suave">Opcional</span></legend>
    <div className="flex flex-wrap gap-2">
      {CONTEXTOS_RUTINA.map(([valor, etiqueta]) => {
        const seleccionada = extra.contextos?.includes(valor) ?? false
        return <CasillaOvillo key={valor} tamano="chico" className="min-h-11 rounded-full border border-borde bg-superficie px-3 has-checked:border-secundario has-checked:bg-secundario/10" checked={seleccionada} onChange={(event) => setExtra((actual) => ({ ...actual, contextos: event.target.checked ? [...(actual.contextos ?? []), valor] : (actual.contextos ?? []).filter((item) => item !== valor) }))} disabled={disabled}>{etiqueta}</CasillaOvillo>
      })}
    </div>
    {extra.contextos?.includes('OTRO') && <CampoDetalleOtro id="contexto-otro-rutina" valor={extra.contextoOtro} onCambiar={(texto) => setExtra((actual) => ({ ...actual, contextoOtro: texto }))} disabled={disabled} error={errores?.contextoOtro} />}
    <p className="mt-1 text-sm text-texto-suave">Sirve para entender dónde se observa esta rutina. No es una categoría.</p>
  </fieldset>
}
