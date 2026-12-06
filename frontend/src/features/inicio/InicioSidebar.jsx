import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowLeft, SignOut } from '@phosphor-icons/react'
import Logo from '../../components/ui/Logo.jsx'
import HiloInicio from './HiloInicio.jsx'
import useAuth from '../../hooks/useAuth.js'
import { navegacionPara, obtenerSeccionActiva } from './navegacion.js'

export default function InicioSidebar({
  cerrarSesion,
  expandido = true,
  alAlternar,
  alCambiarTransicion,
}) {
  const { pathname, search } = useLocation()
  const { usuario } = useAuth()
  const navegacion = navegacionPara(usuario)
  const seccionActiva = obtenerSeccionActiva(pathname, search)

  function alIniciarTransicion(evento) {
    if (
      evento.target === evento.currentTarget &&
      evento.propertyName === 'width'
    ) {
      alCambiarTransicion?.(true)
    }
  }

  function alFinalizarTransicion(evento) {
    if (
      evento.target === evento.currentTarget &&
      evento.propertyName === 'width'
    ) {
      alCambiarTransicion?.(false)
    }
  }
  return (
    <aside
      id="menu-principal"
      aria-label="Menú"
      onTransitionRun={alIniciarTransicion}
      onTransitionEnd={alFinalizarTransicion}
      onTransitionCancel={alFinalizarTransicion}
      className={`relative hidden flex-col bg-superficie py-6
        duration-300 ease-in-out transicion-ancho
        motion-reduce:transition-none
        lg:sticky lg:top-0 lg:flex lg:min-h-svh
        lg:shrink-0 lg:self-start lg:pt-10 lg:pb-5 xl:pt-12
        ${expandido ? 'lg:w-64 xl:w-72' : 'lg:w-24'}`}
    >
      {/* Botón para expandir o contraer el sidebar */}
      <button
        type="button"
        aria-label={expandido ? 'Contraer menú' : 'Expandir menú'}
        aria-expanded={expandido}
        aria-controls="navegacion-desktop"
        onClick={alAlternar}
        className="absolute right-0 top-1/2 z-20
          flex size-11 translate-x-1/2 -translate-y-1/2
          cursor-pointer items-center justify-center
          rounded-full border-0 bg-decoracion
          text-primario transition-colors
          hover:bg-borde/60
          focus-visible:outline-2
          focus-visible:outline-primario
          motion-reduce:transition-none"
      >
        <ArrowLeft
          size={20}
          aria-hidden="true"
          className={`transition-transform duration-300 ease-in-out
            motion-reduce:transition-none
            ${expandido ? 'rotate-0' : 'rotate-180'}`}
        />
      </button>

      {/* Logo */}
      <div
        className={`flex justify-center ${
          expandido ? 'px-6' : 'pl-3 pr-7'
        }`}
      >
        <NavLink
          to="/inicio"
          aria-label="TRAMA · Inicio"
          className={`block focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-primario
            ${expandido ? 'w-28 xl:w-32' : 'w-14 shrink-0'}`}
        >
          <Logo />
        </NavLink>
      </div>

      {/* Navegación principal */}
      <nav
        id="navegacion-desktop"
        aria-label="Navegación principal"
        className={`mt-10
          ${expandido ? 'px-6 xl:px-7' : 'pl-3 pr-7'}`}
      >
        <ul className="grid grid-cols-1 gap-1 xl:gap-1.5">
          {navegacion.map((item) => {
            const { id, titulo, icon: Icon, to } = item
            const seleccionada = id === seccionActiva

            return (
              <li key={titulo}>
                <Link
                  to={to}
                  aria-label={titulo}
                  title={expandido ? undefined : titulo}
                  aria-current={seleccionada ? 'page' : undefined}
                  className={`flex min-h-12 items-center overflow-hidden rounded-md
                    py-3 text-sm focus-visible:outline-2
                    focus-visible:outline-offset-2
                    focus-visible:outline-primario
                    xl:min-h-13 xl:text-base
                    ${
                      expandido
                        ? 'gap-3 px-3 xl:px-4'
                        : 'justify-center'
                    }
                    ${
                      seleccionada
                        ? 'bg-decoracion font-semibold text-primario'
                        : 'text-texto-suave hover:bg-decoracion/60'
                    }`}
                >
                  <Icon
                    size={24}
                    aria-hidden="true"
                    className="size-6 shrink-0"
                  />

                  <span
                    aria-hidden="true"
                    className={`shrink-0 whitespace-nowrap
                      transition-opacity duration-150 ease-out
                      motion-reduce:transition-none
                      ${
                        expandido
                          ? 'opacity-100 delay-300'
                          : 'w-0 overflow-hidden opacity-0'
                      }`}
                  >
                    {titulo}
                  </span>

                  {seleccionada && (
                    <span
                      aria-hidden="true"
                      className={`shrink-0 rounded-full bg-miel
                        transition-all duration-150 ease-out
                        motion-reduce:transition-none
                        ${
                          expandido
                            ? 'ml-auto size-2 scale-100 opacity-100 delay-200'
                            : 'size-0 scale-0 opacity-0'
                        }`}
                    />
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Identidad visual y cierre de sesión */}
      <div className="mt-auto flex flex-col pt-6">
        <div
          aria-hidden={!expandido}
          className={`desplegable-contenido duration-300 ease-out
            motion-reduce:transition-none
            ${
              expandido
                ? 'desplegable-abierto delay-150'
                : 'desplegable-cerrado'
            }`}
        >
          <div className="min-h-0 min-w-0 overflow-hidden">
            <div className="w-64 xl:w-72">
              <p className="whitespace-nowrap px-8 font-display text-subtitulo leading-6 font-bold text-agua">
                Distintas miradas,
                <br />
                una misma persona.
              </p>

              <HiloInicio lateral />
            </div>
          </div>
        </div>

        <div className={expandido ? 'mt-6 px-8' : 'flex justify-center pl-3 pr-7'}>
          <button
            type="button"
            aria-label="Cerrar sesión"
            title={expandido ? undefined : 'Cerrar sesión'}
            onClick={() => cerrarSesion()}
            className={`cursor-pointer rounded-md border-0
              transition-colors
              focus-visible:outline-2 focus-visible:outline-offset-4
              focus-visible:outline-primario motion-reduce:transition-none
              ${
                expandido
                  ? 'block h-11 w-11/12 bg-decoracion/80 p-0 hover:bg-decoracion xl:h-12'
                  : 'flex size-11 items-center justify-center text-texto-suave hover:bg-decoracion/60 hover:text-primario'
              }`}
          >
            {expandido ? (
              <img
                src="/assets/branding/cerrar sesion.png"
                alt=""
                width="2172"
                height="724"
                className="block h-full w-full object-contain"
              />
            ) : (
              <SignOut size={24} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </aside>
  )
}