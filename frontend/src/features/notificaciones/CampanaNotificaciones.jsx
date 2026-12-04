import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell } from '@phosphor-icons/react'
import {
  obtenerNotificaciones,
  contarNotificacionesNoLeidas,
  marcarNotificacionLeida,
  marcarTodasLeidas,
} from '../../api/notificaciones.js'
import {
  conectarNotificacionesTiempoReal,
} from '../../api/notificacionesTiempoReal.js'

export default function CampanaNotificaciones() {
  const navigate = useNavigate()
  const contenedorRef = useRef(null)
  const abiertoRef = useRef(false)
  const consultaContadorRef = useRef(0)
  const consultaListaRef = useRef(0)

  const [abierto, setAbierto] = useState(false)
  const [notificaciones, setNotificaciones] = useState([])
  const [cantidad, setCantidad] = useState(0)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const actualizarContador = useCallback(async () => {
    const consulta = ++consultaContadorRef.current

    try {
      const total = await contarNotificacionesNoLeidas()

      if (consulta === consultaContadorRef.current) {
        setCantidad(total)
      }
    } catch {
      // El próximo evento o intervalo volverá a intentarlo.
    }
  }, [])

  const cargarNotificaciones = useCallback(async (
    mostrarCarga = true,
  ) => {
    const consulta = ++consultaListaRef.current

    if (mostrarCarga) {
      setCargando(true)
      setError('')
    }

    try {
      const lista = await obtenerNotificaciones()

      if (consulta === consultaListaRef.current) {
        setNotificaciones(lista.slice(0, 10))
        await actualizarContador()
      }
    } catch {
      if (consulta === consultaListaRef.current) {
        setError('No pudimos cargar las notificaciones.')
      }
    } finally {
      if (consulta === consultaListaRef.current) {
        setCargando(false)
      }
    }
  }, [actualizarContador])

  const cerrarDesplegable = useCallback(() => {
    abiertoRef.current = false
    setAbierto(false)
  }, [])

  // 11.12: sincroniza la campana cuando llega un evento SSE.
  const actualizarTiempoReal = useCallback(() => {
    if (abiertoRef.current) {
      void cargarNotificaciones(false)
    } else {
      void actualizarContador()
    }
  }, [actualizarContador, cargarNotificaciones])

  useEffect(() => {
    let cancelado = false

    async function cargarContadorInicial() {
      const consulta = ++consultaContadorRef.current

      try {
        const total = await contarNotificacionesNoLeidas()

        if (
          !cancelado &&
          consulta === consultaContadorRef.current
        ) {
          setCantidad(total)
        }
      } catch {
        // El próximo evento o intervalo volverá a intentarlo.
      }
    }

    void cargarContadorInicial()

    const desconectar = conectarNotificacionesTiempoReal(
      actualizarTiempoReal,
    )

    // Conserva el polling como respaldo si falla SSE.
    const intervalo = setInterval(
      actualizarTiempoReal,
      60_000,
    )

    return () => {
      cancelado = true

      desconectar()
      clearInterval(intervalo)

      // Invalida respuestas pendientes al desmontar.
      consultaContadorRef.current += 1
      consultaListaRef.current += 1
    }
  }, [actualizarTiempoReal])

  useEffect(() => {
    if (!abierto) return

    function cerrarAlHacerClicFuera(evento) {
      if (!contenedorRef.current?.contains(evento.target)) {
        cerrarDesplegable()
      }
    }

    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') {
        cerrarDesplegable()
      }
    }

    document.addEventListener(
      'mousedown',
      cerrarAlHacerClicFuera,
    )

    document.addEventListener(
      'keydown',
      cerrarConEscape,
    )

    return () => {
      document.removeEventListener(
        'mousedown',
        cerrarAlHacerClicFuera,
      )

      document.removeEventListener(
        'keydown',
        cerrarConEscape,
      )
    }
  }, [abierto, cerrarDesplegable])

  async function alternarDesplegable() {
    const siguiente = !abierto

    abiertoRef.current = siguiente
    setAbierto(siguiente)

    if (siguiente) {
      await cargarNotificaciones()
    }
  }

  async function abrirNotificacion(notificacion) {
    setError('')

    try {
      if (!notificacion.leida) {
        await marcarNotificacionLeida(notificacion.id)

        consultaListaRef.current += 1

        setNotificaciones((actuales) =>
          actuales.map((item) =>
            item.id === notificacion.id
              ? { ...item, leida: true }
              : item,
          ),
        )

        setCargando(false)
        await actualizarContador()
      }

      // Solo permitimos rutas internas de la aplicación.
      if (
        notificacion.link?.startsWith('/') &&
        !notificacion.link.startsWith('//')
      ) {
        cerrarDesplegable()
        navigate(notificacion.link)
      } else {
        setError('El enlace de esta notificación no es válido.')
      }
    } catch {
      setError('No pudimos marcar la notificación como leída.')
    }
  }

  async function marcarTodas() {
    setError('')

    try {
      await marcarTodasLeidas()

      consultaListaRef.current += 1
      consultaContadorRef.current += 1

      setNotificaciones((actuales) =>
        actuales.map((item) => ({ ...item, leida: true })),
      )

      setCargando(false)
      setCantidad(0)

      actualizarTiempoReal()
    } catch {
      setError('No pudimos marcar todas como leídas.')
    }
  }

  return (
    <div ref={contenedorRef} className="relative">
      <button
        type="button"
        onClick={alternarDesplegable}
        aria-label={`Notificaciones: ${cantidad} sin leer`}
        aria-expanded={abierto}
        aria-haspopup="true"
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-oliva hover:bg-oliva/10"
      >
        <Bell size={23} aria-hidden="true" />

        {cantidad > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-terracota px-1 text-xs font-bold text-superficie">
            {cantidad > 99 ? '99+' : cantidad}
          </span>
        )}
      </button>

      {abierto && (
        <section
          aria-label="Lista de notificaciones"
          className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-oliva/10 bg-superficie p-4 shadow-xl"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-oliva">
              Notificaciones
            </h2>

            <button
              type="button"
              onClick={marcarTodas}
              disabled={cantidad === 0}
              className="text-xs font-semibold text-terracota hover:underline disabled:opacity-50"
            >
              Marcar todas como leídas
            </button>
          </div>

          {error && (
            <p role="alert" className="mb-3 text-sm text-terracota">
              {error}
            </p>
          )}

          {cargando ? (
            <p role="status" className="py-5 text-center text-sm">
              Cargando notificaciones...
            </p>
          ) : notificaciones.length === 0 ? (
            <p className="py-5 text-center text-sm text-oliva/70">
              Todavía no tenés notificaciones.
            </p>
          ) : (
            <ul className="max-h-80 space-y-1 overflow-y-auto">
              {notificaciones.map((notificacion) => (
                <li key={notificacion.id}>
                  <button
                    type="button"
                    onClick={() => abrirNotificacion(notificacion)}
                    className={`w-full rounded-xl p-3 text-left text-sm transition hover:bg-oliva/10 ${
                      notificacion.leida
                        ? 'text-oliva/65'
                        : 'bg-miel/10 font-semibold text-oliva'
                    }`}
                  >
                    <span className="flex items-start gap-2">
                      {!notificacion.leida && (
                        <span
                          aria-label="Sin leer"
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-terracota"
                        />
                      )}

                      <span className="min-w-0 break-words">
                        {notificacion.texto}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* 6.1: elegir qué avisos llegan también por mail */}
          <Link
            to="/cuenta/notificaciones"
            onClick={cerrarDesplegable}
            className="mt-3 block border-t border-oliva/10 pt-3 text-center text-sm font-semibold text-terracota hover:underline"
          >
            Elegir avisos por mail
          </Link>
        </section>
      )}
    </div>
  )
}