import {
  CATEGORIAS_DESREGULACION,
  ICONOS_DESREGULACION,
  TONOS_DESREGULACION,
} from '../camposAporte.js'
import SelectorCategoria from '../../../components/ui/SelectorCategoria.jsx'

const DESCRIPCIONES = {
  SENALES:
    'Algo que suele indicar que está empezando a desregularse.',
  AYUDA:
    'Algo que suele ayudarlo a sentirse más cómodo o regularse.',
  EVITAR:
    'Algo que puede aumentar su malestar o no suele ayudar.',
}

export default function CamposDesregulacion({
  extra,
  setExtra,
  errores,
  disabled,
}) {
  return (
    <SelectorCategoria
      etiqueta="¿Qué querés compartir?"
      ayuda="Seleccioná el tipo de aporte según lo que observaste."
      obligatorio
      opciones={CATEGORIAS_DESREGULACION}
      valor={extra.lista}
      onCambiar={(valor) =>
        setExtra((actual) => ({
          ...actual,
          lista: valor,
        }))
      }
      iconos={ICONOS_DESREGULACION}
      tonos={TONOS_DESREGULACION}
      descripciones={DESCRIPCIONES}
      disabled={disabled}
      error={errores.lista}
    />
  )
}