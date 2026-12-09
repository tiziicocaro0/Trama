import cliente from './cliente.js'

// 11.1: integración con Mercado Pago Checkout Pro.
// Los importes se calculan en el backend y nunca viajan datos de tarjeta por TRAMA.
export const ESTADOS_PAGO = [
  'PENDIENTE',
  'APROBADO',
  'RECHAZADO',
  'CANCELADO',
  'REEMBOLSADO',
  'CONTRACARGO',
]

const MENSAJES = {
  DESTINO_PAGO_INVALIDO: 'Seleccioná un plan o paquete válido para continuar.',
  PAQUETE_NO_ENCONTRADO: 'No encontramos ese paquete. Recargá la página.',
  PAQUETE_INSTITUCIONAL_INVALIDO: 'Los datos no coinciden con tu institución.',
  PLAN_NO_PERMITIDO: 'Este plan es solo para profesionales.',
  MERCADO_PAGO_NO_CONFIGURADO: 'El servicio de pagos no está disponible en este momento.',
  ERROR_MERCADO_PAGO: 'No pudimos conectarnos con Mercado Pago. Intentá nuevamente en unos minutos.',
  PREFERENCIA_INVALIDA: 'No pudimos iniciar el pago con Mercado Pago. Intentá nuevamente.',
  PAGO_NO_ENCONTRADO: 'No encontramos ese pago en tu cuenta.',
}

const CLAVE_ULTIMO_PAGO = 'trama.pago.ultimo'

function verificarConexion() {
  if (!cliente.defaults.baseURL) {
    throw new Error('Falta configurar la conexión con TRAMA.')
  }
}

function traducir(error, porDefecto) {
  const codigo = error.response?.data?.codigo
  if (codigo && MENSAJES[codigo]) {
    return new Error(MENSAJES[codigo], { cause: error })
  }
  return new Error(porDefecto, { cause: error })
}

function esUrlHttpValida(valor) {
  return typeof valor === 'string' && /^https?:\/\//i.test(valor.trim())
}

// En entorno de prueba se prioriza sandboxInitPoint; en producción, initPoint.
export function obtenerUrlCheckout(preferencia, modo = import.meta.env.VITE_MP_MODO) {
  const candidatas =
    modo === 'prod'
      ? [preferencia?.initPoint, preferencia?.sandboxInitPoint]
      : [preferencia?.sandboxInitPoint, preferencia?.initPoint]
  const valida = candidatas.find(esUrlHttpValida)
  return valida ? valida.trim() : null
}

function validarPreferencia(data) {
  if (typeof data?.pagoId !== 'string' || !data.pagoId.trim() || !obtenerUrlCheckout(data)) {
    throw new Error('No pudimos iniciar el pago con Mercado Pago. Intentá nuevamente.')
  }
  return data
}

function validarEstado(data) {
  if (
    typeof data?.pagoId !== 'string' ||
    !ESTADOS_PAGO.includes(data?.estado) ||
    typeof data?.aplicado !== 'boolean'
  ) {
    throw new Error('No pudimos verificar el estado del pago.')
  }
  return data
}

export async function crearPreferenciaSuscripcion(periodo) {
  verificarConexion()
  try {
    const { data } = await cliente.post('/pagos/preferencia', { periodo })
    return validarPreferencia(data)
  } catch (error) {
    if (error instanceof Error && !error.response && !error.isAxiosError) throw error
    throw traducir(error, 'No pudimos iniciar el pago. Intentá de nuevo.')
  }
}

export async function crearPreferenciaInstitucion({ paqueteId, nombreInstitucion }) {
  verificarConexion()
  try {
    const { data } = await cliente.post('/pagos/preferencia', {
      paqueteId,
      nombreInstitucion: nombreInstitucion.trim(),
    })
    return validarPreferencia(data)
  } catch (error) {
    if (error instanceof Error && !error.response && !error.isAxiosError) throw error
    throw traducir(error, 'No pudimos iniciar el pago del paquete. Intentá de nuevo.')
  }
}

export async function obtenerEstadoPago(pagoId, signal) {
  verificarConexion()
  try {
    const { data } = await cliente.get(`/pagos/${encodeURIComponent(pagoId)}`, { signal })
    return validarEstado(data)
  } catch (error) {
    if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') throw error
    if (error instanceof Error && !error.response && !error.isAxiosError) throw error
    throw traducir(error, 'No pudimos consultar el estado de tu pago. Intentá nuevamente.')
  }
}

export function guardarUltimoPago({ pagoId, origen, concepto }) {
  try {
    window.sessionStorage.setItem(
      CLAVE_ULTIMO_PAGO,
      JSON.stringify({ pagoId, origen, concepto }),
    )
  } catch {
    // Si el navegador restringe sessionStorage, el pagoId igualmente vuelve en external_reference.
  }
}

export function obtenerUltimoPago() {
  try {
    const crudo = window.sessionStorage.getItem(CLAVE_ULTIMO_PAGO)
    if (!crudo) return null
    const dato = JSON.parse(crudo)
    return typeof dato?.pagoId === 'string' && dato.pagoId.trim() ? dato : null
  } catch {
    return null
  }
}

export function limpiarUltimoPago() {
  try {
    window.sessionStorage.removeItem(CLAVE_ULTIMO_PAGO)
  } catch {
    // Sin efecto si sessionStorage no está disponible.
  }
}
