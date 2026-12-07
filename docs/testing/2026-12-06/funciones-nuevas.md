# Funciones nuevas

[← Volver al resumen](README.md) · Cómo se midió: [metodologia.md](metodologia.md)

Entre noviembre y diciembre se sumaron funciones que no existían en la primera campaña. Se probaron por primera vez en esta, en **1 CPU · 2 GB** y **2 CPU · 4 GB**.

| Función | Historia | Qué se probó |
|---|---|---|
| Campana de notificaciones en tiempo real | 11.12 | 1, 200 y 1.000 conexiones abiertas mientras 50 personas usan la app |
| Exportar todo (PDF o JSON) | 8.1 | 5 y 20 personas a la vez, con un niño de 20 y uno de 1.000 aportes |
| PDF del perfil | 8.3 | Ídem |
| Exportar mis aportes | 8.4 | Ídem |
| Buscar en el perfil | — | Ídem |
| Bloqueo optimista al editar | P20 | 10 y 50 ediciones simultáneas con la **misma** versión |
| Webhook de Mercado Pago | 11.1 | Revisión del código (no se puede probar sin credenciales reales) |

## Campana de notificaciones (SSE)

La campana abre una conexión que el servidor mantiene **abierta 60 segundos** (`GET /api/notificaciones/stream`) y por la que manda las notificaciones apenas ocurren.

![Recursos con campanas abiertas](graficos/sse-recursos.svg)

| Campanas abiertas | 2 GB: p95 de quienes usan la app | 2 GB: RAM · hilos | 4 GB: p95 | 4 GB: RAM · hilos |
|---|---|---|---|---|
| 1 | 69 ms | 503 MB · 73 | 32 ms | 555 MB · 79 |
| 200 | 39 ms | 552 MB · 134 | 24 ms | 578 MB · 152 |
| **1.000** | **59 ms** | **715 MB · 223** | **24 ms** | **878 MB · 229** |

- **No frena a nadie:** con 1.000 campanas abiertas, quienes usan la app no notaron diferencia y no hubo errores.
- **Cuesta memoria:** unos **0,2 MB por conexión** en 2 GB y 0,3 MB en 4 GB. 1.000 campanas son entre 210 y 320 MB más. En un servidor de 2 GB con muchas familias conectadas a la vez, conviene tenerlo en cuenta.
- **Los hilos llegan cerca del tope de Tomcat** (200 de trabajo más los internos). No se notó en las pruebas porque las conexiones esperan sin ocupar el hilo, pero es el primer lugar donde mirar si en producción aparecen esperas.
- **Guarda las conexiones en memoria** (`NotificacionTiempoRealService`, un `ConcurrentHashMap`). Es el primer estado en memoria de TRAMA y **complica tener más de una copia del backend**: una notificación generada en una copia no llega a quien está conectado a otra. Ver [escalabilidad.md](escalabilidad.md).

## Exportaciones y búsqueda

![Exportaciones con un niño de 1.000 aportes](graficos/exportaciones.svg)

p95 con 5 y con 20 personas pidiendo a la vez:

| Pedido | 2 GB · niño de 20 aportes | 2 GB · niño de 1.000 aportes | 4 GB · niño de 1.000 aportes |
|---|---|---|---|
| Exportar todo en PDF (8.1) | 634 ms · 823 ms | 1,4 s · **5,2 s** | 728 ms · 2,5 s |
| Exportar mis aportes en PDF (8.4) | 391 ms · 681 ms | 1,2 s · **4,6 s** | 486 ms · 2,0 s |
| PDF del perfil (8.3) | 416 ms · 690 ms | 903 ms · 3,4 s | 386 ms · 1,1 s |
| Exportar todo en JSON (8.1) | 118 ms · 165 ms | 759 ms · 2,3 s | 433 ms · 800 ms |
| Buscar | 54 ms · 65 ms | 239 ms · 401 ms | 151 ms · 175 ms |

**Ninguna dio errores**, ni siquiera con 1.000 aportes y 20 personas a la vez. Pero:

- **El PDF es el pedido más pesado de TRAMA.** Según Java Flight Recorder, cada exportación pide unos **43 MB de memoria** (abrir un perfil pide 2 MB) y el 68 % de su CPU se va en armar el PDF. Con 20 pedidos simultáneos el servidor de 1 CPU usó el 99 % de la CPU y el backend llegó a 726 MB.
- **Crecen con la cantidad de aportes**, como las listas: traen todo el perfil, lo descifran y lo arman entero. Un niño con 5.000 aportes haría exportaciones de decenas de segundos.
- **La búsqueda trae todos los aportes y filtra en Java** (como piden las reglas del repo para no buscar sobre columnas cifradas): unos 11 MB por búsqueda con solo 20 aportes. Escala mejor que las exportaciones porque no arma ningún documento, pero también crece con el tamaño del perfil.

**Qué haría:** limitar cuántas exportaciones corren a la vez (por ejemplo, una por persona y unas pocas en total), y para perfiles grandes, generarlas en segundo plano y avisar por la campana cuando estén listas. La búsqueda se beneficia de la misma paginación que piden las listas.

## Bloqueo optimista al editar

![Ediciones simultáneas: noviembre y diciembre](graficos/ediciones-antes-despues.svg)

| Prueba | Noviembre | Diciembre |
|---|---|---|
| 10 ediciones del mismo aporte **sin** versión | 2 guardadas, 8 con `500` (*deadlock*) | **10 guardadas**, 10 versiones |
| 50 sin versión | 11 guardadas, 39 con `500` | **50 guardadas**, 50 versiones |
| 200 sin versión | 44 guardadas, 156 con `500` | **200 guardadas**, 200 versiones |
| 10 **con la misma versión** | — | **1 guardada, 9 con `409`**, 1 versión |
| 50 con la misma versión | — | **1 guardada, 49 con `409`**, 1 versión |

**Está bien resuelto.** Sin versión, las ediciones se ponen en fila y se guardan todas; con versión, gana la primera y las demás reciben `409` con un mensaje claro, que es exactamente lo que tiene que pasar cuando dos personas editan lo mismo. Las ediciones en fila tardan algo más (p95 de 1,8 s con 50 a la vez en 2 GB), un costo razonable para un caso raro.

## Webhook de Mercado Pago

Es la única ruta pública nueva (`POST /api/pagos/webhook`). Se revisó el código; no se pudo probar en vivo porque requiere credenciales reales de Mercado Pago.

| Aspecto | Estado |
|---|---|
| Verifica la firma (HMAC-SHA256 con el secreto del webhook) | ✅ |
| Compara en tiempo constante (`MessageDigest.isEqual`) | ✅ |
| Rechaza si falta la firma, el `request-id` o el `data.id` | ✅ |
| Responde `503` si el secreto no está configurado (no acepta todo) | ✅ |
| **Controla la antigüedad del `ts`** | ❌ Una notificación válida capturada se puede reenviar más tarde |

**Qué haría:** rechazar notificaciones con un `ts` de más de unos minutos, como recomienda Mercado Pago, y confirmar que procesar dos veces el mismo pago no tenga efecto (idempotencia).
