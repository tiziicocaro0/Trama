import {
  CATEGORIAS_RUTINA,
  CONTEXTOS_RUTINA,
  ICONOS_RUTINA,
  TONOS_RUTINA,
} from '../camposAporte.js'
import CasillaOvillo from '../../../components/ui/CasillaOvillo.jsx'
import CampoDetalleOtro from './CampoDetalleOtro.jsx'
import SelectorCategoria from '../../../components/ui/SelectorCategoria.jsx'

export default function CamposRutina({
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
        ayuda="Seleccioná la categoría que mejor representa esta actividad cotidiana."
        obligatorio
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

  return (
    <fieldset aria-describedby="contextos-rutina-ayuda">
      <legend className="mb-1 font-semibold">
        ¿Dónde suele ocurrir?
        <span
          aria-hidden="true"
          className="ml-2 text-sm font-normal text-texto-suave"
        >
          Opcional
        </span>
      </legend>

      <p
        id="contextos-rutina-ayuda"
        className="mb-2 text-sm text-texto-suave"
      >
        Seleccioná los lugares donde observaste esta rutina.
        Podés elegir más de uno.
      </p>

      <div className="flex flex-wrap gap-2">
        {CONTEXTOS_RUTINA.map(([valor, etiqueta]) => (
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
          id="contexto-otro-rutina"
          etiqueta="Especificá el lugar"
          placeholder="Ej. Club o casa de los abuelos"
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