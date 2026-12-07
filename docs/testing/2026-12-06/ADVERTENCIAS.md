# Advertencias y cambios a realizar

[← Volver al resumen](README.md) · Detalle de cada arreglo: [remediacion.md](remediacion.md) · Lista anterior: [2026-11-06](../2026-11-06/ADVERTENCIAS.md)

> **Pruebas del 6 de diciembre de 2026**, sobre la rama `testing` con todo `develop` a esa fecha. Cada punto de la lista de noviembre se volvió a verificar: **5 se resolvieron**, 2 quedaron a medias y el resto sigue presente. Se suman 3 puntos nuevos.

## Lo más importante

- **El límite real sigue siendo cuántos aportes tiene cada niño.** Las listas, la bitácora, las exportaciones y la búsqueda traen todo el perfil: con 1.000 aportes, abrir un perfil tarda 3,7 s y exportarlo a PDF, 5,2 s ([casos-limite.md](casos-limite.md#niños-con-muchos-aportes-igual), [funciones-nuevas.md](funciones-nuevas.md#exportaciones-y-búsqueda)).
- **La cadena que satura no cambió:** BCrypt en el login, la conexión retenida (Open Session In View) y un pool de 10 conexiones ([rendimiento.md](rendimiento.md#qué-satura-a-trama-sin-cambios)).
- **Las subidas siguen fallando después de un pico de uso.** El arreglo de una línea (cambio chico 6) sigue pendiente, y la validación nueva de archivos sumó otra lectura completa del archivo en memoria.
- **Para empezar alcanza un VPS de 1 CPU y 2 GB.** El de 1 GB no sirve, y ajustado ahora se cae con 25 usuarios.

## Cambios chicos

| # | Cambio | Estado en diciembre | Hallazgo |
|---|---|---|---|
| 1 | Registrar en el log los errores 500 | ✅ **Hecho** | C3 |
| 2 | Ediciones simultáneas: `409` en lugar de `500` | ✅ **Hecho**, con bloqueo optimista (verificado) | Casos límite |
| 3 | MySQL y el backend solo en `127.0.0.1` | ✅ **Hecho**; en producción solo se publica nginx | D1 |
| 4 | Largo máximo de la contraseña | ❌ Pendiente | C6 |
| 5 | Rotación de logs de Docker | ⚠️ En `docker-compose.yml` sí, **en `docker-compose.prod.yml` no** | D3 |
| 6 | Paliativo para las subidas: `-Djdk.nio.maxCachedBufferSize=262144` | ❌ **Pendiente.** Las subidas siguen fallando (73 % a 76 % en 2 GB) | Casos límite |
| 7 | `nosniff` en la foto de perfil | ❌ Pendiente | C8 |
| 8 | Filtro JWT: validar el token una sola vez | ❌ Pendiente | Rendimiento |
| 9 | Adjuntos de los aportes en una sola consulta (sin N+1) | ❌ Pendiente | Rendimiento |
| 10 | `spring.jpa.open-in-view=false` | ❌ Pendiente | Rendimiento |
| 11 | *(nuevo)* Rechazar notificaciones viejas del webhook de Mercado Pago | ❌ Pendiente | N1 |
| 12 | *(nuevo)* Limitar las exportaciones a PDF simultáneas | ❌ Pendiente | N2 |
| 13 | *(nuevo)* Reconstruir la imagen del frontend con una base actual | ❌ Pendiente: 17 vulnerabilidades altas nuevas en un mes | Dependencias |

## Cambios grandes

| Cambio | Estado en diciembre |
|---|---|
| **Paginar `GET /aportes` y la bitácora** | ❌ Pendiente. Las exportaciones y la búsqueda nuevas repiten el mismo patrón |
| **Actualizar Spring Boot 3.1** | ❌ Pendiente: siguen las 13 vulnerabilidades críticas |
| **Subir y bajar archivos por partes** | ❌ Pendiente |
| **Límite de pedidos por IP** | ❌ Pendiente: tampoco está en `deploy/nginx.prod.conf` |
| **Cifrar el título de los aportes** | ❌ Pendiente (para decidir con el equipo) |
| **Demo pública sin `DataSeeder`** | ✅ **Hecho:** `DataSeeder` eliminado |
| Revocar tokens al cambiar la contraseña | ⚠️ A medias: existe `token_version` pero no se usa |
| Enumeración de emails, mails en segundo plano | ❌ Pendiente |
| Rotación de backups y alerta de disco | ✅ **Hecho** (falta programar la alerta con cron en el servidor) |

## A tener en cuenta

- **El backend no admite más de una copia corriendo.** A los archivos en disco local y las tareas programadas se suma, desde diciembre, la **campana en tiempo real**, que guarda las conexiones en memoria. Ver [escalabilidad.md](escalabilidad.md).
- **Disco lleno = TRAMA caída.** Ahora hay alerta y rotación de backups, pero en `docker-compose.prod.yml` faltan la rotación de logs y la retención corta de binlogs. Ver [capacidad-50gb.md](capacidad-50gb.md).
- **Reconstruir las imágenes seguido**, aunque el código no cambie: la del frontend pasó de 63 a 80 vulnerabilidades críticas y altas en un mes sin tocar nada.
