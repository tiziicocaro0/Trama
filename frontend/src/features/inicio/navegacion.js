import { CalendarBlank, CreditCard, SquaresFour, User, Users, House, } from '@phosphor-icons/react'

// Secciones de la navegación principal: las usan el menú lateral de Inicio
// y la barra de íconos de las pantallas de cada niño.
export const navegacion = [
  { id: 'inicio', titulo: 'Inicio', icon: House, to: '/inicio' },
  { id: '', titulo: 'Acompañamientos', icon: Users, to: '/acompanamientos' },
  // 7.1: solo las cuentas profesionales ven el panel
  { id: 'panel', titulo: 'Mi panel', icon: SquaresFour, to: '/panel', soloProfesionales: true },
  { id: 'calendario', titulo: 'Calendario', icon: CalendarBlank, to: '/inicio?seccion=calendario' },
  { id: 'perfil', titulo: 'Mi perfil', icon: User, to: '/perfil' },
  // 9.1: página propia (no es una sección de Inicio)
  { id: 'plan', titulo: 'Mi plan', icon: CreditCard, to: '/cuenta/plan' },
]

// Las secciones que ve este usuario
export function navegacionPara(usuario) {
  const esProfesional = usuario?.tipoCuenta === 'PROFESIONAL'
  return navegacion.filter((item) => !item.soloProfesionales || esProfesional)
}

// Identifica la sección de navegación global según la ruta actual.
export function obtenerSeccionActiva(pathname, search = '') {
  const ruta = pathname.replace(/\/+$/, '')
  const params = new URLSearchParams(search)

  if (
    ruta === '/calendario' ||
    (ruta === '/inicio' && params.get('seccion') === 'calendario')
  ) {
    return 'calendario'
  }

  if (ruta === '/inicio') {
    return 'inicio'
  }

  if (
    ruta === '/acompanamientos' ||
    ruta.startsWith('/acompanamientos/') ||
    ruta === '/proyectos' ||
    ruta.startsWith('/proyectos/')
  ) {
    return ''
  }

  if (ruta === '/panel') {
    return 'panel'
  }

  if (
    ruta === '/perfil' ||
    ruta === '/cuenta/notificaciones'
  ) {
    return 'perfil'
  }

  if (
    ruta === '/cuenta/plan' ||
    ruta === '/institucion' ||
    ruta.startsWith('/pagos/')
  ) {
    return 'plan'
  }

  return null
}

// Opciones principales de la barra inferior en mobile.
export function navegacionMobilePara(usuario) {
  return navegacionPara(usuario).filter(
    (item) => item.id !== 'plan',
  )
}

// Las opciones de cuenta pertenecen a Mi perfil en mobile.
export function obtenerSeccionActivaMobile(pathname, search = '') {
  const seccion = obtenerSeccionActiva(pathname, search)

  return seccion === 'plan' ? 'perfil' : seccion
}
