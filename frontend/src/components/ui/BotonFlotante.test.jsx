import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BotonFlotante from './BotonFlotante.jsx'

function desplazarA(posicion) {
  act(() => {
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(posicion)
    fireEvent.scroll(window)
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('BotonFlotante', () => {
  it('muestra un único botón con su nombre accesible', () => {
    render(<BotonFlotante onClick={vi.fn()} />)

    expect(
      screen.getAllByRole('button', { name: 'Agregar aporte' }),
    ).toHaveLength(1)
  })

  it('ejecuta la acción al presionarlo', async () => {
    const alAgregar = vi.fn()

    render(<BotonFlotante onClick={alAgregar} />)

    await userEvent.click(
      screen.getByRole('button', { name: 'Agregar aporte' }),
    )

    expect(alAgregar).toHaveBeenCalledTimes(1)
  })

  it('permite personalizar el texto', () => {
    render(
      <BotonFlotante texto="Agregar nota" onClick={vi.fn()} />,
    )

    expect(
      screen.getByRole('button', { name: 'Agregar nota' }),
    ).toBeInTheDocument()
  })

  it('se contrae al bajar y se expande al subir', () => {
    desplazarA(0)

    render(<BotonFlotante onClick={vi.fn()} />)

    const texto = screen.getByText('Agregar aporte')

    expect(texto).toHaveClass('opacity-100')

    desplazarA(100)

    expect(texto).toHaveClass('opacity-0')

    desplazarA(50)

    expect(texto).toHaveClass('opacity-100')
  })

  it('ignora desplazamientos pequeños', () => {
    desplazarA(0)

    render(<BotonFlotante onClick={vi.fn()} />)

    desplazarA(5)

    expect(
      screen.getByText('Agregar aporte'),
    ).toHaveClass('opacity-100')
  })

  it('conserva su nombre accesible cuando está contraído', () => {
    desplazarA(0)

    render(<BotonFlotante onClick={vi.fn()} />)

    desplazarA(100)

    expect(
      screen.getByRole('button', { name: 'Agregar aporte' }),
    ).toBeInTheDocument()
  })
})
