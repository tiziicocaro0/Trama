import { useContext, useState } from 'react'
import { CheckCircle, HandsClapping } from '@phosphor-icons/react'
import AuthContext from '../../auth/AuthContext.js'
import { confirmarAporte, quitarConfirmacion } from '../../../api/aportes.js'

// 3.3: confirmar un aporte de otra persona. En estrategias dice "A mí también me funcionó";
// en el resto, "Yo también lo observé". El aporte original no cambia: solo suma quién lo confirmó.
export default function ConfirmacionAporte({ aporte }) {
  // Sin sesión (por ejemplo, la tarjeta suelta en un test) no se ofrece confirmar.
  const usuario = useContext(AuthContext)?.usuario ?? null
  const [estado, setEstado] = useState(() => ({
    yoConfirme: Boolean(aporte.yoConfirme),
    confirmadoPor: Array.isArray(aporte.confirmadoPor) ? aporte.confirmadoPor : [],
  }))
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const esPropio = Boolean(usuario?.id) && aporte.autorId === usuario.id
  const puedeConfirmar =
    Boolean(usuario?.id) && !esPropio && !aporte.archivado && Boolean(aporte.proyectoId)
  const texto =
    aporte.tipo === 'ESTRATEGIA' ? 'A mí también me funcionó' : 'Yo también lo observé'
  const nombreUsuario = [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ')
  const cantidad = estado.confirmadoPor.length

  async function alternar() {
    if (enviando) return
    setEnviando(true)
    setError('')
    const confirmar = !estado.yoConfirme
    try {
      if (confirmar) await confirmarAporte(aporte.proyectoId, aporte.id)
      else await quitarConfirmacion(aporte.proyectoId, aporte.id)
      setEstado((actual) => ({
        yoConfirme: confirmar,
        confirmadoPor: confirmar
          ? [...actual.confirmadoPor, nombreUsuario || 'Vos']
          : actual.confirmadoPor.filter((nombre) => nombre !== nombreUsuario),
      }))
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  if (!puedeConfirmar && cantidad === 0) return null

  return (
    <>
      {puedeConfirmar && (
        <button
          type="button"
          onClick={alternar}
          disabled={enviando}
          aria-pressed={estado.yoConfirme}
          className={`inline-flex min-h-11 max-w-full items-center gap-2 rounded-md px-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario motion-reduce:transition-none disabled:cursor-wait ${
            estado.yoConfirme
              ? 'text-primario hover:bg-decoracion'
              : 'text-secundario hover:bg-decoracion'
          }`}
        >
          {estado.yoConfirme ? (
            <CheckCircle
              size={18}
              weight="fill"
              aria-hidden="true"
              className="shrink-0"
            />
          ) : (
            <HandsClapping
              size={18}
              aria-hidden="true"
              className="shrink-0"
            />
          )}

          {texto}
        </button>
      )}

      {cantidad > 0 && (
        <p className="order-2 min-w-0 basis-full break-words px-2 text-xs text-texto-suave">
          {cantidad === 1
            ? 'Lo confirmó'
            : `Lo confirmaron ${cantidad} personas`}
          {': '}
          {estado.confirmadoPor.join(', ')}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="order-3 basis-full break-words text-xs text-error"
        >
          {error}
        </p>
      )}
    </>
  )
}
