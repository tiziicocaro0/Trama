# Pruebas de carga, capacidad y seguridad de TRAMA · diciembre 2026

> **Estado:** pruebas hechas el 6 de diciembre de 2026 sobre la rama `testing`, con todo `develop` a esa fecha (backend con Spring Boot 3.1.11). Ningún dato es real: 200 familias inventadas (`familiaN@prueba.trama.test`).
> Es la **segunda campaña**. La primera está en [docs/testing/2026-11-06](../2026-11-06/README.md) y no se modificó: las dos quedan como registro de auditoría. Se usó la misma metodología, así que los resultados se comparan uno a uno.

## Documentos

| Documento | Qué tiene |
|---|---|
| Este archivo | Resumen, qué cambió desde noviembre y prioridades |
| [ADVERTENCIAS.md](ADVERTENCIAS.md) | La lista de pendientes del equipo, con el estado de diciembre de cada punto |
| [metodologia.md](metodologia.md) | **Cómo testeamos**, qué se sumó en esta campaña y los controles de calidad |
| [rendimiento.md](rendimiento.md) | Techo de cada servidor, qué lo satura, costo de cada flujo, prueba larga, resiliencia |
| [funciones-nuevas.md](funciones-nuevas.md) | **Nuevo:** campana en tiempo real, exportaciones, búsqueda, bloqueo optimista, webhook de Mercado Pago |
| [casos-limite.md](casos-limite.md) | Niños con miles de aportes, ediciones simultáneas, archivos, logins, disco lleno |
| [capacidad-50gb.md](capacidad-50gb.md) | Cuánto ocupa cada cosa y cuánto entra en 50 GB |
| [seguridad.md](seguridad.md) | Estado de cada hallazgo de seguridad y dependencias |
| [escalabilidad.md](escalabilidad.md) | Qué escala, qué no y cómo podría escalar |
| [remediacion.md](remediacion.md) y [remediacion-grandes.md](remediacion-grandes.md) | Estado de cada arreglo propuesto y cómo hacer los pendientes |

## Respuestas cortas

**¿Cambió el rendimiento desde noviembre?** **No.** Los techos y la cadena que satura son los mismos, con diferencias de hasta ±10 % entre corridas ([rendimiento.md](rendimiento.md)). Las funciones nuevas no empeoraron los flujos de siempre, y ninguno de los arreglos de rendimiento se aplicó todavía.

| Servidor | Techo nov (re-logins · login una vez) | Techo dic | Veredicto |
|---|---|---|---|
| 1 CPU · 1 GB | No arranca | No arranca | No sirve |
| 1 CPU · 1 GB ajustado | Se cae con 50 usuarios | **Se cae con 25** | No sirve |
| 1 CPU · 2 GB | 118 · 162 pedidos/s | 118 · 163 pedidos/s | Alcanza para empezar |
| 2 CPU · 4 GB | 196 · 282 pedidos/s | 182 · 253 pedidos/s | Holgado; mismos límites de diseño |

**¿Qué satura a TRAMA?** Lo mismo que en noviembre: BCrypt se come entre el 57 % y el 76 % de la CPU, el login retiene una de las 10 conexiones mientras calcula (Open Session In View sigue activado), y todos los pedidos hacen cola. En un minuto de saturación los pedidos sumaron 10.691 s esperando una conexión (noviembre: 10.671 s).

**¿Cuál es el límite real?** Sigue siendo **cuántos aportes tiene cada niño**. Con 1.000 aportes, abrir un perfil tarda 3,7 s en 1 CPU · 2 GB, igual que en noviembre. Y ahora las **exportaciones** repiten el patrón: exportar a PDF el perfil de un niño con 1.000 aportes tarda 5,2 s con 20 personas pidiendo ([funciones-nuevas.md](funciones-nuevas.md#exportaciones-y-búsqueda)).

**¿Cuánto entra en 50 GB?** Lo mismo que en noviembre: **~1.150 niño-años** con los backups en otro lado, ~150 con 7 backups en el mismo disco. Lo que cambió es que los backups ya rotan, así que el disco no se llena en días ([capacidad-50gb.md](capacidad-50gb.md)).

**¿Es escalable?** Igual que en noviembre, con un bloqueo más para tener varias copias del backend: la campana en tiempo real guarda las conexiones en memoria ([escalabilidad.md](escalabilidad.md)).

## Qué cambió desde noviembre

![Hallazgos de noviembre: estado en diciembre](graficos/hallazgos-estado.svg)

**Se resolvió:**

| Hallazgo | Evidencia |
|---|---|
| Ediciones simultáneas con `500` por *deadlock* | **Verificado:** 10, 50 y 200 ediciones a la vez se guardan todas; con la misma versión gana una y el resto recibe `409` |
| MySQL y el backend abiertos a internet (D1) | En producción solo se publica nginx |
| Demo con cuentas de contraseña fija (D2) | `DataSeeder` eliminado |
| Errores `500` sin registrar (C3) | `handleUnexpected` los registra |
| Backups sin rotación (D6) | Guarda los últimos 7 y puede copiarlos fuera |
| Sin aviso de disco lleno | `scripts/alerta-disco.sh` (falta programarlo con cron) |

**Quedó a medias:** rotación de logs y binlogs cortos (están en el compose de desarrollo, no en el de producción), cerrar sesiones al cambiar la contraseña (existe `token_version` pero no se usa), contenedores sin root (falta el frontend), `nosniff` en la foto.

**Sigue igual:** subidas que fallan después de un pico (73 % a 76 % en 2 GB), listas sin paginar, logins sin límite por IP, Open Session In View, 13 vulnerabilidades críticas por Spring Boot 3.1, título sin cifrar, enumeración de cuentas, disco lleno que tira la app.

**Nuevo:**

| Novedad | Resultado |
|---|---|
| Campana en tiempo real (SSE) | ✅ 1.000 conexiones abiertas no frenan a nadie; ~0,2 MB cada una. ⚠️ Estado en memoria: impide varias copias del backend |
| Exportaciones (8.1, 8.3, 8.4) | ✅ Sin errores. ⚠️ Son los pedidos más pesados (~43 MB y mucha CPU cada PDF) y crecen con los aportes |
| Búsqueda | ✅ Sin errores. ⚠️ Trae todo el perfil para filtrar |
| Webhook de Mercado Pago | ✅ Firma bien validada. ⚠️ No controla la antigüedad: permite reenvíos (N1) |
| Imagen del frontend | ❌ De 63 a **80** vulnerabilidades críticas y altas en un mes, sin tocar el código: la imagen base no se actualizó |
| Validación del tipo de archivo | ✅ Bien. ⚠️ Lee el archivo entero: suma una causa más a la falla de subidas |

![Arreglos propuestos en noviembre: estado en diciembre](graficos/arreglos-estado.svg)

## Prioridades para enero

| Prioridad | Cambio | Por qué ahora |
|---|---|---|
| 1 | `-Djdk.nio.maxCachedBufferSize=262144` en el backend | **Una línea** y las subidas dejan de fallar después de los picos |
| 2 | Rotación de logs y `--binlog-expire-logs-seconds` en `docker-compose.prod.yml` | Ya está hecho en desarrollo: es copiar dos bloques al compose que se usa en el servidor |
| 3 | Programar `alerta-disco.sh` con cron y configurar `BACKUP_COPIA_DIR` | El script ya existe; con el disco lleno TRAMA se cae entera |
| 4 | Límite por IP y cabeceras (con HSTS) en `deploy/nginx.prod.conf` | Configuración de nginx, sin tocar Java |
| 5 | Reconstruir la imagen del frontend con una base actual | 17 vulnerabilidades altas nuevas en un mes |
| 6 | Terminar `token_version` (C5) y rechazar webhooks viejos (N1) | Cambios chicos sobre código que ya existe |
| 7 | Paginación de listas, exportaciones y búsqueda | Lo más importante para el rendimiento: sin esto, cada niño se vuelve lento con el tiempo |
| 8 | Actualizar Spring Boot | 13 vulnerabilidades críticas |

## Gráficos

Todos están en [graficos/](graficos/), con los colores de [branding.md](../../branding.md).

![Techo de cada servidor: noviembre y diciembre](graficos/techo-nov-dic.svg)

![Exportaciones con un niño de 1.000 aportes](graficos/exportaciones.svg)

![Ediciones simultáneas: noviembre y diciembre](graficos/ediciones-antes-despues.svg)
