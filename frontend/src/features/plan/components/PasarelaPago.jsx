import { useState } from 'react'
import { CreditCard, Lock } from '@phosphor-icons/react'
import { Aviso } from '../../../components/ui/Aviso.jsx'
import Boton from '../../../components/ui/Boton.jsx'
import { Modal } from '../../../components/ui/Modal.jsx'
import { guardarUltimoPago, obtenerUrlCheckout } from '../../../api/pagos.js'
import { navegarACheckout } from '../../pagos/navegarCheckout.js'
import { formatearPesos } from '../planes.js'

// 11.1: confirmación previa al checkout de Mercado Pago (Checkout Pro).
// Crea la preferencia en el backend y redirige al entorno de pago; TRAMA no guarda tarjetas.
export default function PasarelaPago({
  abierto,
  concepto,
  monto,
  origen = 'plan',
  onCrearPreferencia,
  onCerrar,
}) {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  async function iniciarPago() {
    setEnviando(true)
    setError('')
    try {
      const preferencia = await onCrearPreferencia()
      const url = obtenerUrlCheckout(preferencia)
      if (!url) {
        throw new Error('No pudimos abrir la pasarela de Mercado Pago. Intentá nuevamente.')
      }
      guardarUltimoPago({ pagoId: preferencia.pagoId, origen, concepto })
      navegarACheckout(url)
    } catch (problema) {
      setError(problema.message || 'No pudimos iniciar el pago. Intentá nuevamente.')
      setEnviando(false)
    }
  }

  return (
    <Modal abierto={abierto} titulo="Pagar con Mercado Pago" onCerrar={onCerrar}>
      <div className="space-y-5">
        <Aviso tipo="info">
          Te vamos a llevar a Mercado Pago para completar el pago de forma segura.
          Tu plan se activa automáticamente apenas se confirme el cobro y TRAMA nunca
          guarda datos de tu tarjeta.
        </Aviso>
        <dl className="space-y-3 rounded-lg border border-borde bg-superficie p-4">
          <div className="flex justify-between gap-4">
            <dt className="text-texto-suave">Concepto</dt>
            <dd className="text-right font-semibold">{concepto}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-texto-suave">Total</dt>
            <dd className="text-right font-semibold">{formatearPesos(monto)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-texto-suave">Medio de pago</dt>
            <dd className="inline-flex items-center justify-end gap-1.5 text-right">
              <Lock size={16} aria-hidden="true" className="text-agua" />
              Mercado Pago (Checkout Pro)
            </dd>
          </div>
        </dl>
        {error && (
          <p role="alert" className="text-error">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Boton onClick={iniciarPago} disabled={enviando}>
            <CreditCard size={20} aria-hidden="true" />
            {enviando ? 'Redirigiendo a Mercado Pago…' : 'Pagar con Mercado Pago'}
          </Boton>
          <Boton variant="secondary" onClick={onCerrar} disabled={enviando}>
            Volver
          </Boton>
        </div>
      </div>
    </Modal>
  )
}
