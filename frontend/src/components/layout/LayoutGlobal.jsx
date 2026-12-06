import { Outlet } from 'react-router-dom'
import { useState } from 'react'
import useAuth from '../../hooks/useAuth.js'
import InicioSidebar from '../../features/inicio/InicioSidebar.jsx'
import BarraIconos from './BarraIconos.jsx'
import CabeceraMobile from './CabeceraMobile.jsx'

// Estructura compartida de las pantallas privadas.
export default function LayoutGlobal() {
  const { cerrarSesion } = useAuth()
  const [sidebarExpandido, setSidebarExpandido] = useState(true)
  const [sidebarEnTransicion, setSidebarEnTransicion] = useState(false)

  return (
    <div className="min-h-svh bg-fondo text-texto lg:flex">
      <InicioSidebar
        cerrarSesion={cerrarSesion}
        expandido={sidebarExpandido}
        alAlternar={() => setSidebarExpandido((anterior) => !anterior)}
        alCambiarTransicion={setSidebarEnTransicion}
        />

      <div className="min-w-0 flex-1 pb-20 lg:pb-0">
        <CabeceraMobile />

        <Outlet context={{ sidebarEnTransicion }} />
      </div>

      <BarraIconos />
    </div>
  )
}