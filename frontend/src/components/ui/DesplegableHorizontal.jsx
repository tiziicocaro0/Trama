
import {
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
} from '@phosphor-icons/react'
import { useId, useRef, useState } from 'react'

export default function DesplegableHorizontal({
  texto,
  children,
  abierto: abiertoExterno,
  alCambiar,
}) {
  const [abiertoInterno, setAbiertoInterno] = useState(false)
  const abierto = abiertoExterno ?? abiertoInterno
  const idContenido = useId()
  const boton = useRef(null)

  function setAbierto(valor) {
    if (abiertoExterno === undefined) {
      setAbiertoInterno(valor)
    }
    alCambiar?.(valor)
  }

  function alTeclear(evento) {
    if (evento.key === 'Escape' && abierto) {
      setAbierto(false)
      boton.current?.focus()
    }
  }

  return (
    <div
      onKeyDown={alTeclear}
      className={`relative flex w-fit min-w-0 max-w-full flex-col motion-reduce:transition-none md:inline-flex md:flex-row md:items-center ${
        abierto
            ? 'w-full rounded-lg bg-secundario/10 md:w-fit md:rounded-full'
            : 'rounded-full'
        }`}
    >
      <button
        ref={boton}
        type="button"
        aria-expanded={abierto}
        aria-controls={idContenido}
        aria-label={abierto ? `Ocultar: ${texto}` : texto}
        onClick={() => setAbierto(!abierto)}
        className={`inline-flex h-11 min-w-11 w-max shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-semibold text-secundario transition-colors focus-visible:outline-2 focus-visible:outline-secundario motion-reduce:transition-none ${
        abierto
            ? 'absolute right-1 top-1 z-10 hover:bg-secundario/10 md:static'
            : 'bg-secundario/10 hover:bg-secundario/20'
        }`}
      >
        {abierto ? (
          <>
            <CaretLeft
              size={18}
              aria-hidden="true"
              className="hidden md:block"
            />
            <CaretUp
              size={18}
              aria-hidden="true"
              className="md:hidden"
            />
          </>
        ) : (
          <>
            <span>{texto}</span>
            <CaretRight
              size={16}
              aria-hidden="true"
              className="hidden md:block"
            />
            <CaretDown
              size={16}
              aria-hidden="true"
              className="md:hidden"
            />
          </>
        )}
      </button>

        <div
            id={idContenido}
            aria-hidden={!abierto}
            inert={!abierto}
            className={`desplegable-contenido duration-300 ease-out motion-reduce:transition-none ${
                abierto
                ? 'desplegable-abierto'
                : 'desplegable-cerrado'
            }`}
        >
        <div className="min-h-0 min-w-0 overflow-hidden">
          <div className="p-4 pr-12 md:w-max md:py-2 md:pl-0 md:pr-4">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
