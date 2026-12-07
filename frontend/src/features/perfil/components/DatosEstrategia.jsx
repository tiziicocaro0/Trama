import {
  CheckCircle,
  CircleHalf,
  XCircle,
  Clock,
  MapPin,
} from '@phosphor-icons/react'

import {
  CATEGORIAS_ESTRATEGIA,
  CONTEXTOS_ESTRATEGIA,
  ICONOS_ESTRATEGIA,
  RESULTADOS_ESTRATEGIA,
  TONOS_ESTRATEGIA,
  etiquetaOpcion,
} from '../camposAporte.js'

import EtiquetaCategoria from '../../../components/ui/EtiquetaCategoria.jsx'
import DatoComplementario from '../../../components/ui/DatoComplementario.jsx'

const ESTILOS_RESULTADO = {
  FUNCIONO: {
    Icono: CheckCircle,
    tono: 'positivo',
  },
  FUNCIONO_EN_PARTE: {
    Icono: CircleHalf,
    tono: 'parcial',
  },
  NO_FUNCIONO: {
    Icono: XCircle,
    tono: 'negativo',
  },
}

export default function DatosEstrategia({ datos, parte }) {
  if (parte === 'categoria') {
    const categoria = CATEGORIAS_ESTRATEGIA.find(
      ([valor]) => valor === datos.categoria
    )?.[1]

    const Icono = ICONOS_ESTRATEGIA[datos.categoria]

    return categoria && (
      <div className="mb-2">
        <EtiquetaCategoria
          etiqueta={categoria}
          Icono={Icono}
          tono={TONOS_ESTRATEGIA[datos.categoria]}
        />
      </div>
    )
  }

  const resultado = RESULTADOS_ESTRATEGIA.find(
    ([valor]) => valor === datos.resultado
  )?.[1]

  const estiloResultado = ESTILOS_RESULTADO[datos.resultado]

  const contextos = Array.isArray(datos.contextos)
    ? datos.contextos
        .map((valor) =>
          etiquetaOpcion(
            CONTEXTOS_ESTRATEGIA,
            valor,
            datos.contextoOtro
          )
        )
        .filter(Boolean)
    : []

  if (!datos.situacion && !resultado && !contextos.length) {
    return null
  }

  return (
    <div className="space-y-3">
      <DatoComplementario
        Icono={Clock}
        etiqueta="En qué situación"
        valor={datos.situacion}
      />

      <DatoComplementario
        Icono={estiloResultado?.Icono}
        etiqueta="Resultado"
        valor={resultado}
        tono={estiloResultado?.tono}
      />

      <DatoComplementario
        Icono={MapPin}
        etiqueta="Dónde suele funcionar"
        valor={contextos.join(', ')}
      />
    </div>
  )
}