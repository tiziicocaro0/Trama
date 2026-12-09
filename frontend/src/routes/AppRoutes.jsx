import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import BienvenidaPage from '../features/bienvenida/BienvenidaPage.jsx'
import PaginaTemporal from '../features/auth/PaginaTemporal.jsx'
import RegistroPage from '../features/auth/registro/RegistroPage.jsx'
import LoginPage from '../features/auth/login/LoginPage.jsx'
import RecuperarPage from '../features/auth/recuperar/RecuperarPage.jsx'
import InicioPage from '../features/inicio/InicioPage.jsx'
import Acceso from './Acceso.jsx'
import PerfilPage from '../features/perfil/PerfilPage.jsx'
import { seccionesPerfil } from '../features/perfil/perfil.js'
import PerfilLayout from '../features/perfil/PerfilLayout.jsx'
import AcompanamientosPage from '../features/acompanamientos/AcompanamientosPage.jsx'
import PanelPage from '../features/panel/PanelPage.jsx'
import NuevoAcompanamientoPage from '../features/acompanamientos/NuevoAcompanamientoPage.jsx'
import MiPerfilPage from '../features/cuenta/MiPerfilPage.jsx'
import RedPage from '../features/perfil/RedPage.jsx'
import DatosPersonalesPage from '../features/perfil/DatosPersonalesPage.jsx'
import BusquedaPage from '../features/perfil/BusquedaPage.jsx'
import RecursosPage from '../features/perfil/RecursosPage.jsx'
import ConoceloPage from '../features/perfil/ConoceloPage.jsx'
import BitacoraPage from '../features/bitacora/BitacoraPage.jsx'
import EnCasaPage from '../features/perfil/EnCasaPage.jsx'
import { PortadaSegunVista } from '../features/perfil/PortadaSimple.jsx'
import CalendarioPage from '../features/calendario/CalendarioPage.jsx'
import VistaDiaPage from '../features/calendario/VistaDiaPage.jsx'
import PlanPage from '../features/plan/PlanPage.jsx'
import ResultadoPagoPage from '../features/pagos/ResultadoPagoPage.jsx'
import PreferenciasNotificacionesPage from '../features/notificaciones/PreferenciasNotificacionesPage.jsx'
import InstitucionPage from '../features/institucion/InstitucionPage.jsx'
import AceptarInvitacionPage from '../features/invitaciones/AceptarInvitacionPage.jsx'
import VerificarEmailPage from '../features/auth/verificar/VerificarEmailPage.jsx'
import LayoutGlobal from '../components/layout/LayoutGlobal.jsx'
import { Componentes } from '../pages/Componentes.jsx'

const titles = {
  '/': 'Bienvenida',
  '/login': 'Iniciar sesión',
  '/recuperar': 'Recuperar contraseña',
  '/registro': 'Crear cuenta',
  '/verificar-email': 'Activar cuenta',
  '/inicio': 'Inicio',
  '/acompanamientos': 'Acompañamientos',
  '/panel': 'Panel de profesionales',
  '/acompanamientos/nuevo': 'Nuevo acompañamiento',
  '/calendario': 'Calendario',
  '/perfil': 'Mi perfil',
  '/cuenta/plan': 'Mi plan',
  '/cuenta/notificaciones': 'Notificaciones',
  '/institucion': 'Institución',
  '/pagos/aprobado': 'Pago aprobado',
  '/pagos/rechazado': 'Pago rechazado',
  '/pagos/pendiente': 'Pago pendiente',
  '/componentes': 'Componentes',
}

export default function AppRoutes() {
  const { pathname } = useLocation()

  useEffect(() => {
    const perfil = /^\/proyectos\/[^/]+(?:\/([^/]+))?\/?$/.exec(pathname)
    const seccion = seccionesPerfil.find((item) => item.slug === perfil?.[1])
    const espaciosPerfil = {
      conocelo: 'Conocelo en 5 minutos',
      red: 'Red',
      miembros: 'Red',
      'datos-personales': 'Datos personales',
      recursos: 'Recursos',
      buscar: 'Buscar en el perfil',
      notas: 'Notas',
      'en-casa': 'En casa',
      bitacora: 'Bitácora',
      calendario: 'Calendario',
      hoy: 'Mostrarle el día',
    }
    const espacio = Object.hasOwn(espaciosPerfil, perfil?.[1])
      ? espaciosPerfil[perfil[1]]
      : null
    const tituloPerfil =
      perfil && (!perfil[1] || seccion || espacio)
        ? (espacio ?? seccion?.titulo ?? 'Perfil del niño')
        : null
    const invitacion = pathname.startsWith('/invitaciones/') ? 'Invitación' : null
    document.title = `TRAMA · ${titles[pathname] ?? tituloPerfil ?? invitacion ?? 'Página no encontrada'}`
    // El foco va al contenido (lectores de pantalla) sin mover la página
    document.querySelector('main')?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Acceso>
            <BienvenidaPage />
          </Acceso>
        }
      />
      <Route
        path="/login"
        element={
          <Acceso>
            <LoginPage />
          </Acceso>
        }
      />
      <Route
        path="/registro"
        element={
          <Acceso>
            <RegistroPage />
          </Acceso>
        }
      />
      <Route
        path="/verificar-email"
        element={
          <Acceso>
            <VerificarEmailPage />
          </Acceso>
        }
      />
      <Route
        path="/recuperar"
        element={
          <Acceso>
            <RecuperarPage />
          </Acceso>
        }
      />
      <Route
        path="/invitaciones/:token"
        element={
          <Acceso abierto>
            <AceptarInvitacionPage />
          </Acceso>
        }
      />
      {/* Pantallas privadas con navegación global compartida */}
      <Route
        element={
          <Acceso privado>
            <LayoutGlobal />
          </Acceso>
        }
      >
        <Route path="/inicio" element={<InicioPage />} />
        <Route path="/acompanamientos" element={<AcompanamientosPage />} />
        <Route path="/panel" element={<PanelPage />} />
        <Route path="/acompanamientos/nuevo" element={<NuevoAcompanamientoPage />} />
        <Route path="/cuenta/plan" element={<PlanPage />} />
        <Route path="/perfil" element={<MiPerfilPage />} />
        <Route path="/cuenta/notificaciones" element={<PreferenciasNotificacionesPage />} />
        <Route path="/institucion" element={<InstitucionPage />} />
        <Route path="/pagos/aprobado" element={<ResultadoPagoPage resultadoRuta="aprobado" />} />
        <Route path="/pagos/rechazado" element={<ResultadoPagoPage resultadoRuta="rechazado" />} />
        <Route path="/pagos/pendiente" element={<ResultadoPagoPage resultadoRuta="pendiente" />} />

        {/* Perfil del niño: conserva su cabecera y sus secciones */}
        <Route path="/proyectos/:id" element={<PerfilLayout />}>
          <Route index element={<PortadaSegunVista />} />
          <Route path="conocelo" element={<ConoceloPage />} />
          <Route path="red" element={<RedPage />} />
          <Route path="datos-personales" element={<DatosPersonalesPage />} />
          <Route path="recursos" element={<RecursosPage />} />
          <Route path="buscar" element={<BusquedaPage />} />
          <Route path="bitacora" element={<BitacoraPage />} />
          <Route path="en-casa" element={<EnCasaPage />} />
          <Route path="calendario" element={<CalendarioPage />} />
          <Route path=":seccion" element={<PerfilPage />} />
        </Route>
      </Route>
      {/* "Mostrarle el día" es a pantalla completa: sin cabecera ni barra */}
      <Route
        path="/proyectos/:id/hoy"
        element={
          <Acceso privado>
            <VistaDiaPage />
          </Acceso>
        }
      />
      {/* Mis proyectos (1.10) vive en /acompanamientos, como en el mockup */}
      <Route path="/proyectos" element={<Navigate to="/acompanamientos" replace />} />
      <Route
        path="/proyectos/nuevo"
        element={<Navigate to="/acompanamientos/nuevo" replace />}
      />
      {import.meta.env.DEV && <Route path="/componentes" element={<Componentes />} />}
      {/* Compatibilidad con la antigua ruta del calendario */}
      <Route
        path="/calendario"
        element={
          <Acceso privado>
            <Navigate to="/inicio?seccion=calendario" replace />
          </Acceso>
        }
      />
      <Route
        path="*"
        element={<PaginaTemporal title="Página no encontrada" />}
      />
    </Routes>
  )
}
