import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import AuthContext from '../../features/auth/AuthContext.js'
import LayoutGlobal from './LayoutGlobal.jsx'

function abrir(tipoCuenta = 'PROFESIONAL', ruta = '/inicio') {
  const cerrarSesion = vi.fn()
  const usuario = { nombre: 'Nora', tipoCuenta }

  render(
    <MemoryRouter initialEntries={[ruta]}>
      <AuthContext.Provider value={{ usuario, cerrarSesion }}>
        <Routes>
          <Route element={<LayoutGlobal />}>
            <Route path="/inicio" element={<h1>Inicio</h1>} />
            <Route
              path="/acompanamientos"
              element={<h1>Acompañamientos</h1>}
            />
            <Route path="/perfil" element={<h1>Mi perfil</h1>} />
            <Route path="/panel" element={<h1>Mi panel</h1>} />
          </Route>
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )

  return { cerrarSesion }
}

describe('Navegación global de TRAMA', () => {
  it('renderiza una única navegación desktop y una mobile', () => {
    abrir()

    expect(
      screen.getAllByRole('navigation', {
        name: 'Navegación principal',
      }),
    ).toHaveLength(1)

    expect(
      screen.getAllByRole('navigation', {
        name: 'Navegación principal móvil',
      }),
    ).toHaveLength(1)
  })

  it('muestra cinco opciones mobile para profesionales', () => {
    abrir('PROFESIONAL')

    const nav = screen.getByRole('navigation', {
      name: 'Navegación principal móvil',
    })

    expect(within(nav).getAllByRole('link')).toHaveLength(5)
    expect(
      within(nav).getByRole('link', { name: 'Mi panel' }),
    ).toBeInTheDocument()
  })

  it('muestra cuatro opciones mobile para familias', () => {
    abrir('FAMILIA')

    const nav = screen.getByRole('navigation', {
      name: 'Navegación principal móvil',
    })

    expect(within(nav).getAllByRole('link')).toHaveLength(4)
    expect(
      within(nav).queryByRole('link', { name: 'Mi panel' }),
    ).not.toBeInTheDocument()
  })

  it('conserva la navegación al cambiar de pantalla', async () => {
    const user = userEvent.setup()
    abrir()

    const desktop = screen.getByRole('navigation', {
      name: 'Navegación principal',
    })

    const mobile = screen.getByRole('navigation', {
      name: 'Navegación principal móvil',
    })

    await user.click(
      within(mobile).getByRole('link', {
        name: 'Acompañamientos',
      }),
    )

    expect(
      screen.getByRole('heading', { name: 'Acompañamientos' }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('navigation', {
        name: 'Navegación principal',
      }),
    ).toBe(desktop)

    expect(
      screen.getByRole('navigation', {
        name: 'Navegación principal móvil',
      }),
    ).toBe(mobile)

    for (const nav of [desktop, mobile]) {
      expect(
        within(nav).getByRole('link', {
          name: 'Acompañamientos',
        }),
      ).toHaveAttribute('aria-current', 'page')

      expect(
        within(nav).getAllByRole('link', { current: 'page' }),
      ).toHaveLength(1)
    }
  })

  it('no muestra un menú hamburguesa', () => {
    abrir()

    expect(
      screen.queryByRole('button', { name: 'Abrir menú' }),
    ).not.toBeInTheDocument()
  })

  it('permite cerrar sesión desde el menú lateral', async () => {
    const user = userEvent.setup()
    const { cerrarSesion } = abrir()

    await user.click(
      screen.getByRole('button', { name: 'Cerrar sesión' }),
    )

    expect(cerrarSesion).toHaveBeenCalledTimes(1)
    expect(cerrarSesion).toHaveBeenCalledWith()
  })

  it('permite contraer y volver a expandir el sidebar', async () => {
    const user = userEvent.setup()
    abrir()

    const boton = screen.getByRole('button', {
        name: 'Contraer menú',
    })

    expect(boton).toHaveAttribute('aria-expanded', 'true')

    await user.click(boton)

    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(boton).toHaveAccessibleName('Expandir menú')

    await user.click(boton)

    expect(boton).toHaveAttribute('aria-expanded', 'true')
    expect(boton).toHaveAccessibleName('Contraer menú')
    })

    it('conserva el sidebar contraído al navegar entre pantallas', async () => {
    const user = userEvent.setup()
    abrir()

    await user.click(
        screen.getByRole('button', { name: 'Contraer menú' }),
    )

    const nav = screen.getByRole('navigation', {
        name: 'Navegación principal',
    })

    await user.click(
        within(nav).getByRole('link', {
        name: 'Acompañamientos',
        }),
    )

    expect(
        screen.getByRole('heading', {
        name: 'Acompañamientos',
        }),
    ).toBeInTheDocument()

    expect(
        screen.getByRole('button', { name: 'Expandir menú' }),
    ).toHaveAttribute('aria-expanded', 'false')
    })
})