import { CaretDown, Check, SquaresFour, X } from '@phosphor-icons/react'
import { useEffect, useId, useRef, useState } from 'react'

export default function SelectorCategoria({
  etiqueta,
  opciones,
  valor,
  onCambiar,
  iconos = {},
  tonos = {},
  descripciones = {},
  disabled = false,
  error,
  ayuda,
  obligatorio,
  placeholder = 'Seleccioná una categoría',
  tituloMobile = 'Elegí una categoría',
  etiquetaCerrar = 'Cerrar selector de categoría',
}) {
  const id = useId()
  const [abierto, setAbierto] = useState(false)
  const boton = useRef(null)
  const panelMobile = useRef(null)
  const [seleccionTemporal, setSeleccionTemporal] = useState('')

  const elegida = opciones.find(([codigo]) => codigo === valor)?.[1]
  const IconoActual = iconos[valor] ?? SquaresFour

  function elegir(codigo) {
    onCambiar(codigo)
    setAbierto(false)
    boton.current?.focus({ preventScroll: true })
}

function abrirSelector() {
  const esMobile = !window.matchMedia('(min-width: 40rem)').matches

  if (esMobile) {
    setSeleccionTemporal(valor ?? '')
    panelMobile.current?.showModal()
    setAbierto(true)
  } else {
    setAbierto((actual) => !actual)
  }
}

function cerrarMobile() {
  panelMobile.current?.close()
}

function confirmarMobile() {
  onCambiar(seleccionTemporal)
  cerrarMobile()
}

function alCerrarMobile() {
  setAbierto(false)
  boton.current?.focus({ preventScroll: true })
}

function renderizarOpciones(seleccion, esMobile = false) {
  return opciones.map(([codigo, texto]) => {
    const Icono = iconos[codigo] ?? SquaresFour
    const seleccionada = seleccion === codigo

    return (
      <li key={codigo} className="min-w-0">
        <button
          type="button"
          disabled={disabled}
          aria-pressed={seleccionada}
          onClick={() => {
            if (esMobile) {
                setSeleccionTemporal(codigo)
            } else {
                elegir(codigo)
            }
            }}
          className={`flex h-full min-h-11 w-full cursor-pointer items-center gap-2 rounded-sm p-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-secundario disabled:opacity-50 motion-reduce:transition-none ${
            seleccionada
                ? 'bg-secundario/10 font-semibold'
                : 'hover:bg-secundario/5'
            }`}
        >
          <span
            className={`flex size-8 shrink-0 items-center justify-center rounded-sm ${
              tonos[codigo] ?? 'bg-secundario/10 text-secundario'
            }`}
          >
            <Icono size={22} aria-hidden="true" />
          </span>

            <span className="min-w-0 flex-1 break-words">
            <span className="block text-texto">
                {texto}
            </span>

            {descripciones[codigo] && (
                <span className="mt-1 block text-xs font-normal text-texto-suave">
                {descripciones[codigo]}
                </span>
            )}
            </span>

          {seleccionada && (
            <Check
              size={20}
              weight="bold"
              aria-hidden="true"
              className="shrink-0 text-secundario"
            />
          )}
        </button>
      </li>
    )
  })
}

useEffect(() => {
  const media = window.matchMedia('(min-width: 40rem)')

  function alCambiarPantalla() {
    if (panelMobile.current?.open) {
      panelMobile.current.close()
    }

    setAbierto(false)
  }

  media.addEventListener('change', alCambiarPantalla)

  return () => {
    media.removeEventListener('change', alCambiarPantalla)
  }
}, [])

  return (
    <fieldset className="min-w-0">
      <legend className={`font-semibold ${ayuda ? 'mb-1' : 'mb-2'}`}>
        {etiqueta}

        {obligatorio === true && (
          <span
            aria-hidden="true"
            className="ml-1 text-primario"
          >
            *
          </span>
        )}

        {obligatorio === false && (
          <span
            aria-hidden="true"
            className="ml-2 text-sm font-normal text-texto-suave"
          >
            Opcional
          </span>
        )}
      </legend>

      {ayuda && (
        <p
          id={`${id}-ayuda`}
          className="mb-2 text-sm text-texto-suave"
        >
          {ayuda}
        </p>
      )}

      <div
        className={`rounded-md border bg-superficie transition-colors motion-reduce:transition-none ${
            error
            ? 'border-error'
            : abierto
                ? 'border-secundario'
                : 'border-borde'
        }`}
        >

        <button
            type="button"
            disabled={disabled}
            aria-expanded={abierto}
            aria-invalid={Boolean(error)}
            aria-describedby={
              [
                ayuda && `${id}-ayuda`,
                error && `${id}-error`,
              ].filter(Boolean).join(' ') || undefined
            }
            ref={boton}
            aria-controls={`${id}-opciones`}
            onClick={abrirSelector}
            className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-secundario/5 focus-visible:outline-2 focus-visible:outline-secundario disabled:opacity-50 motion-reduce:transition-none"
        >
            <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-sm ${
                tonos[valor] ?? 'bg-secundario/10 text-secundario'
            }`}
            >
            <IconoActual size={22} aria-hidden="true" />
            </span>

            <span
            className={`min-w-0 flex-1 break-words ${
                elegida
                ? 'font-medium text-secundario'
                : 'text-texto-suave'
            }`}
            >
            {elegida ?? placeholder}
            </span>

            <CaretDown
            size={18}
            aria-hidden="true"
            className={`shrink-0 text-secundario transition-transform motion-reduce:transition-none ${
                abierto ? 'rotate-180' : ''
            }`}
            />
        </button>

            <div
            id={`${id}-opciones`}
            role="group"
            aria-label={etiqueta}
            inert={!abierto}
            className={`hidden sm:desplegable-vertical duration-200 ease-out motion-reduce:transition-none ${
                abierto
                    ? 'desplegable-vertical-abierto'
                    : 'desplegable-vertical-cerrado'
            }`}
            >
                <div className="min-h-0 overflow-hidden">
                    <div className="border-t border-borde p-2">
                    <ul
                        className={`grid gap-1 ${
                            Object.keys(descripciones).length
                            ? 'grid-cols-1'
                            : 'grid-cols-2'
                        }`}
                        >
                        {renderizarOpciones(valor)}
                    </ul>
                    </div>
                </div>
            </div>
        </div>
        <dialog
            ref={panelMobile}
            onClose={alCerrarMobile}
            aria-labelledby={`${id}-titulo-mobile`}
            className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none max-h-5/6 overflow-clip rounded-t-lg border-0 bg-crema p-0 text-texto shadow-md backdrop:bg-texto/40 open:flex open:flex-col open:panel-inferior-entrada"
            >
            {/* Encabezado */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-borde p-4">
                <div>
                <h3
                  id={`${id}-titulo-mobile`}
                  className="font-display text-h2 text-secundario"
                >
                  {tituloMobile}
                </h3>

                <p className="text-sm text-texto-suave">
                    Seleccioná una sola opción.
                </p>
                </div>

                <button
                type="button"
                onClick={cerrarMobile}
                aria-label={etiquetaCerrar}
                className="flex size-11 shrink-0 items-center justify-center rounded-md text-primario focus-visible:outline-2 focus-visible:outline-primario"
                >
                <X size={24} aria-hidden="true" />
                </button>
            </div>

            {/* Lista desplazable */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
                <ul className="space-y-2">
                {renderizarOpciones(seleccionTemporal, true)}
                </ul>
            </div>

            {/* Botones inferiores */}
            <div className="flex shrink-0 gap-3 border-t border-borde bg-superficie p-4">
                <button
                type="button"
                onClick={cerrarMobile}
                className="min-h-11 flex-1 rounded-md bg-secundario/10 px-3 text-sm font-semibold text-secundario focus-visible:outline-2 focus-visible:outline-secundario"
                >
                Cancelar
                </button>

                <button
                type="button"
                disabled={disabled || !seleccionTemporal}
                onClick={confirmarMobile}
                className="min-h-11 flex-2 rounded-md bg-primario px-3 text-sm font-semibold text-superficie focus-visible:outline-2 focus-visible:outline-primario disabled:opacity-50"
                >
                Confirmar
                </button>
            </div>
            </dialog>
        {error && (
            <p
            id={`${id}-error`}
            role="alert"
            className="mt-1 text-sm text-error"
            >
            {error}
            </p>
        )}
    </fieldset>
  )
}