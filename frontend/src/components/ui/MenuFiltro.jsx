
import { CaretDown, Check, Plus } from '@phosphor-icons/react'
import { useEffect, useId, useRef, useLayoutEffect, useState } from 'react'

export default function MenuFiltro({
  etiqueta,
  Icono,
  valor,
  opciones,
  onCambiar,
  valorInicial = '',
  mostrarEtiqueta = false,
  expandidoEnMobile = false,
  iconos = {},
  tonos = {},
  alAgregar,
}) {
  const [abierto, setAbierto] = useState(false)
  const [abrirArriba, setAbrirArriba] = useState(false)
  const contenedor = useRef(null)
  const boton = useRef(null)
  const desplegable = useRef(null)
  const listaOpciones = useRef(null)
  const botonMasOpciones = useRef(null)
  const [hayMasOpciones, setHayMasOpciones] = useState(false)
  const [listaDesplazable, setListaDesplazable] = useState(false)
  const idMenu = useId()

  const activo = valor !== valorInicial
  const elegida = opciones.find(([codigo]) => codigo === valor)?.[1]
  const IconoActual = mostrarEtiqueta
    ? iconos[valor] ?? Icono
    : Icono

  function colorIcono(codigo) {
    return (
      tonos[codigo]?.split(' ').find((clase) => clase.startsWith('text-')) ??
      'text-secundario'
    )
  }

  function comprobarScroll() {
    const lista = listaOpciones.current
    if (!lista) return

    const tieneDesbordamiento =
      lista.scrollHeight > lista.clientHeight + 2

    const espacioRestante =
      lista.scrollHeight - lista.scrollTop - lista.clientHeight

    const quedanOpciones = espacioRestante > 2

    if (
      !quedanOpciones &&
      botonMasOpciones.current &&
      document.activeElement === botonMasOpciones.current
    ) {
      lista.focus({ preventScroll: true })
    }

    setListaDesplazable(tieneDesbordamiento)
    setHayMasOpciones(quedanOpciones)
  }

  function mostrarMasOpciones() {
    listaOpciones.current?.scrollBy({
      top: listaOpciones.current.clientHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }

  useLayoutEffect(() => {
    if (!abierto) return undefined

    comprobarScroll()

    const lista = listaOpciones.current

    if (!lista || typeof ResizeObserver === 'undefined') {
      return undefined
    }

    const observador = new ResizeObserver(comprobarScroll)
    observador.observe(lista)

    return () => observador.disconnect()
  }, [abierto, opciones])

  useLayoutEffect(() => {
    if (!abierto) return undefined

    function calcularPosicion() {
      if (!boton.current || !desplegable.current) return

      const rect = boton.current.getBoundingClientRect()
      const alturaMenu = desplegable.current.offsetHeight

      const espacioAbajo = window.innerHeight - rect.bottom
      const espacioArriba = rect.top
      const margen = 8

      const convieneAbrirArriba =
        espacioAbajo < alturaMenu + margen &&
        espacioArriba > espacioAbajo

      setAbrirArriba(convieneAbrirArriba)
    }

    calcularPosicion()

    window.addEventListener('resize', calcularPosicion)
    window.addEventListener('scroll', calcularPosicion, true)

    return () => {
      window.removeEventListener('resize', calcularPosicion)
      window.removeEventListener('scroll', calcularPosicion, true)
    }
  }, [abierto])

  useEffect(() => {
    if (!abierto) return undefined

    function alTocarFuera(evento) {
      if (!contenedor.current?.contains(evento.target)) {
        setAbierto(false)
      }
    }

    function alTeclar(evento) {
      if (evento.key === 'Escape') {
        setAbierto(false)
        boton.current?.focus()
      }
    }

    document.addEventListener('mousedown', alTocarFuera)
    document.addEventListener('keydown', alTeclar)

    return () => {
      document.removeEventListener('mousedown', alTocarFuera)
      document.removeEventListener('keydown', alTeclar)
    }
  }, [abierto])

  function elegir(codigo) {
    onCambiar(codigo)
    setAbierto(false)
    boton.current?.focus()
  }

  function agregarCategoria() {
    setAbierto(false)
    boton.current?.focus()
    alAgregar?.()
  }

  return (
    <div
      ref={contenedor}
      className={`relative ${
        mostrarEtiqueta
          ? 'w-full min-w-0 max-w-full'
          : expandidoEnMobile
            ? 'w-full min-w-0 self-stretch md:w-auto md:self-auto md:shrink-0'
            : 'shrink-0'
      }`}
    >
      <button
        ref={boton}
        type="button"
        aria-label={
          elegida && activo
            ? `${etiqueta}: ${elegida}`
            : etiqueta
        }
        title={etiqueta}
        aria-expanded={abierto}
        aria-controls={abierto ? idMenu : undefined}
        onClick={() => setAbierto((actual) => !actual)}
        className={`relative inline-flex cursor-pointer items-center justify-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primario motion-reduce:transition-none ${
          mostrarEtiqueta
            ? 'min-h-11 w-full gap-2 px-3 text-sm'
            : expandidoEnMobile
              ? 'min-h-11 w-full gap-3 px-3 py-2 text-sm md:size-11 md:gap-0 md:p-0'
              : 'size-11'
        } ${
          activo
            ? 'border-primario bg-decoracion text-primario'
            : abierto
              ? 'border-secundario bg-superficie text-secundario md:border-primario md:bg-decoracion md:text-primario'
              : 'border-borde bg-superficie text-texto hover:bg-decoracion'
        }`}
      >
        {expandidoEnMobile && !mostrarEtiqueta && (
          <>
            <span className="min-w-0 flex-1 text-left md:hidden">
              <span className="block font-medium">
                {etiqueta}
              </span>

              <span className="block break-words text-xs text-texto-suave">
                {elegida ?? 'Todas'}
              </span>
            </span>

            <CaretDown
              size={16}
              aria-hidden="true"
              className={`shrink-0 transition-transform motion-reduce:transition-none md:hidden ${
                abierto ? 'rotate-180' : ''
              }`}
            />
          </>
        )}
        <IconoActual
          size={20}
          aria-hidden="true"
          className={
            mostrarEtiqueta
              ? `hidden shrink-0 md:block ${colorIcono(valor)}`
              : 'order-first shrink-0'
          }
        />

        {mostrarEtiqueta && (
          <>
            <span className="min-w-0 text-left">
              {etiqueta}:{' '}
              <span className={activo ? 'font-semibold' : ''}>
                {elegida ?? 'Todas'}
              </span>
            </span>

            <CaretDown
              size={16}
              aria-hidden="true"
              className={`ml-auto shrink-0 transition-transform motion-reduce:transition-none ${
                abierto ? 'rotate-180' : ''
              }`}
            />
          </>
        )}
      </button>


        {abierto && (
          <div
            ref={desplegable}
            id={idMenu}
            role="group"
            aria-label={etiqueta}
            className={`absolute z-30 rounded-lg border border-borde bg-crema p-2 font-sans shadow-md ${
              abrirArriba
                ? 'bottom-full mb-2'
                : 'top-full mt-2'
            } ${
              mostrarEtiqueta
                ? 'left-0 w-64 max-w-full sm:max-w-none'
                : expandidoEnMobile
                  ? 'left-0 w-full md:left-auto md:right-0 md:w-60'
                  : 'right-0 w-60'
            }`}
          >

          <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-texto-suave">
            {etiqueta}
          </p>

          <div className="relative">
            <ul
              ref={listaOpciones}
              tabIndex={-1}
              onScroll={comprobarScroll}
              className="max-h-60 space-y-1 overflow-y-auto overscroll-contain sm:max-h-80"
            >
              {opciones.map(([codigo, texto]) => {
                const marcada = codigo === valor
                const IconoOpcion = iconos[codigo]

                return (
                  <li key={codigo}>
                    <button
                      type="button"
                      role={mostrarEtiqueta || expandidoEnMobile ? undefined : 'menuitemradio'}
                      aria-checked={mostrarEtiqueta || expandidoEnMobile ? undefined : marcada}
                      aria-pressed={mostrarEtiqueta || expandidoEnMobile ? marcada : undefined}
                      onClick={() => elegir(codigo)}
                      className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primario motion-reduce:transition-none ${
                        marcada
                          ? mostrarEtiqueta
                            ? 'bg-primario font-semibold text-superficie'
                            : expandidoEnMobile
                              ? 'bg-primario font-semibold text-superficie md:bg-superficie md:text-primario'
                              : 'bg-superficie font-semibold text-primario'
                          : 'text-texto hover:bg-decoracion'
                      }`}
                    >
                      {mostrarEtiqueta && IconoOpcion && (
                        <IconoOpcion
                          size={18}
                          aria-hidden="true"
                          className={`shrink-0 ${
                            marcada
                              ? 'text-superficie'
                              : colorIcono(codigo)
                          }`}
                        />
                      )}

                      <span className="flex-1 break-words">
                        {texto}
                      </span>

                      {marcada && (
                        <Check
                          size={16}
                          weight="bold"
                          aria-hidden="true"
                          className="shrink-0"
                        />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>

            {listaDesplazable && (
              <button
                ref={botonMasOpciones}
                type="button"
                onClick={mostrarMasOpciones}
                disabled={!hayMasOpciones}
                aria-hidden={!hayMasOpciones}
                className={`absolute bottom-0 left-0 z-10 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-b-md border-t border-borde bg-crema text-xs font-medium text-secundario transition-opacity duration-300 ease-in-out hover:bg-superficie focus-visible:outline-2 focus-visible:outline-primario motion-reduce:transition-none md:hidden ${
                  hayMasOpciones
                    ? 'opacity-100'
                    : 'pointer-events-none opacity-0'
                }`}
              >
                Más opciones
                <CaretDown size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {alAgregar && (
            <div className="mt-2 border-t border-borde pt-2">
              <button
                type="button"
                aria-label="Crear categoría de filtro"
                onClick={agregarCategoria}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-sm font-semibold text-primario transition-colors hover:bg-decoracion focus-visible:outline-2 focus-visible:outline-primario motion-reduce:transition-none"
              >
                <Plus size={18} aria-hidden="true" />
                Nueva categoría
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
