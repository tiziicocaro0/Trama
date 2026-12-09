import { useEffect, useState } from 'react'
import { obtenerEstadoPago } from '../../../api/pagos.js'

const INTERVALO_REINTENTO_MS = 3000
const MAX_REINTENTOS_AUTO = 5

function estaEnProceso(pago) {
  return pago && (pago.estado === 'PENDIENTE' || (pago.estado === 'APROBADO' && !pago.aplicado))
}

// 11.1: consulta GET /api/pagos/{pagoId} y reintenta automáticamente unas veces si
// el webhook de Mercado Pago todavía está en curso.
export default function useEstadoPago(
  pagoId,
  { intervaloMs = INTERVALO_REINTENTO_MS, maxReintentos = MAX_REINTENTOS_AUTO } = {},
) {
  const [intentoManual, setIntentoManual] = useState(0)
  const [resultado, setResultado] = useState(null)

  useEffect(() => {
    if (!pagoId) return undefined

    let cancelado = false
    let temporizador = null
    let controlador = null
    let reintentos = 0

    async function consultar() {
      controlador = new AbortController()
      try {
        const pago = await obtenerEstadoPago(pagoId, controlador.signal)
        if (cancelado) return
        const sigueConsultando = estaEnProceso(pago) && reintentos < maxReintentos
        setResultado({
          clave: `${pagoId}:${intentoManual}`,
          pago,
          error: null,
          verificando: sigueConsultando,
        })
        if (sigueConsultando) {
          reintentos += 1
          temporizador = window.setTimeout(consultar, intervaloMs)
        }
      } catch (error) {
        if (cancelado || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return
        }
        setResultado({
          clave: `${pagoId}:${intentoManual}`,
          pago: null,
          error: error.message || 'No pudimos consultar el estado de tu pago.',
          verificando: false,
        })
      }
    }

    void consultar()

    return () => {
      cancelado = true
      if (temporizador !== null) window.clearTimeout(temporizador)
      controlador?.abort()
    }
  }, [pagoId, intentoManual, intervaloMs, maxReintentos])

  const claveActual = `${pagoId}:${intentoManual}`
  const vigente = Boolean(pagoId) && resultado?.clave === claveActual

  return {
    pago: vigente ? resultado.pago : null,
    error: vigente ? resultado.error : null,
    cargando: Boolean(pagoId) && !vigente,
    verificando: vigente ? resultado.verificando : false,
    reintentar: () => setIntentoManual((anterior) => anterior + 1),
  }
}
