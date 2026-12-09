import cliente from './cliente.js'

// 9.1 y 11.1: plan del usuario logueado. Los pagos se inician en api/pagos.js con Mercado Pago.
const PLANES = ['GRATUITO', 'MENSUAL', 'SEMESTRAL', 'INSTITUCIONAL']

function verificarConexion() {
  if (!cliente.defaults.baseURL)
    throw new Error('Falta configurar la conexión con TRAMA.')
}

function validarPlan(data) {
  if (
    typeof data?.esProfesional !== 'boolean' ||
    !PLANES.includes(data.plan) ||
    !Array.isArray(data.planes)
  ) {
    throw new Error('No pudimos verificar tu plan.')
  }
  return data
}

export async function obtenerMiPlan(signal) {
  verificarConexion()
  const { data } = await cliente.get('/suscripcion', { signal })
  return validarPlan(data)
}

export async function cancelarSuscripcion() {
  verificarConexion()
  try {
    const { data } = await cliente.delete('/suscripcion')
    return validarPlan(data)
  } catch (error) {
    throw new Error('No pudimos cancelar la suscripción. Intentá de nuevo.', {
      cause: error,
    })
  }
}
