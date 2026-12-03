
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import DesplegableHorizontal from './DesplegableHorizontal'

describe('DesplegableHorizontal', () => {
  it('comienza cerrado y oculta el contenido', () => {
    render(
      <DesplegableHorizontal texto="Datos rápidos">
        <button>Ver datos</button>
      </DesplegableHorizontal>,
    )

    const boton = screen.getByRole('button', { name: 'Datos rápidos' })
    const contenido = document.getElementById(
      boton.getAttribute('aria-controls'),
    )

    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(contenido).toHaveAttribute('aria-hidden', 'true')
    expect(contenido).toHaveAttribute('inert')
  })

  it('abre el contenido al pulsar el botón', async () => {
    render(
      <DesplegableHorizontal texto="Datos rápidos">
        <button>Ver datos</button>
      </DesplegableHorizontal>,
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Datos rápidos' }),
    )

    const boton = screen.getByRole('button', {
      name: 'Ocultar: Datos rápidos',
    })
    const contenido = document.getElementById(
      boton.getAttribute('aria-controls'),
    )

    expect(boton).toHaveAttribute('aria-expanded', 'true')
    expect(contenido).toHaveAttribute('aria-hidden', 'false')
    expect(contenido).not.toHaveAttribute('inert')
    expect(
      screen.getByRole('button', { name: 'Ver datos' }),
    ).toBeInTheDocument()
  })

  it('vuelve a cerrar el contenido al pulsar el botón', async () => {
    render(
      <DesplegableHorizontal texto="Datos rápidos">
        <p>Información del niño</p>
      </DesplegableHorizontal>,
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Datos rápidos' }),
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Ocultar: Datos rápidos' }),
    )

    expect(
      screen.getByRole('button', { name: 'Datos rápidos' }),
    ).toHaveAttribute('aria-expanded', 'false')
  })

  it('se cierra con Escape y devuelve el foco al botón', async () => {
    render(
      <DesplegableHorizontal texto="Datos rápidos">
        <button>Ver datos</button>
      </DesplegableHorizontal>,
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Datos rápidos' }),
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Ver datos' }),
    )

    await userEvent.keyboard('{Escape}')

    const boton = screen.getByRole('button', {
      name: 'Datos rápidos',
    })

    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(boton).toHaveFocus()
  })

  it('avisa al componente padre cuando se abre o se cierra', async () => {
    const alCambiar = vi.fn()

    render(
      <DesplegableHorizontal
        texto="Datos rápidos"
        alCambiar={alCambiar}
      >
        <p>Información del niño</p>
      </DesplegableHorizontal>,
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Datos rápidos' }),
    )

    expect(alCambiar).toHaveBeenNthCalledWith(1, true)

    await userEvent.click(
      screen.getByRole('button', { name: 'Ocultar: Datos rápidos' }),
    )

    expect(alCambiar).toHaveBeenNthCalledWith(2, false)
    expect(alCambiar).toHaveBeenCalledTimes(2)
  })

  it('respeta el estado recibido desde el componente padre', () => {
    const { rerender } = render(
      <DesplegableHorizontal texto="Datos rápidos" abierto={false}>
        <p>Información del niño</p>
      </DesplegableHorizontal>,
    )

    expect(
      screen.getByRole('button', { name: 'Datos rápidos' }),
    ).toHaveAttribute('aria-expanded', 'false')

    rerender(
      <DesplegableHorizontal texto="Datos rápidos" abierto={true}>
        <p>Información del niño</p>
      </DesplegableHorizontal>,
    )

    expect(
      screen.getByRole('button', { name: 'Ocultar: Datos rápidos' }),
    ).toHaveAttribute('aria-expanded', 'true')
  })

  it('en modo controlado solicita el cambio sin modificar el estado por su cuenta', async () => {
    const alCambiar = vi.fn()

    render(
      <DesplegableHorizontal
        texto="Datos rápidos"
        abierto={false}
        alCambiar={alCambiar}
      >
        <p>Información del niño</p>
      </DesplegableHorizontal>,
    )

    const boton = screen.getByRole('button', {
      name: 'Datos rápidos',
    })

    await userEvent.click(boton)

    expect(alCambiar).toHaveBeenCalledWith(true)
    expect(boton).toHaveAttribute('aria-expanded', 'false')
  })
})
