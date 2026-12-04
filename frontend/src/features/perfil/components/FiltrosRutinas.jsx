import { SquaresFour} from '@phosphor-icons/react'
import { CATEGORIAS_RUTINA, ICONOS_RUTINA, TONOS_RUTINA, claveCategoriaRutina, etiquetaCategoriaRutina } from '../camposAporte.js'
import { leerDatosAporte } from '../perfil.js'
import BarraFiltrosAportes from '../../../components/ui/BarraFiltrosAportes.jsx'
import MenuFiltro from '../../../components/ui/MenuFiltro.jsx'
import BotonFlotante from '../../../components/ui/BotonFlotante.jsx'


export default function FiltrosRutinas({ busqueda, setBusqueda, categoria, setCategoria, especialidad, setEspecialidad, visibilidad, setVisibilidad, orden, setOrden, soloMios, setSoloMios, alAgregar, puedeCrear, aportes = [] }) {
  const categoriasPersonalizadas = [...new Map(aportes.flatMap((aporte) => {
    const datos = leerDatosAporte(aporte.datos)
    if (datos.categoria !== 'PERSONALIZADA' || !datos.categoriaNombre?.trim()) return []
    return [[claveCategoriaRutina(datos), { valor: claveCategoriaRutina(datos), etiqueta: etiquetaCategoriaRutina(datos) }]]
  })).values()]
  const opcionesCategorias = [
    ['', 'Todas'],
    ...CATEGORIAS_RUTINA,
    ...categoriasPersonalizadas.map(({ valor, etiqueta }) => [
      valor,
      etiqueta,
    ]),
  ]

  const iconosCategorias = {
    ...ICONOS_RUTINA,
    ...Object.fromEntries(
      categoriasPersonalizadas.map(({ valor }) => [
        valor,
        SquaresFour,
      ]),
    ),
  }
  return (
  <section aria-label="Buscar y filtrar rutinas" className="mb-5 space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex w-full items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-h1 text-secundario">
            Rutinas
          </h1>

          <p className="max-w-2xl text-texto-suave">
            Actividades de la vida diaria que forman parte de la rutina y favorecen su autonomía, participación y bienestar.
          </p>
        </div>

        {puedeCrear && (
          <BotonFlotante
            texto="Agregar aporte"
            onClick={alAgregar}
          />
        )}
      </div>
    </div>
    <BarraFiltrosAportes
      busqueda={busqueda}
      setBusqueda={setBusqueda}
      especialidad={especialidad}
      setEspecialidad={setEspecialidad}
      visibilidad={visibilidad}
      setVisibilidad={setVisibilidad}
      orden={orden}
      setOrden={setOrden}
      soloMios={soloMios}
      setSoloMios={setSoloMios}
      placeholder="Buscar en rutinas…"
      ariaBusqueda="Buscar en rutinas"
      selectorCategoria={
        <MenuFiltro
          etiqueta="Categoría"
          Icono={SquaresFour}
          valor={categoria}
          opciones={opcionesCategorias}
          onCambiar={setCategoria}
          mostrarEtiqueta
          iconos={iconosCategorias}
          tonos={TONOS_RUTINA}
          alAgregar={puedeCrear ? alAgregar : undefined}
        />
      }
    />
  </section>
)}
