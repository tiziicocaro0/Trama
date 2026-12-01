
import {
  ArrowsDownUp,
  Briefcase,
  Eye,
  MagnifyingGlass,
  SlidersHorizontal,
  X,
} from '@phosphor-icons/react'
import { useId, useRef, useState } from 'react'
import { AREAS_PROFESIONALES } from '../../features/perfil/especialidades.js'
import MenuFiltro from './MenuFiltro.jsx'

const VISIBILIDADES = [
  ['', 'Todas'],
  ['TODOS', 'Toda la red'],
  ['PROFESIONALES', 'Solo equipo profesional'],
  ['SOLO_TUTORES', 'Solo tutores'],
  ['SOLO_SALUD', 'Salud y tutores'],
  ['SOLO_EDUCACION', 'Educación y tutores'],
]

const ORDENES = [
  ['recientes', 'Más recientes'],
  ['antiguos', 'Más antiguos'],
]

export default function BarraFiltrosAportes({
  busqueda,
  setBusqueda,
  especialidad,
  setEspecialidad,
  visibilidad,
  setVisibilidad,
  orden,
  setOrden,
  soloMios,
  setSoloMios,
  placeholder = 'Buscar aportes…',
  ariaBusqueda,
  selectorCategoria,
  extra,
  extraActivo = false,
  etiquetaExtra = 'Filtro adicional',
  alLimpiarExtra,
}) {
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)
  const idFiltros = useId()
  const botonFiltros = useRef(null)

  const hayFiltrosActivos = Boolean(
    especialidad ||
    visibilidad ||
    orden !== 'recientes' ||
    soloMios ||
    extraActivo
  )

  function cerrarFiltros() {
    setFiltrosAbiertos(false)
    botonFiltros.current?.focus()
  }

  function limpiarFiltros() {
    setEspecialidad('')
    setVisibilidad('')
    setOrden('recientes')
    setSoloMios(false)
    alLimpiarExtra?.()
  }

  return (
    <div className="relative flex min-w-0 flex-wrap items-center gap-2 md:gap-3">

      {/* Buscador */}
      <label className="relative block min-w-0 basis-full md:min-w-40 md:flex-1 md:basis-auto">
        <span className="sr-only">
          {ariaBusqueda ?? placeholder}
        </span>

        <MagnifyingGlass
          size={20}
          aria-hidden="true"
          className="absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave"
        />

        <input
          type="search"
          aria-label={ariaBusqueda ?? placeholder}
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder={placeholder}
          className="min-h-11 w-full rounded-md border border-borde bg-superficie py-2 pl-10 pr-4 text-sm text-texto focus-visible:outline-2 focus-visible:outline-primario"
        />
      </label>

      {/* Selector de categorías */}
      {selectorCategoria && (
        <div className="min-w-0 max-w-full flex-1 md:flex-none">
          {selectorCategoria}
        </div>
      )}

      {/* Botón de filtros secundarios: solo celular */}
      <button
        ref={botonFiltros}
        type="button"
        aria-expanded={filtrosAbiertos}
        aria-controls={idFiltros}
        onClick={() => setFiltrosAbiertos((actual) => !actual)}
        className={`relative inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primario motion-reduce:transition-none md:hidden ${
          filtrosAbiertos || hayFiltrosActivos
            ? 'border-primario bg-decoracion text-primario'
            : 'border-borde bg-superficie text-secundario hover:bg-decoracion'
        }`}
      >
        <SlidersHorizontal size={18} aria-hidden="true" />
        Filtros
      </button>

      {/* Controles compartidos entre computadora y celular */}
      <div
        id={idFiltros}
        className={`absolute left-0 top-full z-40 mt-2 w-full min-w-0 flex-col items-stretch gap-3 rounded-lg border border-borde bg-superficie p-4 shadow-md md:static md:z-auto md:ml-auto md:mt-0 md:flex md:w-auto md:max-w-full md:basis-auto md:flex-row md:flex-wrap md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0 md:shadow-none ${
          filtrosAbiertos ? 'flex' : 'hidden'
        }`}
      >
        <div className="flex items-center justify-between md:hidden">
          <p className="font-semibold text-secundario">
            Filtrar aportes
          </p>

          <button
            type="button"
            aria-label="Cerrar filtros"
            onClick={cerrarFiltros}
            className="inline-flex size-11 items-center justify-center rounded-md text-texto-suave hover:bg-decoracion focus-visible:outline-2 focus-visible:outline-primario"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Especialidad */}
        <MenuFiltro
          etiqueta="Especialidad"
          Icono={Briefcase}
          valor={especialidad}
          opciones={AREAS_PROFESIONALES}
          onCambiar={setEspecialidad}
          expandidoEnMobile
        />

        {/* Visibilidad */}
        <MenuFiltro
          etiqueta="Visibilidad"
          Icono={Eye}
          valor={visibilidad}
          opciones={VISIBILIDADES}
          onCambiar={setVisibilidad}
          expandidoEnMobile
        />

        {/* Orden */}
        <MenuFiltro
          etiqueta="Ordenar por fecha"
          Icono={ArrowsDownUp}
          valor={orden}
          valorInicial="recientes"
          opciones={ORDENES}
          onCambiar={setOrden}
          expandidoEnMobile
        />

        {/* Filtros específicos de cada sección */}
        {extra && (
          <div className="flex items-center justify-between gap-3 md:contents">
            <span className="text-sm text-texto md:hidden">
              {etiquetaExtra}
            </span>
            {extra}
          </div>
        )}

        {/* Solo mis aportes */}  
        <button
          type="button"
          role="switch"
          aria-label="Solo mis aportes"
          aria-checked={soloMios}
          onClick={() => setSoloMios(!soloMios)}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-borde px-3 text-sm transition-colors hover:bg-decoracion focus-visible:outline-2 focus-visible:outline-primario motion-reduce:transition-none md:w-auto md:shrink-0 md:justify-start md:rounded-none md:border-0 md:border-l md:px-0 md:pl-3 md:hover:bg-transparent"
        >
          <span className="md:order-last">
            Solo mis aportes
          </span>

          <span
            aria-hidden="true"
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors motion-reduce:transition-none ${
              soloMios
                ? 'border-secundario bg-secundario'
                : 'border-texto-suave bg-decoracion'
            }`}
          >
            <span
              className={`size-5 rounded-full bg-superficie transition-transform motion-reduce:transition-none ${
                soloMios ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
        </button>


        {/* Acciones del panel móvil */}
        <div className="flex items-center gap-2 border-t border-borde pt-3 md:hidden">
          <button
            type="button"
            onClick={limpiarFiltros}
            className="min-h-11 flex-1 rounded-md px-3 text-sm font-medium text-secundario hover:bg-decoracion focus-visible:outline-2 focus-visible:outline-primario"
          >
            Limpiar filtros
          </button>

          <button
            type="button"
            onClick={cerrarFiltros}
            className="min-h-11 flex-1 rounded-md bg-primario px-3 text-sm font-semibold text-superficie hover:bg-primario/90 focus-visible:outline-2 focus-visible:outline-primario"
          >
            Ver aportes
          </button>
        </div>
      </div>
    </div>
  )
}
