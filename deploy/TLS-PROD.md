# Trama - certificados TLS de produccion

## 1. HTTPS publico

El proxy Nginx espera estos archivos en el servidor:

deploy/private/https/fullchain.pem
deploy/private/https/privkey.pem

- Usar un certificado valido para el dominio real de Trama.
- Configurar su renovacion automatica.
- Mantener la clave privada fuera de Git y restringir sus permisos.
- No utilizar certificados autofirmados para el sitio publico.

## 2. HTTPS interno de OpenBao

OpenBao espera:

deploy/private/openbao/server.crt
deploy/private/openbao/server.key
deploy/private/openbao/ca.crt

- Emitir el certificado desde una CA interna controlada.
- Incluir el nombre DNS "openbao" en el campo SAN del certificado.
- Proteger la clave privada server.key.
- No desactivar la validacion TLS.

## 3. Confianza del backend

El backend espera:

deploy/private/openbao/truststore.p12

- Importar el certificado publico de la CA interna al truststore PKCS12.
- Proteger el truststore con una contrasena.
- Configurar PROD_OPENBAO_TRUSTSTORE_PASSWORD en el entorno privado.
- Verificar que el usuario no root del backend pueda leer el archivo.

## 4. Reglas de seguridad

- No subir certificados privados, claves ni contrasenas a GitHub.
- No reutilizar certificados ni secretos del entorno de desarrollo.
- No crear archivos privados vacios como reemplazo de certificados.
- Verificar permisos, identidad del servidor y caducidad.
- Probar la conexion TLS antes de utilizar datos reales.

## 5. Pendiente de despliegue

- Confirmar dominio publico y servidor VPS.
- Obtener certificado HTTPS publico y configurar renovacion.
- Emitir certificado interno de OpenBao.
- Crear el truststore PKCS12 del backend.
- Verificar los montajes y permisos con Docker.
- Probar HTTPS y el rechazo de certificados no confiables.
