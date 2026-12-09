import { describe, expect, it } from 'vitest'
import { navegacionPara, obtenerSeccionActiva, navegacionMobilePara, obtenerSeccionActivaMobile, } from './navegacion.js'

const titulos = (usuario) => navegacionPara(usuario).map((item) => item.titulo)

describe('7.1: "Mi panel" en la navegación', () => {
  it('lo ve una cuenta profesional', () => {
    expect(titulos({ tipoCuenta: 'PROFESIONAL' })).toContain('Mi panel')
  })

  it('no lo ve una cuenta de familia', () => {
    const lista = titulos({ tipoCuenta: 'FAMILIA' })
    expect(lista).not.toContain('Mi panel')
    expect(lista).toContain('Acompañamientos')
  })

  it('sin sesión cargada tampoco aparece', () => {
    expect(titulos(null)).not.toContain('Mi panel')
  })
})

describe('Selección de la navegación global', () => {
  it.each([
    ['/inicio', '', 'inicio'],
    ['/acompanamientos', '', ''],
    ['/acompanamientos/nuevo', '', ''],
    ['/proyectos', '', ''],
    ['/proyectos/123', '', ''],
    ['/proyectos/123/fortalezas', '', ''],
    ['/proyectos/123/calendario', '', ''],
    ['/inicio', '?seccion=calendario', 'calendario'],
    ['/calendario', '', 'calendario'],
    ['/panel', '', 'panel'],
    ['/perfil', '', 'perfil'],
    ['/cuenta/notificaciones', '', 'perfil'],
    ['/cuenta/plan', '', 'plan'],
    ['/institucion', '', 'plan'],
    ['/pagos/aprobado', '', 'plan'],
    ['/pagos/rechazado', '', 'plan'],
    ['/pagos/pendiente', '', 'plan'],
    ['/perfil/', '', 'perfil'],
    ['/login', '', null],
    ['/ruta-desconocida', '', null],
  ])(
    'identifica la sección activa de %s con parámetros %s',
    (pathname, search, esperada) => {
      expect(
        obtenerSeccionActiva(pathname, search),
      ).toBe(esperada)
    },
  )
})

describe('Navegación global en mobile', () => {
  it('muestra cuatro opciones para una familia', () => {
    const items = navegacionMobilePara({
      tipoCuenta: 'FAMILIA',
    })

    expect(items.map((item) => item.titulo)).toEqual([
      'Inicio',
      'Acompañamientos',
      'Calendario',
      'Mi perfil',
    ])
  })

  it('muestra cinco opciones para un profesional', () => {
    const items = navegacionMobilePara({
      tipoCuenta: 'PROFESIONAL',
    })

    expect(items.map((item) => item.titulo)).toEqual([
      'Inicio',
      'Acompañamientos',
      'Mi panel',
      'Calendario',
      'Mi perfil',
    ])
  })

  it.each([
    '/perfil',
    '/cuenta/plan',
    '/cuenta/notificaciones',
    '/institucion',
    '/pagos/aprobado',
    '/pagos/rechazado',
    '/pagos/pendiente',
  ])('agrupa %s dentro de Mi perfil', (ruta) => {
    expect(obtenerSeccionActivaMobile(ruta)).toBe('perfil')
  })

  it('mantiene Acompañamientos activo dentro del perfil del niño', () => {
    expect(
      obtenerSeccionActivaMobile('/proyectos/123/fortalezas'),
    ).toBe('')
  })

  it('mantiene Calendario activo en la agenda global', () => {
    expect(
      obtenerSeccionActivaMobile(
        '/inicio',
        '?seccion=calendario',
      ),
    ).toBe('calendario')
  })
})
