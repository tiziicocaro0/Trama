
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import AuthContext from '../../auth/AuthContext.js'
import CabeceraPerfil from './CabeceraPerfil.jsx'

const proyecto = {
  id: 'p1',
  nombre: 'Tomás',
  fechaNacimiento: '2018-05-10',
  apodo: 'Tomi',
  escuela: 'Escuela de prueba',
  grado: '3°',
}

function abrir(vistaSimple = false) {
  render(
    <MemoryRouter initialEntries={['/proyectos/p1']}>
      <AuthContext.Provider
        value={{
          usuario: { id: 'u1', vistaSimple },
          estado: 'autenticado',
        }}
      >
        <CabeceraPerfil proyecto={proyecto} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('CabeceraPerfil', () => {
  it('los datos rápidos y el buscador comienzan cerrados', () => {
    abrir()

    expect(
      screen.getByRole('button', { name: 'Ver datos' }),
    ).toHaveAttribute('aria-expanded', 'false')

    expect(
      screen.getByRole('button', {
        name: 'Abrir el buscador del perfil',
      }),
    ).toHaveAttribute('aria-expanded', 'false')
  })

  it('al abrir el buscador se cierran los datos rápidos', async () => {
    abrir()

    await userEvent.click(
      screen.getByRole('button', { name: 'Ver datos' }),
    )

    expect(
      screen.getByRole('button', { name: 'Ocultar: Ver datos' }),
    ).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Abrir el buscador del perfil',
      }),
    )

    expect(
      screen.getByRole('button', { name: 'Ver datos' }),
    ).toHaveAttribute('aria-expanded', 'false')

    expect(
      screen.getByRole('button', { name: 'Buscar' }),
    ).toHaveAttribute('aria-expanded', 'true')
  })

  it('al abrir los datos rápidos se cierra el buscador', async () => {
    abrir()

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Abrir el buscador del perfil',
      }),
    )

    expect(
      screen.getByRole('button', { name: 'Buscar' }),
    ).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(
      screen.getByRole('button', { name: 'Ver datos' }),
    )

    expect(
      screen.getByRole('button', { name: 'Ocultar: Ver datos' }),
    ).toHaveAttribute('aria-expanded', 'true')

    expect(
      screen.getByRole('button', {
        name: 'Abrir el buscador del perfil',
      }),
    ).toHaveAttribute('aria-expanded', 'false')
  })

  it('en la vista simple conserva los datos rápidos sin mostrar el buscador', async () => {
    abrir(true)

    expect(
      screen.queryByRole('button', {
        name: 'Abrir el buscador del perfil',
      }),
    ).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Ver datos' }),
    )

    expect(
      screen.getByRole('button', { name: 'Ocultar: Ver datos' }),
    ).toHaveAttribute('aria-expanded', 'true')
  })
})
