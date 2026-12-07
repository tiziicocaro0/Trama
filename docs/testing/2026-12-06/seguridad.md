# Seguridad

[← Volver al resumen](README.md) · Cómo arreglarlas: [remediacion.md](remediacion.md) · Campaña anterior: [2026-11-06](../2026-11-06/seguridad.md)

Se volvió a revisar cada hallazgo de noviembre contra la rama `testing` actualizada (todo `develop` al 6 de diciembre), y se revisaron las funciones nuevas. Lo marcado como **verificado** se comprobó con pedidos reales; el resto, leyendo el código.

![Estado de los hallazgos de seguridad](graficos/hallazgos-estado.svg)

## Resumen

| | Noviembre | Diciembre |
|---|---|---|
| Hallazgos de código y configuración (C1-C9, D1-D6) | 15 abiertos | **4 resueltos · 4 a medias · 7 abiertos** |
| Hallazgos nuevos | — | 2 (N1 y N2) |
| Vulnerabilidades críticas en la imagen del backend | 13 | 13 |
| Críticas y altas en la imagen del frontend | 63 | **80** (la imagen base no se actualizó y aparecieron 17 nuevas) |

## Lo que se arregló

| # | Hallazgo de noviembre | Cómo se resolvió | Verificación |
|---|---|---|---|
| D1 | MySQL y el backend abiertos a internet | `127.0.0.1` en el compose de desarrollo; en el de producción **solo se publica nginx** (80 y 443) | Lectura de `docker-compose.yml` y `docker-compose.prod.yml` |
| D2 | Demo con cuentas de contraseña fija | `DataSeeder` eliminado; ya no existe `Trama1234!` en el código | Búsqueda en el código |
| D6 | Backups sin rotación | Guarda los últimos 7 y puede copiarlos fuera (`BACKUP_COPIA_DIR`) | Lectura de `backup/backup.sh` |
| C3 | Errores `500` sin registrar | `handleUnexpected` los registra (`log.error`) | Lectura del código |

Fuera de esta lista también se resolvieron las ediciones simultáneas que daban `500` (**verificado**, ver [funciones-nuevas.md](funciones-nuevas.md#bloqueo-optimista-al-editar)). Y hay **HTTPS** en producción (`deploy/nginx.prod.conf`, con TLS 1.2 y 1.3), y la imagen del backend ya corre **sin root** (`USER` en `backend/Dockerfile`).

## Lo que quedó a medias

| # | Hallazgo | Qué hay | Qué falta |
|---|---|---|---|
| C5 | El JWT sigue valiendo al cambiar la contraseña | Columna `usuario.token_version`, con el comentario "al sumarle 1, todos los tokens anteriores dejan de valer" | **No se usa:** no viaja en el JWT, el filtro no la compara y nada la incrementa. Cambiar la contraseña sigue sin cerrar las sesiones |
| C8 | Tipo real del archivo y `nosniff` en la foto | `ValidadorTipoArchivo` revisa el contenido real del archivo | La cabecera `nosniff` en `CuentaController.foto` sigue faltando. Y la validación **lee el archivo entero**, lo que mantiene la falla de memoria ([casos-limite.md](casos-limite.md#archivos-adjuntos-siguen-fallando)) |
| D3 | Logs sin rotación | Rotación en `docker-compose.yml` | **Falta en `docker-compose.prod.yml`**, que es el que se usa en el servidor |
| D4 | Contenedores como root | El backend ya usa `USER` | El frontend (`nginx:1.27-alpine`) sigue como root |

## Lo que sigue abierto

| # | Hallazgo | Gravedad | Estado en diciembre |
|---|---|---|---|
| C1 | **Se puede saber si un email está registrado** | Media | **Verificado, igual que en noviembre:** login con contraseña incorrecta, mediana de **88 ms** si el email existe y **5 ms** si no (nov: 91 y 5). Después de 5 intentos el mensaje cambia a `CUENTA_BLOQUEADA` solo si el email existe. `/recuperar`: 10 contra 6 ms |
| C2 | **Sin límite de pedidos por IP** en `/api/auth/*` | Media-alta | **Verificado:** la tormenta de logins deja al backend sin responder ([casos-limite.md](casos-limite.md#tormenta-de-logins-igual)). Tampoco hay `limit_req` en `deploy/nginx.prod.conf` |
| C4 | Título del aporte sin cifrar | Media | Sin cambios: `aporte.titulo` y `aporte_version.titulo` no usan `CifradoConverter` |
| C6 | Contraseñas de más de 72 bytes (CVE-2025-22228) | Baja | Sin cambios: `RegisterRequest` y `RestablecerContrasenaRequest` no tienen largo máximo |
| C7 | Código de recuperación adivinable con paciencia | Baja | Sin cambios: 6 dígitos, 5 intentos por código, un código nuevo por minuto |
| C9 | Mails dentro del pedido | Baja | Sin cambios: no hay `@Async` |
| D5 | nginx sin cabeceras de seguridad | Baja | Ni el nginx del frontend ni el de producción mandan `Content-Security-Policy`, `X-Frame-Options`, `Strict-Transport-Security` (HSTS) ni `server_tokens off`. Con HTTPS en producción, **HSTS pasa a ser lo más importante** de esta lista |

![Tiempo de respuesta según si el email existe](graficos/enumeracion.svg)

## Hallazgos nuevos

| # | Hallazgo | Gravedad | Detalle |
|---|---|---|---|
| N1 | **El webhook de Mercado Pago no controla la antigüedad de la notificación** | Media | La firma está bien validada (HMAC-SHA256, comparación en tiempo constante), pero el `ts` no se compara con la hora actual: una notificación válida capturada se puede reenviar más tarde. Ver [funciones-nuevas.md](funciones-nuevas.md#webhook-de-mercado-pago) |
| N2 | **Exportaciones sin límite de concurrencia** | Baja-media | Cada exportación a PDF pide ~43 MB y mucha CPU. Varias pedidas a la vez sobre perfiles grandes saturan un servidor chico: es una forma de denegación de servicio para cualquier miembro de un proyecto |

## Dependencias (Trivy)

![Vulnerabilidades por imagen: noviembre y diciembre](graficos/trivy-nov-dic.svg)

| Imagen | Críticas | Altas | Medias | Bajas | Cambio |
|---|---|---|---|---|---|
| `trama-backend` nov | 13 | 39 | 92 | 15 | |
| `trama-backend` dic | **13** | 37 | 173 | 23 | Igual en críticas: se fueron 2 del sistema operativo (la base se reconstruyó); las de Java siguen todas |
| `trama-frontend` nov | 3 | 60 | 100 | 46 | |
| `trama-frontend` dic | 3 | **77** | 109 | 49 | **17 nuevas** en Alpine: busybox, libxml2, libxslt, expat |

![Vulnerabilidades por imagen y gravedad (diciembre)](graficos/trivy.svg)

- **Backend:** Spring Boot sigue en **3.1.11**, sin soporte. Siguen aplicando las mismas de noviembre (BCrypt de 72 bytes, denegación de servicio en subidas *multipart* de Tomcat, y las marcadas "a revisar"). La librería nueva de PDF (**OpenPDF 2.2.2**) no tiene vulnerabilidades conocidas.
- **Frontend:** `nginx:1.27-alpine` no se actualizó, y en un mes aparecieron 17 vulnerabilidades altas nuevas en sus paquetes. **Se resuelve reconstruyendo con una versión actual de la imagen base**, sin tocar código. Es el ejemplo de por qué conviene reconstruir las imágenes seguido aunque el código no cambie.

El detalle de cada CVE del backend y si aplica a TRAMA está en el [informe de noviembre](../2026-11-06/seguridad.md#dependencias-trivy): no cambió.
