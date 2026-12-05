# Trama - certificados TLS de produccion

## 1. HTTPS publico

El proxy Nginx espera estos archivos:

```text

deploy/private/https/fullchain.pem

deploy/private/https/privkey.pem

```

- Usar un certificado valido para el dominio real de Trama.

- Configurar su renovacion automatica.

- Mantener la clave privada fuera de Git.

- Restringir los permisos de los archivos.

- No utilizar certificados autofirmados para el sitio publico.

- Redirigir las solicitudes HTTP a HTTPS.

Los certificados autofirmados se permiten exclusivamente para pruebas locales.

## 2. HTTPS interno de OpenBao

OpenBao espera:

```text

deploy/private/openbao/server.crt

deploy/private/openbao/server.key

deploy/private/openbao/ca.crt

```

- Emitir el certificado desde una CA interna controlada.

- Incluir el nombre DNS openbao en el campo SAN.

- Proteger la clave privada server.key.

- Utilizar TLS 1.2 o superior.

- No desactivar la validacion TLS.

- Mantener la clave privada de la CA fuera de los contenedores.

## 3. Confianza del backend

El backend espera:

```text

deploy/private/openbao/truststore.p12

```

- Importar el certificado publico de la CA interna al truststore PKCS12.

- Proteger el truststore con una contrasena.

- Configurar PROD\_OPENBAO\_TRUSTSTORE\_PASSWORD en el entorno privado.

- Verificar que el usuario no root pueda leer el archivo.

## 4. Confianza del servicio de backups

El servicio de backups se conecta mediante:

```text

https://openbao:8200

```

La CA interna se monta como archivo de solo lectura:

```text

/certs/ca.crt

```

La variable CURL\_CA\_BUNDLE permite que curl valide el certificado de OpenBao.

No utilizar opciones que deshabiliten la validacion de certificados.

## 5. Reglas de seguridad

- No subir claves privadas, truststores ni contrasenas a GitHub.

- No reutilizar certificados ni secretos de desarrollo.

- No crear archivos privados vacios como reemplazo de certificados.

- Verificar permisos, identidad del servidor y caducidad.

- Probar las conexiones TLS antes de utilizar datos reales.

## 6. Validaciones locales realizadas

- Generacion de certificado HTTPS local para localhost.

- Redireccion HTTP a HTTPS.

- Respuesta correcta del proxy mediante HTTPS.

- Generacion de CA interna para OpenBao.

- Certificado interno con SAN DNS openbao.

- Creacion de truststore PKCS12.

- Conexion del backend no root con OpenBao mediante TLS.

- Conexion del servicio de backups con OpenBao mediante validacion de la CA.

- Verificacion de exclusion de archivos privados mediante Git.

## 7. Pendientes de despliegue

- Confirmar dominio publico y servidor VPS.

- Obtener certificado HTTPS publico.

- Configurar renovacion automatica del certificado.

- Emitir certificados internos definitivos.

- Verificar montajes y permisos en el VPS.

- Probar explicitamente el rechazo de certificados no confiables.

- Validar HTTPS desde una conexion externa.

La validacion local no reemplaza las pruebas sobre el dominio y servidor definitivos.
