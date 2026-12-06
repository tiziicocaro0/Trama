import { ArrowLeft } from '@phosphor-icons/react'
import { useCallback, useContext, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import AuthContext from '../../auth/AuthContext.js'
import { calcularEdad } from '../perfil.js'
import AvisoPlanGratuito from '../../plan/AvisoPlanGratuito.jsx'
import BuscadorPerfil from './BuscadorPerfil.jsx'
import DatosRapidosNino from './DatosRapidosNino.jsx'
import FotoNinoCabecera from './FotoNinoCabecera.jsx'
import NavegacionPerfil from './NavegacionPerfil.jsx'
import DesplegableHorizontal from '../../../components/ui/DesplegableHorizontal.jsx'

// Cabecera del perfil del niño: la dibuja PerfilLayout una sola vez para todas las
// secciones. Arriba, volver; después foto, nombre y edad, una línea divisoria, los datos
// básicos y la lupa a la derecha (en el celular la lupa va al lado del nombre y los datos
// abajo). Abajo de todo, las pestañas. Conocelo se abre desde Información general.
export default function CabeceraPerfil({ proyecto, seccion, puedeEditarFoto = false, onCambioFoto }) {
  const edad = calcularEdad(proyecto.fechaNacimiento)
  // El buscador y los datos rápidos no pueden estar abiertos al mismo tiempo.
  const [buscando, setBuscando] = useState(false)
  const [datosAbiertos, setDatosAbiertos] = useState(false)
  const { sidebarEnTransicion = false } = useOutletContext() ?? {}

  const alCambiarDatos = useCallback((abierto) => {
    setDatosAbiertos(abierto)

    if (abierto) {
      setBuscando(false)
    }
  }, [])

  const alCambiarBuscador = useCallback((abierto) => {
    setBuscando(abierto)

    if (abierto) {
      setDatosAbiertos(false)
    }
  }, [])

  // 7.0: en la vista simple no van las pestañas ni el buscador, solo los botones grandes
  const vistaSimple = Boolean(useContext(AuthContext)?.usuario?.vistaSimple)
  return (
    <header className="@container/perfil mb-6">
      <Link
        to={seccion ? `/proyectos/${proyecto.id}` : '/acompanamientos'}
        className="mb-2 inline-flex min-h-11 items-center gap-2 rounded-md text-sm text-secundario hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primario print:hidden"
      >
        <ArrowLeft size={18} aria-hidden="true" className="text-primario" />
        {seccion ? `Volver al perfil de ${proyecto.nombre}` : 'Volver a acompañamientos'}
      </Link>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 @3xl/perfil:flex-nowrap">

        {/* Foto, nombre y edad */}
        <div className="flex min-w-0 flex-1 items-center gap-4 @3xl/perfil:flex-none">
          <FotoNinoCabecera
            proyecto={proyecto}
            editable={puedeEditarFoto}
            onCambio={onCambioFoto}
          />

          <div className="min-w-0">
            <h1 className="break-words font-display text-h1 leading-tight text-secundario">
              {proyecto.nombre}
            </h1>

            <p className="text-sm text-texto-suave">
              {edad === null
                ? 'Edad no disponible'
                : `${edad} ${edad === 1 ? 'año' : 'años'}`}

              <span className="sr-only">
                {`. Perfil del niño${seccion ? `, ${seccion.titulo}` : ''}`}
              </span>
            </p>
          </div>
        </div>

        {/* Línea divisoria */}
        <div
          aria-hidden="true"
          className="hidden h-14 w-px shrink-0 bg-borde @3xl/perfil:block"
        />

        {/* Datos rápidos */}
        <div className="order-last min-w-0 max-w-full basis-full @3xl/perfil:order-none @3xl/perfil:basis-auto">
          <DesplegableHorizontal
            texto="Ver datos"
            abierto={datosAbiertos}
            alCambiar={alCambiarDatos}
            enTransicion={sidebarEnTransicion}
          >
            <DatosRapidosNino
              proyecto={proyecto}
              compacto={false}
            />
          </DesplegableHorizontal>
        </div>

        {/* Buscador */}
        {!vistaSimple && (
          <div
            className={`ml-auto flex min-w-0 shrink-0 justify-end
              @3xl/perfil:ml-0 @3xl/perfil:order-last
              ${buscando ? 'basis-full sm:basis-auto' : ''}`}
          >
            <BuscadorPerfil
              key={proyecto.id}
              proyectoId={proyecto.id}
              abierto={buscando}
              alCambiar={alCambiarBuscador}
            />
          </div>
        )}
      </div>
      {!vistaSimple && <NavegacionPerfil proyectoId={proyecto.id} />}
      {proyecto.soloLecturaPorPlan === true && (
        <div className="mt-5 print:hidden">
          <AvisoPlanGratuito />
        </div>
      )}
    </header>
  )
}
