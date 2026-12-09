import { ArrowsClockwise, CheckCircle, Clock, WarningCircle } from '@phosphor-icons/react'
import { useSearchParams } from 'react-router-dom'
import { Aviso } from '../../components/ui/Aviso.jsx'
import Boton from '../../components/ui/Boton.jsx'
import Cargando from '../../components/ui/Cargando.jsx'
import { Tarjeta } from '../../components/ui/Tarjeta.jsx'
import { obtenerUltimoPago } from '../../api/pagos.js'
import { formatearPesos } from '../plan/planes.js'
import { formatearFechaHora } from '../../utils/fechas.js'
import useEstadoPago from './hooks/useEstadoPago.js'

const ETIQUETAS_ESTADO = {
  APROBADO: 'Aprobado',
  PENDIENTE: 'Pendiente de confirmación',
  RECHAZADO: 'Rechazado',
  CANCELADO: 'Cancelado',
  REEMBOLSADO: 'Reembolsado',
  CONTRACARGO: 'Revertido por contracargo',
}

function describirResultado(pago) {
  if (pago.estado === 'APROBADO' && pago.aplicado) {
    return {
      titulo: '¡Pago aprobado!',
      avisoTipo: 'exito',
      mensaje: 'Confirmamos tu pago en Mercado Pago y tu plan ya está activo.',
      icono: CheckCircle,
      claseIcono: 'text-exito',
      esExito: true,
      esPendiente: false,
    }
  }
  if (pago.estado === 'APROBADO') {
    return {
      titulo: 'Pago aprobado, activando tu plan',
      avisoTipo: 'alerta',
      mensaje:
        'Mercado Pago aprobó tu pago y estamos terminando de activar el plan. Actualizá en unos segundos si todavía no se reflejó.',
      icono: Clock,
      claseIcono: 'text-aviso',
      esExito: false,
      esPendiente: true,
    }
  }
  if (pago.estado === 'PENDIENTE') {
    return {
      titulo: 'Pago pendiente de confirmación',
      avisoTipo: 'alerta',
      mensaje:
        'Todavía estamos esperando la confirmación de Mercado Pago. Apenas se acredite, tu plan se va a activar automáticamente.',
      icono: Clock,
      claseIcono: 'text-aviso',
      esExito: false,
      esPendiente: true,
    }
  }
  if (pago.estado === 'CANCELADO') {
    return {
      titulo: 'Pago cancelado',
      avisoTipo: 'error',
      mensaje: 'La operación fue cancelada antes de completarse. No se aplicó ningún cobro.',
      icono: WarningCircle,
      claseIcono: 'text-error',
      esExito: false,
      esPendiente: false,
    }
  }
  if (pago.estado === 'REEMBOLSADO') {
    return {
      titulo: 'Pago reembolsado',
      avisoTipo: 'error',
      mensaje: 'Este pago fue reembolsado. Si querés activar tu plan, podés iniciar un nuevo pago.',
      icono: WarningCircle,
      claseIcono: 'text-error',
      esExito: false,
      esPendiente: false,
    }
  }
  if (pago.estado === 'CONTRACARGO') {
    return {
      titulo: 'Pago revertido',
      avisoTipo: 'error',
      mensaje: 'Este pago registró un contracargo y no se encuentra activo.',
      icono: WarningCircle,
      claseIcono: 'text-error',
      esExito: false,
      esPendiente: false,
    }
  }
  return {
    titulo: 'Pago rechazado',
    avisoTipo: 'error',
    mensaje:
      'Mercado Pago no pudo procesar este cobro. Podés probar con otro medio de pago o intentar nuevamente.',
    icono: WarningCircle,
    claseIcono: 'text-error',
    esExito: false,
    esPendiente: false,
  }
}

// 11.1: pantalla de retorno desde Mercado Pago (/pagos/aprobado, /pagos/rechazado, /pagos/pendiente).
// Consulta siempre el estado real en GET /api/pagos/{pagoId} sin confiar solo en la redirección.
export default function ResultadoPagoPage({ resultadoRuta = 'aprobado' }) {
  const [params] = useSearchParams()
  const ultimo = obtenerUltimoPago()
  const pagoId =
    params.get('external_reference')?.trim() ||
    params.get('pagoId')?.trim() ||
    ultimo?.pagoId ||
    null

  const esInstitucion = Boolean(ultimo && ultimo.pagoId === pagoId && ultimo.origen === 'institucion')
  const concepto = ultimo && ultimo.pagoId === pagoId ? ultimo.concepto : null
  const rutaOrigen = esInstitucion ? '/institucion' : '/cuenta/plan'
  const textoIrAlPlan = esInstitucion ? 'Ir a mi institución' : 'Ir a Mi plan'

  const { pago, error, cargando, verificando, reintentar } = useEstadoPago(pagoId)

  const fechaMostrar = pago ? formatearFechaHora(pago.aprobadoEn || pago.creadoEn) : null
  const detalle = pago ? describirResultado(pago) : null
  const Icono = detalle?.icono ?? WarningCircle

  return (
    <div className="min-h-svh bg-fondo text-texto">
      <a href="#contenido-pago" className="skip-link">
        Saltar al contenido
      </a>
      <main
        id="contenido-pago"
        tabIndex={-1}
        className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:px-10 lg:py-10"
      >
        <div className="mx-auto max-w-2xl space-y-6">
          {cargando ? (
            <Cargando mensaje="Verificando el estado de tu pago…" />
          ) : error ? (
            <Tarjeta>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <WarningCircle size={32} aria-hidden="true" className="shrink-0 text-error" />
                  <h1 className="font-display text-h1 text-secundario">
                    No pudimos verificar tu pago
                  </h1>
                </div>
                <Aviso tipo="error">{error}</Aviso>
                <div className="flex flex-wrap gap-3">
                  <Boton onClick={reintentar}>Reintentar</Boton>
                  <Boton variant="secondary" to={rutaOrigen}>
                    {textoIrAlPlan}
                  </Boton>
                </div>
              </div>
            </Tarjeta>
          ) : !pago ? (
            <Tarjeta>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <WarningCircle
                    size={32}
                    aria-hidden="true"
                    className={resultadoRuta === 'rechazado' ? 'shrink-0 text-error' : 'shrink-0 text-aviso'}
                  />
                  <h1 className="font-display text-h1 text-secundario">
                    {resultadoRuta === 'rechazado'
                      ? 'Pago rechazado'
                      : 'No pudimos identificar el pago'}
                  </h1>
                </div>
                <Aviso tipo={resultadoRuta === 'rechazado' ? 'error' : 'alerta'}>
                  {resultadoRuta === 'rechazado'
                    ? 'El pago fue rechazado o cancelado en Mercado Pago. No se aplicó ningún cargo.'
                    : 'Necesitamos verificar el estado en tu cuenta para confirmar la suscripción. Revisá el estado actual en Mi plan.'}
                </Aviso>
                <div className="flex flex-wrap gap-3">
                  <Boton to={rutaOrigen}>
                    {resultadoRuta === 'rechazado' ? 'Intentar nuevamente' : textoIrAlPlan}
                  </Boton>
                  <Boton variant="secondary" to="/acompanamientos">
                    Ir a acompañamientos
                  </Boton>
                </div>
              </div>
            </Tarjeta>
          ) : (
            <Tarjeta>
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <Icono size={32} aria-hidden="true" className={`shrink-0 ${detalle.claseIcono}`} />
                  <h1 className="font-display text-h1 text-secundario">{detalle.titulo}</h1>
                </div>

                <Aviso tipo={detalle.avisoTipo}>{detalle.mensaje}</Aviso>

                <dl className="space-y-3 rounded-lg border border-borde bg-fondo/40 p-4">
                  {concepto && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-texto-suave">Concepto</dt>
                      <dd className="text-right font-semibold">{concepto}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <dt className="text-texto-suave">Estado</dt>
                    <dd className="text-right font-semibold">
                      {ETIQUETAS_ESTADO[pago.estado] ?? pago.estado}
                    </dd>
                  </div>
                  {pago.importe !== null &&
                    pago.importe !== undefined &&
                    Number.isFinite(Number(pago.importe)) && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-texto-suave">Importe</dt>
                        <dd className="text-right font-semibold">
                          {formatearPesos(Number(pago.importe))}
                        </dd>
                      </div>
                    )}
                  {fechaMostrar && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-texto-suave">Fecha</dt>
                      <dd className="text-right">{fechaMostrar}</dd>
                    </div>
                  )}
                </dl>

                {verificando && (
                  <p role="status" className="text-sm text-texto-suave">
                    Actualizando estado automáticamente…
                  </p>
                )}

                <div className="flex flex-wrap gap-3">
                  {detalle.esPendiente ? (
                    <>
                      <Boton onClick={reintentar}>
                        <ArrowsClockwise size={20} aria-hidden="true" />
                        Actualizar estado
                      </Boton>
                      <Boton variant="secondary" to={rutaOrigen}>
                        {textoIrAlPlan}
                      </Boton>
                    </>
                  ) : detalle.esExito ? (
                    <>
                      <Boton to={rutaOrigen}>{textoIrAlPlan}</Boton>
                      <Boton variant="secondary" to="/acompanamientos">
                        Ir a acompañamientos
                      </Boton>
                    </>
                  ) : (
                    <>
                      <Boton to={rutaOrigen}>Intentar nuevamente</Boton>
                      <Boton variant="secondary" to="/acompanamientos">
                        Volver a acompañamientos
                      </Boton>
                    </>
                  )}
                </div>
              </div>
            </Tarjeta>
          )}
        </div>
      </main>
    </div>
  )
}
