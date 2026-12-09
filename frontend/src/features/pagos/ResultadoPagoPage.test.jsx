import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AppRoutes from '../../routes/AppRoutes.jsx'
import AuthContext from '../auth/AuthContext.js'
import cliente from '../../api/cliente.js'
import { guardarUltimoPago, limpiarUltimoPago } from '../../api/pagos.js'

vi.mock('../../api/cliente.js', () => ({
  default: {
    defaults: { baseURL: '/api' },
    get: vi.fn(),
  },
}))

const sesion = {
  usuario: { nombre: 'Docente', tipoCuenta: 'PROFESIONAL' },
  estado: 'autenticado',
  cerrarSesion: vi.fn(),
}

const PAGO_ID = '11111111-1111-1111-1111-111111111111'

function abrir(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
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

describe('11.1: pantallas de resultado de pago', () => {
  it('muestra pago aprobado y resumen cuando el backend confirma APROBADO y aplicado', async () => {
    guardarUltimoPago({
      pagoId: PAGO_ID,
      origen: 'plan',
      concepto: 'Suscripción mensual',
    })
    cliente.get.mockResolvedValue({
      data: {
        pagoId: PAGO_ID,
        estado: 'APROBADO',
        importe: 4500,
        moneda: 'ARS',
        aplicado: true,
        creadoEn: '2026-12-08T18:00:00',
        aprobadoEn: '2026-12-08T18:01:00',
      },
    })

    abrir(`/pagos/aprobado?external_reference=${PAGO_ID}&status=approved`)

    expect(await screen.findByRole('heading', { name: '¡Pago aprobado!' })).toBeVisible()
    expect(cliente.get).toHaveBeenCalledWith(
      `/pagos/${PAGO_ID}`,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(screen.getByText('Suscripción mensual')).toBeVisible()
    expect(screen.getByText('Aprobado')).toBeVisible()
    expect(screen.getByText(/4\.500/)).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ir a Mi plan' })).toHaveAttribute('href', '/cuenta/plan')
  })

  it('redirige el botón principal a /institucion cuando el pago fue de un paquete institucional', async () => {
    guardarUltimoPago({
      pagoId: PAGO_ID,
      origen: 'institucion',
      concepto: 'Paquete Inicial · Escuela Ficticia',
    })
    cliente.get.mockResolvedValue({
      data: {
        pagoId: PAGO_ID,
        estado: 'APROBADO',
        importe: 18000,
        moneda: 'ARS',
        aplicado: true,
        creadoEn: '2026-12-08T18:00:00',
        aprobadoEn: '2026-12-08T18:01:00',
      },
    })

    abrir('/pagos/aprobado')

    expect(await screen.findByRole('heading', { name: '¡Pago aprobado!' })).toBeVisible()
    expect(screen.getByText('Paquete Inicial · Escuela Ficticia')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ir a mi institución' })).toHaveAttribute(
      'href',
      '/institucion',
    )
  })

  it('no confía en /pagos/aprobado si el backend informa RECHAZADO', async () => {
    cliente.get.mockResolvedValue({
      data: {
        pagoId: PAGO_ID,
        estado: 'RECHAZADO',
        importe: 4500,
        moneda: 'ARS',
        aplicado: false,
        creadoEn: '2026-12-08T18:00:00',
        aprobadoEn: null,
      },
    })

    abrir(`/pagos/aprobado?external_reference=${PAGO_ID}`)

    expect(await screen.findByRole('heading', { name: 'Pago rechazado' })).toBeVisible()
    expect(screen.getByRole('alert')).toHaveTextContent(/Mercado Pago no pudo procesar/)
    expect(screen.getByRole('link', { name: 'Intentar nuevamente' })).toHaveAttribute(
      'href',
      '/cuenta/plan',
    )
  })

  it('muestra estado pendiente y permite actualizar manualmente hasta confirmarse', async () => {
    const user = userEvent.setup()
    cliente.get
      .mockResolvedValueOnce({
        data: {
          pagoId: PAGO_ID,
          estado: 'PENDIENTE',
          importe: 4500,
          moneda: 'ARS',
          aplicado: false,
          creadoEn: '2026-12-08T18:00:00',
          aprobadoEn: null,
        },
      })
      .mockResolvedValueOnce({
        data: {
          pagoId: PAGO_ID,
          estado: 'APROBADO',
          importe: 4500,
          moneda: 'ARS',
          aplicado: true,
          creadoEn: '2026-12-08T18:00:00',
          aprobadoEn: '2026-12-08T18:01:00',
        },
      })

    abrir(`/pagos/pendiente?external_reference=${PAGO_ID}`)

    expect(
      await screen.findByRole('heading', { name: 'Pago pendiente de confirmación' }),
    ).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Actualizar estado' }))
    expect(await screen.findByRole('heading', { name: '¡Pago aprobado!' })).toBeVisible()
  })

  it('muestra pago cancelado cuando el backend devuelve CANCELADO', async () => {
    cliente.get.mockResolvedValue({
      data: {
        pagoId: PAGO_ID,
        estado: 'CANCELADO',
        importe: 4500,
        moneda: 'ARS',
        aplicado: false,
        creadoEn: '2026-12-08T18:00:00',
        aprobadoEn: null,
      },
    })

    abrir(`/pagos/rechazado?external_reference=${PAGO_ID}`)

    expect(await screen.findByRole('heading', { name: 'Pago cancelado' })).toBeVisible()
    expect(screen.getByText(/La operación fue cancelada/)).toBeVisible()
  })

  it('sin pagoId en /pagos/aprobado no afirma que se aprobó y lleva a Mi plan', async () => {
    abrir('/pagos/aprobado')
    expect(
      await screen.findByRole('heading', { name: 'No pudimos identificar el pago' }),
    ).toBeVisible()
    expect(cliente.get).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: 'Ir a Mi plan' })).toHaveAttribute('href', '/cuenta/plan')
  })

  it('sin pagoId en /pagos/rechazado muestra mensaje de rechazo y opción de reintento', async () => {
    abrir('/pagos/rechazado')
    expect(await screen.findByRole('heading', { name: 'Pago rechazado' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Intentar nuevamente' })).toHaveAttribute(
      'href',
      '/cuenta/plan',
    )
  })

  it('ante un error al consultar el pago avisa y permite reintentar', async () => {
    const user = userEvent.setup()
    cliente.get
      .mockRejectedValueOnce({ response: { status: 500 } })
      .mockResolvedValueOnce({
        data: {
          pagoId: PAGO_ID,
          estado: 'APROBADO',
          importe: 4500,
          moneda: 'ARS',
          aplicado: true,
          creadoEn: '2026-12-08T18:00:00',
          aprobadoEn: '2026-12-08T18:01:00',
        },
      })

    abrir(`/pagos/aprobado?external_reference=${PAGO_ID}`)

    expect(await screen.findByRole('heading', { name: 'No pudimos verificar tu pago' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { name: '¡Pago aprobado!' })).toBeVisible()
  })

  it('marca «Mi plan» como sección activa en el menú lateral', async () => {
    abrir('/pagos/rechazado')
    await screen.findByRole('heading', { name: 'Pago rechazado' })
    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    expect(within(nav).getByRole('link', { name: 'Mi plan' })).toHaveAttribute('aria-current', 'page')
  })
})
