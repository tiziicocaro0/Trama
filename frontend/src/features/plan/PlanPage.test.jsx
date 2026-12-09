import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AppRoutes from '../../routes/AppRoutes.jsx'
import AuthContext from '../auth/AuthContext.js'
import cliente from '../../api/cliente.js'
import { limpiarUltimoPago, obtenerUltimoPago } from '../../api/pagos.js'
import { navegarACheckout } from '../pagos/navegarCheckout.js'

vi.mock('../../api/cliente.js', () => ({
  default: {
    defaults: { baseURL: '/api' },
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('../pagos/navegarCheckout.js', () => ({
  navegarACheckout: vi.fn(),
}))

const planes = [
  { periodo: 'MENSUAL', meses: 1, precioArs: 4500 },
  { periodo: 'SEMESTRAL', meses: 6, precioArs: 24000 },
]
const gratuito = {
  esProfesional: true,
  esResponsable: false,
  institucion: null,
  plan: 'GRATUITO',
  desde: null,
  hasta: null,
  proyectosGratuitos: 2,
  planes,
}
const mensual = { ...gratuito, plan: 'MENSUAL', desde: '2026-10-30', hasta: '2026-11-30' }
const preferencia = {
  pagoId: '22222222-2222-2222-2222-222222222222',
  preferenciaId: 'pref-mp-1',
  initPoint: 'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-mp-1',
  sandboxInitPoint: 'https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-mp-1',
  importe: 4500,
  moneda: 'ARS',
}
const sesion = { usuario: { nombre: 'Docente' }, estado: 'autenticado', cerrarSesion: vi.fn() }

function abrir() {
  return render(
    <MemoryRouter initialEntries={['/cuenta/plan']}>
      <AuthContext.Provider value={sesion}>
        <AppRoutes />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  limpiarUltimoPago()
})

describe('9.1 y 11.1: Mi plan y pago con Mercado Pago', () => {
  it('muestra al profesional su plan gratuito y los precios de la API', async () => {
    cliente.get.mockResolvedValue({ data: gratuito })
    abrir()
    expect(await screen.findByRole('heading', { name: 'Plan gratuito' })).toBeVisible()
    expect(screen.getByText(/Podés editar en tus 2 primeros niños/)).toBeVisible()
    expect(screen.getByText(/4\.500/)).toBeVisible()
    expect(screen.getByText(/24\.000/)).toBeVisible()
    expect(screen.getByText('por 6 meses')).toBeVisible()
  })

  it('a una familia no le muestra precios ni pagos', async () => {
    cliente.get.mockResolvedValue({ data: { ...gratuito, esProfesional: false } })
    abrir()
    expect(await screen.findByText('Trama es gratis para las familias, siempre.')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Pagar cuota' })).not.toBeInTheDocument()
    expect(screen.queryByText(/4\.500/)).not.toBeInTheDocument()
  })

  it('pagar una suscripción crea la preferencia de Mercado Pago y redirige a Checkout Pro', async () => {
    const user = userEvent.setup()
    cliente.get.mockResolvedValue({ data: gratuito })
    cliente.post.mockResolvedValue({ data: preferencia })
    abrir()
    const botones = await screen.findAllByRole('button', { name: 'Pagar cuota' })
    await user.click(botones[0])

    const pago = screen.getByRole('dialog', { name: 'Pagar con Mercado Pago' })
    expect(within(pago).getByText(/TRAMA nunca guarda datos de tu tarjeta/)).toBeVisible()
    expect(within(pago).getByText('Suscripción mensual')).toBeVisible()
    await user.click(within(pago).getByRole('button', { name: 'Pagar con Mercado Pago' }))

    expect(cliente.post).toHaveBeenCalledWith('/pagos/preferencia', { periodo: 'MENSUAL' })
    expect(navegarACheckout).toHaveBeenCalledWith(preferencia.sandboxInitPoint)
    expect(obtenerUltimoPago()).toEqual({
      pagoId: preferencia.pagoId,
      origen: 'plan',
      concepto: 'Suscripción mensual',
    })
  })

  it('permite renovar la cuota mes a mes cuando ya tiene suscripción activa', async () => {
    const user = userEvent.setup()
    cliente.get.mockResolvedValue({ data: mensual })
    cliente.post.mockResolvedValue({ data: preferencia })
    abrir()
    expect(await screen.findByText(/Vigente hasta el 30\/11\/2026/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Renovar cuota' }))
    const pago = screen.getByRole('dialog', { name: 'Pagar con Mercado Pago' })
    await user.click(within(pago).getByRole('button', { name: 'Pagar con Mercado Pago' }))

    expect(cliente.post).toHaveBeenCalledWith('/pagos/preferencia', { periodo: 'MENSUAL' })
    expect(navegarACheckout).toHaveBeenCalledWith(preferencia.sandboxInitPoint)
  })

  it('si falla la creación de preferencia, avisa sin cerrar la pantalla', async () => {
    const user = userEvent.setup()
    cliente.get.mockResolvedValue({ data: gratuito })
    cliente.post.mockRejectedValue({
      response: { data: { codigo: 'MERCADO_PAGO_NO_CONFIGURADO' } },
    })
    abrir()
    await user.click((await screen.findAllByRole('button', { name: 'Pagar cuota' }))[1])
    await user.click(screen.getByRole('button', { name: 'Pagar con Mercado Pago' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El servicio de pagos no está disponible en este momento.',
    )
    expect(screen.getByRole('dialog', { name: 'Pagar con Mercado Pago' })).toBeVisible()
    expect(navegarACheckout).not.toHaveBeenCalled()
  })

  it('cancelar la suscripción vuelve al plan gratuito', async () => {
    const user = userEvent.setup()
    cliente.get.mockResolvedValue({ data: mensual })
    cliente.delete.mockResolvedValue({ data: gratuito })
    abrir()
    await user.click(await screen.findByRole('button', { name: 'Cancelar suscripción' }))
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }))
    expect(cliente.delete).toHaveBeenCalledWith('/suscripcion')
    expect(await screen.findByText(/Volviste al plan gratuito/)).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Plan gratuito' })).toBeVisible()
  })

  it('con licencia institucional muestra qué institución lo cubre', async () => {
    cliente.get.mockResolvedValue({
      data: { ...gratuito, plan: 'INSTITUCIONAL', institucion: 'Escuela Ficticia' },
    })
    abrir()
    expect(await screen.findByText(/La licencia de Escuela Ficticia te cubre/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Pagar cuota' })).not.toBeInTheDocument()
  })

  it('ofrece los paquetes institucionales al profesional y la administración al responsable', async () => {
    cliente.get.mockResolvedValue({ data: gratuito })
    const { unmount } = abrir()
    expect(
      await screen.findByRole('link', { name: '¿Representás a una institución? Conocé los paquetes' }),
    ).toHaveAttribute('href', '/institucion')
    unmount()
    cliente.get.mockResolvedValue({ data: { ...gratuito, esProfesional: false, esResponsable: true } })
    abrir()
    expect(await screen.findByRole('link', { name: 'Administrar mi institución' })).toBeVisible()
  })

  it('el menú lateral marca «Mi plan» como página actual', async () => {
    cliente.get.mockResolvedValue({ data: gratuito })
    abrir()
    await screen.findByRole('heading', { name: 'Plan gratuito' })
    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    expect(within(nav).getByRole('link', { name: 'Mi plan' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getAllByRole('link', { current: 'page' })).toHaveLength(1)
  })
})
