import { beforeEach, describe, expect, it, vi } from 'vitest'
import cliente from './cliente.js'
import {
  crearPreferenciaInstitucion,
  crearPreferenciaSuscripcion,
  guardarUltimoPago,
  limpiarUltimoPago,
  obtenerEstadoPago,
  obtenerUltimoPago,
  obtenerUrlCheckout,
} from './pagos.js'

vi.mock('./cliente.js', () => ({
  default: {
    defaults: { baseURL: '/api' },
    get: vi.fn(),
    post: vi.fn(),
  },
}))

const preferenciaValida = {
  pagoId: '11111111-1111-1111-1111-111111111111',
  preferenciaId: 'pref-123',
  initPoint: 'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-123',
  sandboxInitPoint: 'https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-123',
  importe: 4500,
  moneda: 'ARS',
}

beforeEach(() => {
  vi.clearAllMocks()
  limpiarUltimoPago()
})

describe('api/pagos (11.1)', () => {
  it('crea preferencia para suscripción profesional y prioriza sandboxInitPoint en pruebas', async () => {
    cliente.post.mockResolvedValue({ data: preferenciaValida })
    const res = await crearPreferenciaSuscripcion('MENSUAL')
    expect(cliente.post).toHaveBeenCalledWith('/pagos/preferencia', { periodo: 'MENSUAL' })
    expect(res).toEqual(preferenciaValida)
    expect(obtenerUrlCheckout(res)).toBe(preferenciaValida.sandboxInitPoint)
    expect(obtenerUrlCheckout(res, 'prod')).toBe(preferenciaValida.initPoint)
  })

  it('usa initPoint si sandboxInitPoint viene vacío y rechaza URLs inseguras', () => {
    expect(
      obtenerUrlCheckout({
        initPoint: 'https://www.mercadopago.com.ar/checkout',
        sandboxInitPoint: '',
      }),
    ).toBe('https://www.mercadopago.com.ar/checkout')

    expect(
      obtenerUrlCheckout({
        initPoint: 'javascript:alert(1)',
        sandboxInitPoint: '',
      }),
    ).toBeNull()
  })

  it('crea preferencia institucional recortando espacios del nombre', async () => {
    cliente.post.mockResolvedValue({ data: { ...preferenciaValida, importe: 18000 } })
    await crearPreferenciaInstitucion({
      paqueteId: 'p-inicial',
      nombreInstitucion: '  Escuela Ficticia  ',
    })
    expect(cliente.post).toHaveBeenCalledWith('/pagos/preferencia', {
      paqueteId: 'p-inicial',
      nombreInstitucion: 'Escuela Ficticia',
    })
  })

  it('traduce los códigos de error del backend al crear preferencia', async () => {
    cliente.post.mockRejectedValue({
      response: { data: { codigo: 'MERCADO_PAGO_NO_CONFIGURADO' } },
    })
    await expect(crearPreferenciaSuscripcion('MENSUAL')).rejects.toThrow(
      'El servicio de pagos no está disponible en este momento.',
    )

    cliente.post.mockRejectedValue({
      response: { data: { codigo: 'ERROR_MERCADO_PAGO' } },
    })
    await expect(crearPreferenciaSuscripcion('SEMESTRAL')).rejects.toThrow(
      /No pudimos conectarnos con Mercado Pago/,
    )
  })

  it('consulta y valida el estado de un pago en GET /pagos/{pagoId}', async () => {
    const estado = {
      pagoId: preferenciaValida.pagoId,
      estado: 'APROBADO',
      importe: 4500,
      moneda: 'ARS',
      aplicado: true,
      creadoEn: '2026-12-08T18:00:00',
      aprobadoEn: '2026-12-08T18:01:00',
    }
    cliente.get.mockResolvedValue({ data: estado })

    const resultado = await obtenerEstadoPago(preferenciaValida.pagoId)
    expect(cliente.get).toHaveBeenCalledWith(`/pagos/${preferenciaValida.pagoId}`, {
      signal: undefined,
    })
    expect(resultado).toEqual(estado)
  })

  it('rechaza respuestas inválidas al consultar el estado de un pago', async () => {
    cliente.get.mockResolvedValue({ data: { pagoId: '1', estado: 'DESCONOCIDO', aplicado: false } })
    await expect(obtenerEstadoPago('1')).rejects.toThrow('No pudimos verificar el estado del pago.')
  })

  it('guarda, recupera y limpia el último pago en sessionStorage', () => {
    expect(obtenerUltimoPago()).toBeNull()
    guardarUltimoPago({
      pagoId: preferenciaValida.pagoId,
      origen: 'institucion',
      concepto: 'Paquete Inicial · Escuela Ficticia',
    })
    expect(obtenerUltimoPago()).toEqual({
      pagoId: preferenciaValida.pagoId,
      origen: 'institucion',
      concepto: 'Paquete Inicial · Escuela Ficticia',
    })
    limpiarUltimoPago()
    expect(obtenerUltimoPago()).toBeNull()
  })
})
