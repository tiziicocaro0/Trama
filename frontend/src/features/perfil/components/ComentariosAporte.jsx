import { ChatCircle, PaperPlaneRight, CaretDown, CaretUp,} from '@phosphor-icons/react'
import { useContext, useEffect, useId, useState } from 'react'
import { comentar, listarComentarios } from '../../../api/comentarios.js'
import { listarMiembros } from '../../../api/miembros.js'
import Boton from '../../../components/ui/Boton.jsx'
import { formatearFechaHora } from '../../../utils/fechas.js'
import AuthContext from '../../auth/AuthContext.js'
import CampoMenciones from './CampoMenciones.jsx'

const MAXIMO = 2000
const ROLES = { TUTOR: 'Tutor/a', FAMILIAR: 'Familiar', EDUCACION: 'Educación', SALUD: 'Salud' }

// Las @menciones se resaltan dentro del comentario
function conMenciones(texto, nombres) {
  if (!nombres.length) return texto
  const escapar = (valor) => valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const patron = new RegExp(`(@(?:${nombres.map(escapar).join('|')}))`, 'g')
  return texto.split(patron).map((parte, indice) =>
    indice % 2 === 1 ? <strong key={indice} className="font-semibold text-primario">{parte}</strong> : parte,
  )
}

// 6.2: comentarios de un aporte. Se ve cuántos hay; al abrirlos se leen y se puede comentar.
export default function ComentariosAporte({ aporte }) {
  const usuario = useContext(AuthContext)?.usuario ?? null
  const idPanel = useId()
  const [abierto, setAbierto] = useState(false)
  const [comentarios, setComentarios] = useState(null)
  const [miembros, setMiembros] = useState([])
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const cantidad = comentarios?.length ?? aporte.comentarios ?? 0

  // Los comentarios y los miembros (para las @menciones) se traen recién al abrir
  useEffect(() => {
    if (!abierto || comentarios !== null) return undefined
    const control = new AbortController()
    listarComentarios(aporte.proyectoId, aporte.id, control.signal)
      .then(setComentarios)
      .catch((err) => {
        if (!control.signal.aborted) setError(err.message)
      })
    listarMiembros(aporte.proyectoId, control.signal)
      .then((lista) =>
        setMiembros(
          lista
            .filter((miembro) => miembro.usuarioId !== usuario?.id)
            .map((miembro) => ({
              id: miembro.id,
              nombre: `${miembro.nombre} ${miembro.apellido}`.trim(),
              detalle: ROLES[miembro.rol],
            })),
        ),
      )
      .catch(() => {})
    return () => control.abort()
  }, [abierto, comentarios, aporte.proyectoId, aporte.id, usuario?.id])

  async function publicar(evento) {
    evento.preventDefault()
    if (!texto.trim() || enviando) return
    setEnviando(true)
    setError('')
    try {
      const nuevo = await comentar(aporte.proyectoId, aporte.id, texto)
      setComentarios((actuales) => [...(actuales ?? []), nuevo])
      setTexto('')
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  if (!aporte.proyectoId) return null
  const nombres = miembros.map((miembro) => miembro.nombre)
    .concat([usuario?.nombre, usuario?.apellido].filter(Boolean).join(' '))
    .filter(Boolean)

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto((actual) => !actual)}
        aria-expanded={abierto}
        aria-controls={abierto ? idPanel : undefined}
        className="order-1 ml-auto inline-flex min-h-11 max-w-full items-center gap-2 rounded-md px-2 text-sm font-medium text-secundario transition-colors hover:bg-decoracion focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario motion-reduce:transition-none"
      >
        <ChatCircle size={18} aria-hidden="true" />
        {cantidad === 0 ? 'Comentar' : cantidad === 1 ? '1 comentario' : `${cantidad} comentarios`}
          {abierto ? (
            <CaretUp size={14} aria-hidden="true" />
          ) : (
            <CaretDown size={14} aria-hidden="true" />
          )}
      </button>

      {abierto && (
        <div id={idPanel} className="order-4 mt-5 min-w-0 basis-full space-y-3">
          {comentarios === null && !error && <p className="text-sm text-texto-suave">Cargando comentarios…</p>}
          {comentarios?.length > 0 && (
            <ul aria-label={`Comentarios de ${aporte.titulo}`} className="space-y-2">
              {comentarios.map((comentario) => (
                <li key={comentario.id} className="min-w-0 space-y-1">
                  <div className="rounded-md bg-decoracion p-3">
                    <p className="break-words text-sm font-semibold text-secundario">
                      {comentario.autorNombre}
                    </p>

                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-texto">
                      {conMenciones(comentario.texto, nombres)}
                    </p>
                  </div>

                  {comentario.fecha && (
                    <time
                      dateTime={comentario.fecha}
                      className="block px-1 text-xs text-texto-suave"
                    >
                      {formatearFechaHora(comentario.fecha)}
                    </time>
                  )}
                </li>
              ))}
            </ul>
          )}
           {!aporte.archivado && (
            <form
              onSubmit={publicar}
              className="flex items-start gap-2"
            >
              <div className="min-w-0 flex-1">
                <CampoMenciones
                  id={`comentario-${aporte.id}`}
                  etiqueta={`Comentar ${aporte.titulo}`}
                  valor={texto}
                  onCambiar={setTexto}
                  miembros={miembros}
                  disabled={enviando}
                  maxLength={MAXIMO}
                />
              </div>

              <Boton
                type="submit"
                variant="primary"
                tamano="chico"
                className="w-11 shrink-0 px-0"
                disabled={enviando || !texto.trim()}
                aria-label={enviando ? 'Publicando comentario' : 'Publicar comentario'}
                title="Publicar comentario"
              >
                <PaperPlaneRight size={20} aria-hidden="true" />
              </Boton>
            </form>
          )}
          {error && <p role="alert" className="text-sm text-error">{error}</p>}
        </div>
      )}
    </>
  )
}
