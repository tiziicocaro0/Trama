import { Link, useLocation } from 'react-router-dom'
import useAuth from '../../hooks/useAuth.js'
import {
  navegacionMobilePara,
  obtenerSeccionActivaMobile,
} from '../../features/inicio/navegacion.js'

// Navegación global inferior en dispositivos móviles.
export default function BarraIconos() {
  const { usuario } = useAuth()
  const { pathname, search } = useLocation()

  const itemsMobile = navegacionMobilePara(usuario)
  const seccionActivaMobile = obtenerSeccionActivaMobile(
    pathname,
    search,
  )

  return (
    <nav
      aria-label="Navegación principal móvil"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-borde bg-superficie print:hidden lg:hidden"
    >
      <ul className="flex w-full items-stretch px-1 py-1">
        {itemsMobile.map(({ id, titulo, icon: Icon, to }) => {
          const actual = id === seccionActivaMobile

          return (
            <li key={id} className="min-w-0 flex-1">
              <Link
                to={to}
                aria-label={titulo}
                aria-current={actual ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-md px-1 py-1 text-xs focus-visible:outline-2 focus-visible:outline-primario ${
                  actual
                    ? 'font-semibold text-primario'
                    : 'text-texto-suave'
                }`}
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full ${
                    actual ? 'bg-decoracion' : ''
                  }`}
                >
                  <Icon size={24} aria-hidden="true" />
                </span>

                <span className="max-w-full truncate">
                  {id === '' ? 'Acompañam.' : titulo}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}