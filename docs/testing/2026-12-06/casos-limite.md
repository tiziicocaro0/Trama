# Casos límite

[← Volver al resumen](README.md) · Cómo se midió: [metodologia.md](metodologia.md) · Campaña anterior: [2026-11-06](../2026-11-06/casos-limite.md)

Cada caso se corrió en **1 CPU · 2 GB** y **2 CPU · 4 GB**, con las respuestas contadas por código HTTP, igual que en noviembre.

| Caso | Noviembre | Diciembre |
|---|---|---|
| Ediciones simultáneas del mismo aporte | ❌ `500` por *deadlock* | ✅ **Resuelto** |
| Subidas de archivos después de un pico | ❌ Fallan | ❌ Siguen fallando |
| Niño con muchos aportes | ❌ Lento; con 20.000 se cae | ❌ Igual |
| Tormenta de logins | ❌ El backend queda sin responder | ❌ Igual |
| Textos de 10.000 caracteres | ✅ Sin problemas | ✅ Sin problemas |
| Disco lleno | ❌ TRAMA se cae entera | ❌ Igual (ver detalle) |

## Ediciones simultáneas: resuelto

![Ediciones simultáneas: noviembre y diciembre](graficos/ediciones-antes-despues.svg)

| Ediciones del mismo aporte a la vez | Noviembre (2 GB) | Diciembre (2 GB) | Diciembre (4 GB) |
|---|---|---|---|
| 10 | 2 guardadas · 8 `500` | **10 guardadas** · 10 versiones | 10 guardadas |
| 50 | 11 guardadas · 39 `500` | **50 guardadas** · 50 versiones | 50 guardadas |
| 200 | 44 guardadas · 156 `500` | **200 guardadas** · 200 versiones | 200 guardadas |

El bloqueo optimista (P20) pone las ediciones en fila. Cuando la edición manda la versión que la persona tenía abierta, gana la primera y las demás reciben `409` (ver [funciones-nuevas.md](funciones-nuevas.md#bloqueo-optimista-al-editar)). El costo es algo más de espera con muchas ediciones a la vez (p95 de 1,8 s con 50 en 2 GB), en un caso que en la práctica es raro.

## Niños con muchos aportes: igual

20 personas mirando a la vez el perfil del mismo niño:

| Aportes del niño | 2 GB nov | 2 GB dic | 4 GB nov | 4 GB dic |
|---|---|---|---|---|
| 1.000 | 3,7 s | **3,7 s** | 1,5 s | 1,8 s |
| 5.000 | 16,2 s | **17,6 s** | 9,5 s | 10,8 s |
| 20.000 | 60 s (se cae) | **60 s (se cae)** | 47 s | 46 s |

![Abrir el perfil según la cantidad de aportes](graficos/lista-grande.svg)

Con la base completa de 200.000 aportes (unos 1.000 por niño), la carga mezclada de siempre en 1 CPU · 2 GB:

| 100 usuarios | Noviembre | Diciembre |
|---|---|---|
| p95 general | 15,3 s | 13,5 s |
| Pedidos atendidos por segundo | 12 | 13 |
| Con la base chica (4.000 aportes) | 71 pedidos/s | 70 pedidos/s |

![Misma carga con base chica y base grande](graficos/base-chica-grande.svg)

**Nada cambió en la causa:** `GET /aportes` y `GET /bitacora` siguen sin paginación, con una consulta de adjuntos por aporte (N+1) y descifrando cada texto. Las exportaciones y la búsqueda nuevas tienen el mismo patrón (ver [funciones-nuevas.md](funciones-nuevas.md#exportaciones-y-búsqueda)).

## Archivos adjuntos: siguen fallando

| Subidas de 5 MB a la vez | 2 GB nov | 2 GB dic | 4 GB nov | 4 GB dic |
|---|---|---|---|---|
| 5 | 75 % fallan | **73 %** | 41 % | **42 %** |
| 20 | 79 % | **76 %** | 53 % | **53 %** |
| 50 | 73 % | **75 %** | 48 % | **48 %** |

![Subidas que fallan después de un pico de uso](graficos/archivos.svg)

**Misma causa, confirmada otra vez con Java Flight Recorder:** 753 `OutOfMemoryError` de **memoria directa** (en noviembre, 806). Cambió dónde aparecen:

| Lugar | Noviembre | Diciembre |
|---|---|---|
| Al subir | 622 en `ArchivoService.subir` (`Files.write`) | **528 en `ArchivoService.leerContenido`** (`archivo.getBytes()`) |
| Al bajar | 184 en `descargar` (`Files.readAllBytes`) | 225 en `descargar` (`Files.readAllBytes`) |

`leerContenido` es nuevo: lo agregó la validación del tipo real del archivo (C8). **La validación quedó bien, pero lee el archivo entero en memoria**, el mismo patrón que causa la falla. Con un backend recién iniciado las subidas funcionan; después de un pico de uso fallan hasta reiniciar. El paliativo de una línea (`-Djdk.nio.maxCachedBufferSize=262144`) sigue sin aplicarse.

## Tormenta de logins: igual

| Servidor | Exitosos (nov → dic) | `500` | Sin respuesta en 60 s |
|---|---|---|---|
| 1 CPU · 2 GB | 1.874 → **1.971** | 159 → 153 | 1.813 → **1.753** |
| 2 CPU · 4 GB | 4.798 → **4.964** | 49 → 51 | 395 → **295** |

![Tormenta de logins](graficos/logins.svg)

Sigue sin haber límite de pedidos por IP: ni en el backend ni en el nginx de producción (`deploy/nginx.prod.conf`). Al terminar la prueba, el backend quedó sin responder en los dos servidores, igual que en noviembre.

## Textos largos: sin problemas

| Servidor | Aportes de 10.000 caracteres guardados | p95 | Errores |
|---|---|---|---|
| 1 CPU · 2 GB | 2.714 | 143 ms | 0 % |
| 2 CPU · 4 GB | 2.847 | 51 ms | 0 % |

## Disco lleno

![Espacio libre mientras se llena el disco](graficos/disco-lleno.svg)

**Igual que en noviembre: con el disco lleno TRAMA se cae entera y no se recupera sola.** Se corrió dos veces; la segunda, con el script corregido para esperar 2 minutos completos después de liberar espacio.

1. **Fallan las escrituras** y, cuando MySQL no puede escribir el binlog, **se queda esperando**: `Disk is full writing './binlog.000003' ... Waiting for someone to free space... Retry in 60 secs`.
2. **Se agotan las conexiones** (`HikariPool-1 - Connection is not available, request timed out after 30000ms`) y el backend deja de responder, incluido el login.
3. **No se recupera:** `PURGE BINARY LOGS` no liberó espacio (el binlog que ocupa el lugar es el que está en uso) y, **después de 2 minutos**, el login seguía sin responder.

Lo que sí cambió es la **prevención**: ahora existe `scripts/alerta-disco.sh` (aviso por mail al 80 %) y los backups rotan. Falta programar la alerta en el servidor y llevar la retención de binlogs y la rotación de logs al compose de producción ([capacidad-50gb.md](capacidad-50gb.md#operación-del-disco)).
