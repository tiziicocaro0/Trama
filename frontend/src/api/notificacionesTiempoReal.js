import {
  clienteApi,
  obtenerToken,
  rechazarSesion,
} from './cliente.js';

const ESPERA_INICIAL = 1000;
const ESPERA_MAXIMA = 30000;
const ESPERA_LIMITE_CONEXIONES = 30000;

const EVENTOS_VALIDOS = new Set([
  'conectado',
  'actualizacion',
]);

function esperar(ms, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }

    function finalizar() {
      clearTimeout(timer);
      signal.removeEventListener('abort', finalizar);
      resolve();
    }

    const timer = setTimeout(finalizar, ms);

    signal.addEventListener('abort', finalizar, {
      once: true,
    });
  });
}

// Interpreta un mensaje SSE completo.
function procesarEvento(bloque, alActualizar) {
  let evento = '';
  const datos = [];

  for (const linea of bloque.split(/\r?\n/)) {
    if (linea.startsWith('event:')) {
      evento = linea.slice(6).trim();
    }

    if (linea.startsWith('data:')) {
      datos.push(linea.slice(5).trimStart());
    }
  }

  if (
    EVENTOS_VALIDOS.has(evento) &&
    datos.join('\n') === 'actualizar'
  ) {
    alActualizar(evento);
  }
}

// Los mensajes pueden llegar divididos en varios fragmentos.
async function leerEventos(
  cuerpo,
  alActualizar,
  signal,
) {
  const lector = cuerpo.getReader();
  const decodificador = new TextDecoder();

  let pendiente = '';

  function cancelarLectura() {
    void lector.cancel().catch(() => {
      // La conexión puede haber finalizado previamente.
    });
  }

  signal.addEventListener('abort', cancelarLectura, {
    once: true,
  });

  try {
    while (!signal.aborted) {
      const { done, value } = await lector.read();

      if (done || signal.aborted) {
        break;
      }

      pendiente += decodificador.decode(value, {
        stream: true,
      });

      const bloques = pendiente.split(/\r?\n\r?\n/);

      pendiente = bloques.pop() ?? '';

      for (const bloque of bloques) {
        if (signal.aborted) break;

        procesarEvento(bloque, alActualizar);
      }
    }
  } finally {
    signal.removeEventListener(
      'abort',
      cancelarLectura,
    );

    try {
      await lector.cancel();
    } catch {
      // El servidor puede haber cerrado el stream.
    } finally {
      lector.releaseLock();
    }
  }
}

// Abre una conexión autenticada y la restablece cuando finaliza.
// Devuelve una función para cancelar la conexión y los reintentos.
export function conectarNotificacionesTiempoReal(
  alActualizar,
) {
  const controlador = new AbortController();
  const { signal } = controlador;

  const tokenSesion = obtenerToken();

  async function conectar() {
    let demora = ESPERA_INICIAL;

    while (!signal.aborted) {
      const token = obtenerToken();

      if (!token || token !== tokenSesion) {
        return;
      }

      let esperaSiguiente = demora;

      try {
        const respuesta = await fetch(
          clienteApi.getUri({
            url: '/notificaciones/stream',
          }),
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'text/event-stream',
            },
            cache: 'no-store',
            signal,
          },
        );

        if (
          signal.aborted ||
          obtenerToken() !== tokenSesion
        ) {
          await respuesta.body?.cancel();
          return;
        }

        if (respuesta.status === 401) {
          rechazarSesion(token);
          await respuesta.body?.cancel();
          return;
        }

        if (respuesta.status === 429) {
          esperaSiguiente = ESPERA_LIMITE_CONEXIONES;
          await respuesta.body?.cancel();
        } else if (
          respuesta.ok &&
          respuesta.body &&
          respuesta.headers
            .get('content-type')
            ?.includes('text/event-stream')
        ) {
          await leerEventos(
            respuesta.body,
            (evento) => {
              if (
                !signal.aborted &&
                obtenerToken() === tokenSesion
              ) {
                demora = ESPERA_INICIAL;
                alActualizar(evento);
              }
            },
            signal,
          );

          esperaSiguiente = demora;
        } else {
          await respuesta.body?.cancel();
        }
      } catch {
        if (signal.aborted) {
          return;
        }

        // Un fallo de red activa la reconexión progresiva.
        esperaSiguiente = demora;
      }

      if (
        signal.aborted ||
        obtenerToken() !== tokenSesion
      ) {
        return;
      }

      await esperar(esperaSiguiente, signal);

      demora = Math.min(
        demora * 2,
        ESPERA_MAXIMA,
      );
    }
  }

  void conectar();

  return () => controlador.abort();
}