import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NavegacionPerfil from './NavegacionPerfil.jsx'

const proyectoId = 'proyecto-ficticio'
const ruta = `/proyectos/${proyectoId}`

function abrir(seccion = '') {
  return render(
    <MemoryRouter
      initialEntries={[seccion ? `${ruta}/${seccion}` : ruta]}
    >
      <NavegacionPerfil proyectoId={proyectoId} />
    </MemoryRouter>,
  )
}

describe('NavegacionPerfil en mobile', () => {
  beforeEach(() => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      matches: query === '(max-width: 47.999rem)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra las ocho pestañas principales en la fila desplazable', () => {
    abrir()

    const nav = screen.getByRole('navigation', {
      name: 'Espacios del perfil',
    })

    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Información general',
      'Fortalezas',
      'Intereses',
      'Comunicación',
      'Perfil sensorial',
      'Estrategias',
      'Rutinas',
      'Si se desregula',
    ])

    expect(within(nav).getByRole('list')).toHaveClass(
      'overflow-x-auto',
    )
  })

  it('agrupa solamente las seis secciones secundarias en Más', async () => {
    abrir()

    await userEvent.click(
      screen.getByRole('button', { name: 'Más' }),
    )

    const menu = screen.getByRole('list', {
      name: 'Más espacios del perfil',
    })

    expect(
      within(menu)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Notas',
      'Bitácora',
      'En casa',
      'Red',
      'Datos personales',
      'Recursos',
    ])
  })

  it('cierra el menú al seleccionar una sección secundaria', async () => {
    abrir()

    const boton = screen.getByRole('button', { name: 'Más' })

    await userEvent.click(boton)
    await userEvent.click(
      screen.getByRole('link', { name: 'Notas', exact: true }),
    )

    expect(boton).toHaveAttribute('aria-expanded', 'false')

    expect(
      screen.queryByRole('list', {
        name: 'Más espacios del perfil',
      }),
    ).not.toBeInTheDocument()

    await userEvent.click(boton)

    expect(
      screen.getByRole('link', {
        name: 'Notas',
        current: 'page',
      }),
    ).toBeInTheDocument()
  })

  it('cierra el menú con Escape y devuelve el foco al botón', async () => {
    abrir()

    const boton = screen.getByRole('button', { name: 'Más' })

    await userEvent.click(boton)
    await userEvent.tab()
    await userEvent.keyboard('{Escape}')

    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(boton).toHaveFocus()
  })

  it('identifica la pestaña activa al acceder directamente a una sección', () => {
    abrir('estrategias')

    expect(
      screen.getByRole('link', {
        name: 'Estrategias',
        current: 'page',
      }),
    ).toBeInTheDocument()
  })
})