
import { Plus } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'

export default function BotonFlotante({
  texto = 'Agregar aporte',
  Icono = Plus,
  onClick,
}) {
  const [expandido, setExpandido] = useState(true)
  const ultimaPosicion = useRef(0)

  useEffect(() => {
    ultimaPosicion.current = window.scrollY

    function alDesplazarse() {
      const posicionActual = Math.max(0, window.scrollY)
      const diferencia = posicionActual - ultimaPosicion.current

      if (posicionActual === 0) {
        setExpandido(true)
        ultimaPosicion.current = posicionActual
        return
      }

      // Evita cambios constantes ante movimientos pequeños.
      if (Math.abs(diferencia) < 12) return

      setExpandido(diferencia < 0)
      ultimaPosicion.current = posicionActual
    }

    window.addEventListener('scroll', alDesplazarse, {
      passive: true,
    })

    return () => {
      window.removeEventListener('scroll', alDesplazarse)
    }
  }, [])

    return (
    <button
        type="button"
        aria-label={texto}
        onClick={onClick}
        className="fixed bottom-20 right-4 z-30 inline-flex h-14 min-w-14 shrink-0 cursor-pointer items-center justify-center rounded-full border border-primario bg-primario px-4 font-sans text-sm font-semibold text-superficie shadow-lg transition-colors hover:bg-primario-hover hover:border-primario-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primario motion-reduce:transition-none md:static md:z-auto md:h-auto md:min-h-11 md:rounded-md md:py-2 md:shadow-none print:hidden"
    >
        <Icono
        aria-hidden="true"
        className="size-6 shrink-0 md:size-4.5"
        />

        <span
        aria-hidden="true"
        className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-out motion-reduce:transition-none md:ml-2 md:max-w-none md:opacity-100 md:transition-none ${
            expandido
            ? 'ml-2 max-w-48 opacity-100'
            : 'ml-0 max-w-0 opacity-0'
        }`}
        >
        {texto}
        </span>
    </button>
    )
}
