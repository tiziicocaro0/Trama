import { CaretDown } from '@phosphor-icons/react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { seccionDesregulacion, seccionesPerfil, seccionNotas } from '../perfil.js'

// Todas las pestañas del perfil en una sola fila: la información general, cada sección
// y los espacios del niño (Red, Datos personales, Recursos).
const pestanas = [
  { slug: '', titulo: 'Información general' },
  ...seccionesPerfil.map(({ slug, titulo }) => ({ slug, titulo })),
  { slug: seccionDesregulacion.slug, titulo: seccionDesregulacion.titulo },
  { slug: seccionNotas.slug, titulo: seccionNotas.titulo },
  // 4.1: camino directo a las observaciones y registros ABC, como las demás secciones
  { slug: 'bitacora', titulo: 'Bitácora' },
  { slug: 'en-casa', titulo: 'En casa' },
  { slug: 'red', titulo: 'Red' },
  { slug: 'datos-personales', titulo: 'Datos personales' },
  { slug: 'recursos', titulo: 'Recursos' },
]

const SEPARACION = 24 // gap-6
const ANCHO_MAS = 88 // lugar que se reserva para el botón "Más"
const MAXIMO_PESTANAS_VISIBLES = 7
const PESTANAS_PRINCIPALES_MOBILE = 8
const CONSULTA_MOBILE = '(max-width: 47.999rem)'

// Cuántas pestañas entran en el ancho disponible. Si no entran todas, se deja lugar para "Más".
function calcularVisibles(anchoDisponible, anchos) {
  const maximo = Math.min(anchos.length, MAXIMO_PESTANAS_VISIBLES)

  if (!anchoDisponible) return maximo

  const total =
    anchos.reduce((suma, ancho) => suma + ancho, 0) +
    SEPARACION * Math.max(0, anchos.length - 1)

  if (anchos.length <= maximo && total <= anchoDisponible) {
    return anchos.length
  }

  let usado = ANCHO_MAS
  let cantidad = 0

  for (const ancho of anchos.slice(0, maximo)) {
    if (usado + ancho + SEPARACION > anchoDisponible) break

    usado += ancho + SEPARACION
    cantidad += 1
  }

  return cantidad
}

const clasePestana = (seleccionado) =>
  `inline-flex min-h-11 items-center whitespace-nowrap border-b-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario motion-reduce:transition-none ${seleccionado ? 'border-primario font-semibold text-primario' : 'border-transparent text-texto hover:text-primario'}`

// Navegación responsive del perfil.
// En desktop, las pestañas que no entran se agrupan en "Más".
// En mobile, las principales tienen scroll horizontal
// y las secundarias se agrupan en un menú desplegable.
export default function NavegacionPerfil({ proyectoId }) {
  const { pathname } = useLocation()
  const actual = pathname.replace(/\/+$/, '')
  const contenedor = useRef(null)
  const medidas = useRef([])
  const menu = useRef(null)
  const idMenu = useId()
  const [visibles, setVisibles] = useState(
    Math.min(pestanas.length, MAXIMO_PESTANAS_VISIBLES),
  )
  const [abierto, setAbierto] = useState(false)
  const fila = useRef(null)
  const botonMas = useRef(null)

  const [esMobile, setEsMobile] = useState(
    () => window.matchMedia(CONSULTA_MOBILE).matches,
  )

  const [hayMasContenido, setHayMasContenido] = useState(false)

  useEffect(() => {
    const media = window.matchMedia(CONSULTA_MOBILE)

    function alCambiarPantalla(evento) {
      setEsMobile(evento.matches)
      setAbierto(false)
    }

    media.addEventListener('change', alCambiarPantalla)

    return () => {
      media.removeEventListener('change', alCambiarPantalla)
    }
  }, [])

  // Se miden las pestañas (en una fila invisible) y se recalcula cuando cambia el ancho
  useLayoutEffect(() => {
    const nav = contenedor.current
    if (!nav) return undefined
    const medir = () => {
      const anchos = medidas.current.map((elemento) => elemento?.offsetWidth ?? 0)
      setVisibles(calcularVisibles(nav.clientWidth, anchos))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observador = new ResizeObserver(medir)
    observador.observe(nav)
    return () => observador.disconnect()
  }, [])

  // El menú se cierra al elegir una pestaña, al tocar fuera o con Escape
  useEffect(() => {
    if (!abierto) return undefined
    const alTocarFuera = (evento) => {
      if (!menu.current?.contains(evento.target)) setAbierto(false)
    }
    const alTeclar = (evento) => {
      if (evento.key === 'Escape') {
        setAbierto(false)
        botonMas.current?.focus()
      }
    }
    document.addEventListener('mousedown', alTocarFuera)
    document.addEventListener('keydown', alTeclar)
    return () => {
      document.removeEventListener('mousedown', alTocarFuera)
      document.removeEventListener('keydown', alTeclar)
    }
  }, [abierto])

  const conDestino = pestanas.map((pestana) => {
    const destino = pestana.slug ? `/proyectos/${proyectoId}/${pestana.slug}` : `/proyectos/${proyectoId}`
    return { ...pestana, destino, seleccionado: actual === destino }
  })
  const cantidadVisible = esMobile
    ? PESTANAS_PRINCIPALES_MOBILE
    : Math.min(visibles, MAXIMO_PESTANAS_VISIBLES)
  const enFila = conDestino.slice(0, cantidadVisible)
  const enMenu = conDestino.slice(cantidadVisible)
  const marcadaEnMenu = enMenu.some(({ seleccionado }) => seleccionado)

  // Mantiene visible la pestaña activa al cambiar de sección en mobile.
  useEffect(() => {
    if (!esMobile) return

    const elemento = fila.current
    const activa = elemento?.querySelector('[aria-current="page"]')

    if (!elemento || !activa) return

    const limitesFila = elemento.getBoundingClientRect()
    const limitesActiva = activa.getBoundingClientRect()

    let desplazamiento = 0

    if (limitesActiva.left < limitesFila.left) {
      desplazamiento = limitesActiva.left - limitesFila.left
    } else if (limitesActiva.right > limitesFila.right) {
      desplazamiento = limitesActiva.right - limitesFila.right
    }

    if (desplazamiento !== 0) {
      const reducirMovimiento = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      elemento.scrollBy({
        left: desplazamiento,
        behavior: reducirMovimiento ? 'auto' : 'smooth',
      })
    }
  }, [actual, esMobile])

  //Controlar degradado de scroll en mobile: si hay más contenido, mostrar sombra en el borde derecho
  useEffect(() => {
    const elemento = fila.current

    if (!esMobile || !elemento) return undefined

    function actualizarDesplazamiento() {
      setHayMasContenido(
        elemento.scrollLeft + elemento.clientWidth <
          elemento.scrollWidth - 1,
      )
    }

    actualizarDesplazamiento()

    elemento.addEventListener('scroll', actualizarDesplazamiento)

    const observador =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(actualizarDesplazamiento)
        : null

    observador?.observe(elemento)

    return () => {
      elemento.removeEventListener('scroll', actualizarDesplazamiento)
      observador?.disconnect()
    }
  }, [esMobile])

  return (
    <nav ref={contenedor} aria-label="Espacios del perfil" className="relative border-b border-borde print:hidden">
      {/* Fila invisible solo para medir el ancho de cada pestaña */}
      <div aria-hidden="true" className="pointer-events-none invisible absolute left-0 top-0 h-0 w-0 overflow-hidden">
        <div className="flex w-max gap-6">
          {pestanas.map(({ titulo }, indice) => (
            <span
              key={titulo}
              ref={(elemento) => { medidas.current[indice] = elemento }}
              className="shrink-0 whitespace-nowrap border-b-2 border-transparent text-sm font-semibold"
            >
              {titulo}
            </span>
          ))}
        </div>
      </div>

      <div className="-mb-px flex min-w-0 items-stretch">
        <div className="relative min-w-0 md:contents">
         <ul
            ref={fila}
            className={`flex ${
              esMobile
                ? 'gap-4 overflow-x-auto overscroll-x-contain sin-barra-scroll'
                : 'gap-6'
            }`}
          >
            {enFila.map(({ titulo, destino, seleccionado }) => (
              <li key={titulo} className="shrink-0">
                <Link
                  to={destino}
                  aria-current={seleccionado ? 'page' : undefined}
                  className={clasePestana(seleccionado)}
                >
                  {titulo}
                </Link>
              </li>
            ))}

          </ul>

          {esMobile && hayMasContenido && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-linear-to-l from-crema to-transparent"
            />
          )}
        </div>

        {enMenu.length > 0 && (
          <div
            ref={menu}
            className={`relative shrink-0 ${
              esMobile
                ? 'border-l border-borde bg-crema'
                : 'ml-6'
            } ${abierto ? 'z-40' : ''}`}
          >
            <button
              ref={botonMas}
              type="button"
              onClick={() => setAbierto((estado) => !estado)}
              aria-label="Más"
              aria-expanded={abierto}
              aria-controls={abierto ? idMenu : undefined}
              className={`${clasePestana(marcadaEnMenu)} gap-1 ${
                esMobile
                  ? 'min-w-11 cursor-pointer justify-center px-3'
                  : ''
              }`}
            >
              {!esMobile && 'Más'}

              <CaretDown
                size={esMobile ? 20 : 14}
                weight="bold"
                aria-hidden="true"
                className={`transition-transform motion-reduce:transition-none ${
                  abierto ? 'rotate-180' : ''
                }`}
              />
            </button>
            {abierto && (
              <ul
                id={idMenu}
                aria-label="Más espacios del perfil"
                className={`absolute right-0 top-full mt-1 w-52 rounded-lg border border-borde p-1 shadow-md ${
                  esMobile
                    ? 'z-40 max-h-72 overflow-y-auto overscroll-contain bg-superficie'
                    : 'z-20 bg-crema'
                }`}
              >
                {enMenu.map(({ titulo, destino, seleccionado }) => (
                  <li key={titulo}>
                    <Link
                      to={destino}
                      onClick={() => setAbierto(false)}
                      aria-current={seleccionado ? 'page' : undefined}
                      className={`flex min-h-11 items-center rounded-md px-3 text-sm transition-colors hover:bg-superficie focus-visible:outline-2 focus-visible:outline-primario motion-reduce:transition-none ${seleccionado ? 'font-semibold text-primario' : 'text-texto'}`}
                    >
                      {titulo}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}
