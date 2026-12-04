import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  clienteApi,
  obtenerToken,
  rechazarSesion,
} from './cliente.js';

import {
  conectarNotificacionesTiempoReal,
} from './notificacionesTiempoReal.js';

vi.mock('./cliente.js', () => ({
  clienteApi: {
    getUri: vi.fn(),
  },
  obtenerToken: vi.fn(),
  rechazarSesion: vi.fn(),
}));

const TOKEN = 'jwt-ficticio';
const URL = '/api/notificaciones/stream';

const fetchMock = vi.fn();
const conexiones = [];

function conectar(alActualizar = vi.fn()) {
  const desconectar =
    conectarNotificacionesTiempoReal(alActualizar);

  conexiones.push(desconectar);

  return { alActualizar, desconectar };
}

function respuestaSse(fragmentos = []) {
  const codificador = new TextEncoder();

  const cuerpo = new ReadableStream({
    start(controlador) {
      for (const fragmento of fragmentos) {
        controlador.enqueue(
          codificador.encode(fragmento),
        );
      }

      controlador.close();
    },
  });

  return new Response(cuerpo, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
    },
  });
}

function respuestaError(status) {
  return new Response(null, { status });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();

  vi.stubGlobal('fetch', fetchMock);

  obtenerToken.mockReturnValue(TOKEN);
  clienteApi.getUri.mockReturnValue(URL);

  fetchMock.mockImplementation(
    async () => respuestaSse(),
  );
});

afterEach(async () => {
  for (const desconectar of conexiones.splice(0)) {
    desconectar();
  }

  await vi.advanceTimersByTimeAsync(0);

  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Notificaciones en tiempo real - 11.12', () => {
  it('abre una conexión SSE con el JWT existente', async () => {
    conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(clienteApi.getUri).toHaveBeenCalledWith({
      url: '/notificaciones/stream',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      URL,
      expect.objectContaining({
        method: 'GET',
        headers: {
          Authorization: `Bearer ${TOKEN}`,
          Accept: 'text/event-stream',
        },
        cache: 'no-store',
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it('no establece una conexión sin sesión', async () => {
    obtenerToken.mockReturnValue(null);

    conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('procesa el evento inicial conectado', async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaSse([
        'event:conectado\ndata:actualizar\n\n',
      ]),
    );

    const { alActualizar } = conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(alActualizar).toHaveBeenCalledOnce();

    expect(alActualizar).toHaveBeenCalledWith(
      'conectado',
    );
  });

  it('procesa un evento de actualización', async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaSse([
        'event:actualizacion\ndata:actualizar\n\n',
      ]),
    );

    const { alActualizar } = conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(alActualizar).toHaveBeenCalledWith(
      'actualizacion',
    );
  });

  it('reconstruye mensajes divididos en fragmentos', async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaSse([
        'event:actua',
        'lizacion\nda',
        'ta:actual',
        'izar\n',
        '\n',
      ]),
    );

    const { alActualizar } = conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(alActualizar).toHaveBeenCalledOnce();

    expect(alActualizar).toHaveBeenCalledWith(
      'actualizacion',
    );
  });

  it('procesa varios eventos en un mismo fragmento', async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaSse([
        'event:conectado\ndata:actualizar\n\n' +
        'event:actualizacion\ndata:actualizar\n\n',
      ]),
    );

    const { alActualizar } = conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(alActualizar).toHaveBeenCalledTimes(2);

    expect(alActualizar).toHaveBeenNthCalledWith(
      1,
      'conectado',
    );

    expect(alActualizar).toHaveBeenNthCalledWith(
      2,
      'actualizacion',
    );
  });

  it('acepta saltos de línea CRLF', async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaSse([
        'event:actualizacion\r\n',
        'data:actualizar\r\n\r\n',
      ]),
    );

    const { alActualizar } = conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(alActualizar).toHaveBeenCalledOnce();

    expect(alActualizar).toHaveBeenCalledWith(
      'actualizacion',
    );
  });

  it('ignora eventos desconocidos o datos inválidos', async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaSse([
        'event:desconocido\ndata:actualizar\n\n',
        'event:actualizacion\ndata:invalido\n\n',
        ': comentario\n\n',
      ]),
    );

    const { alActualizar } = conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(alActualizar).not.toHaveBeenCalled();
  });

  it('reconecta después de un cierre normal', async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaSse([
        'event:conectado\ndata:actualizar\n\n',
      ]),
    );

    conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(999);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('aumenta la espera ante fallos consecutivos', async () => {
    fetchMock.mockRejectedValue(
      new Error('Error de red simulado'),
    );

    conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);

    expect(fetchMock).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1999);

    expect(fetchMock).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1);

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('rechaza la sesión y no reconecta ante un 401', async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaError(401),
    );

    conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(rechazarSesion).toHaveBeenCalledOnce();

    expect(rechazarSesion).toHaveBeenCalledWith(
      TOKEN,
    );

    await vi.advanceTimersByTimeAsync(60_000);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('espera 30 segundos ante un error 429', async () => {
    fetchMock.mockResolvedValueOnce(
      respuestaError(429),
    );

    conectar();

    await vi.advanceTimersByTimeAsync(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(29_999);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('cancela la conexión y los reintentos', async () => {
    const { desconectar } = conectar();

    await vi.advanceTimersByTimeAsync(0);

    const signal = fetchMock.mock.calls[0][1].signal;

    desconectar();

    expect(signal.aborted).toBe(true);

    await vi.advanceTimersByTimeAsync(60_000);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('no reconecta si el usuario cerró sesión', async () => {
    conectar();

    await vi.advanceTimersByTimeAsync(0);

    obtenerToken.mockReturnValue(null);

    await vi.advanceTimersByTimeAsync(1000);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('no reutiliza la conexión si cambia la sesión', async () => {
    conectar();

    await vi.advanceTimersByTimeAsync(0);

    obtenerToken.mockReturnValue('otro-jwt-ficticio');

    await vi.advanceTimersByTimeAsync(1000);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});