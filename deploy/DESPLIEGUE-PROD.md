# Trama - despliegue y mantenimiento en produccion

## Estado

Configuracion de produccion implementada y validada en un entorno local con datos mock.

No se ha realizado un despliegue publico.

## 1. Requisitos del servidor

- VPS Linux con Docker Engine y Docker Compose.

- Dominio apuntando a la IP publica del VPS.

- Puertos 80 y 443 habilitados.

- Acceso SSH restringido a administradores.

- Espacio suficiente para base de datos, archivos y backups.

## 2. Configuracion inicial

1. Obtener una copia autorizada del repositorio.

2. Crear .env.prod a partir de .env.prod.example.

3. Configurar secretos exclusivos de produccion.

4. Utilizar exclusivamente datos mock durante las primeras pruebas.

5. Obtener el certificado TLS del dominio.

6. Preparar los certificados internos de OpenBao.

7. Crear el truststore PKCS12 del backend.

8. Verificar los permisos de archivos y directorios.

9. Configurar los tokens independientes del backend y del servicio de backups.

Los secretos deben permanecer fuera de Git.

## 3. Validacion

Antes de iniciar los servicios, ejecutar:

```bash

docker compose --env-file .env.prod -f docker-compose.prod.yml config --quiet

```

Comprobar:

- Que solo Nginx publique puertos.

- Que las claves privadas no esten en el repositorio.

- Que los volumenes tengan permisos adecuados.

- Que los certificados no esten vencidos.

- Que el backend se ejecute sin privilegios de root.

## 4. Inicio

Iniciar MySQL y OpenBao:

```bash

docker compose --env-file .env.prod -f docker-compose.prod.yml up -d mysql openbao

```

Si es una instalacion nueva, inicializar OpenBao una sola vez siguiendo OPENBAO-PROD.md.

Desbloquear OpenBao de forma segura y comprobar que su estado sea healthy.

Iniciar el backend, frontend y proxy:

```bash

docker compose --env-file .env.prod -f docker-compose.prod.yml up -d backend frontend proxy

```

Verificar el estado de los servicios:

```bash

docker compose --env-file .env.prod -f docker-compose.prod.yml ps

```

## 5. Backups y recuperacion

El servicio de backups utiliza:

- MySQL para exportar la base de datos.

- El volumen persistente de archivos adjuntos.

- OpenBao mediante HTTPS y validacion de la CA interna.

- Una politica y un token independientes del backend.

- Cifrado AES-256 mediante GPG.

Generar un backup:

```bash

docker compose --env-file .env.prod -f docker-compose.prod.yml --profile backup run --rm --no-deps backup

```

Los archivos cifrados se almacenan en backups/.

Realizar una restauracion de prueba:

```bash

docker compose --env-file .env.prod -f docker-compose.prod.yml --profile backup run --rm --no-deps --entrypoint sh backup /scripts/restaurar.sh NOMBRE\_DEL\_BACKUP

```

La restauracion de prueba utiliza la base trama\_restaurada y un directorio independiente para los archivos adjuntos.

No utilizar --sobrescribir-real durante las pruebas.

OpenBao debe respaldarse adicionalmente mediante snapshots de Raft.

## 6. Actualizaciones

1. Confirmar que los tests y CI aprobaron los cambios.

2. Generar y verificar un backup recuperable.

3. Registrar las versiones actuales.

4. Aplicar las actualizaciones aprobadas.

5. Recrear solo los servicios necesarios.

6. Verificar funcionamiento y revisar logs.

7. Ante fallas, aplicar el procedimiento de recuperacion.

No eliminar volumenes persistentes durante una actualizacion.

## 7. Mantenimiento

- Supervisar disponibilidad, errores y uso de disco.

- Revisar logs sin publicar contrasenas ni tokens.

- Renovar certificados antes de su vencimiento.

- Revisar permisos y credenciales.

- Ejecutar backups periodicos y comprobar su restauracion.

- Mantener copias protegidas fuera del servidor.

- Aplicar actualizaciones de seguridad planificadas.

El script backup-diario.bat corresponde al entorno de desarrollo. La automatizacion de produccion debe configurarse en el VPS.

## 8. Validaciones locales realizadas

- Validacion de Docker Compose.

- Inicio correcto de MySQL, OpenBao, backend, frontend y proxy.

- Redireccion HTTP a HTTPS.

- Acceso HTTPS con certificado local de prueba.

- Backend ejecutado como usuario no root.

- OpenBao con TLS y desbloqueo mediante tres de cinco claves.

- Persistencia de MySQL y OpenBao tras reinicios.

- Registro, verificacion de correo e inicio de sesion.

- Generacion de backup cifrado.

- Restauracion de prueba de MySQL.

- Coincidencia de cantidad de registros en las 29 tablas.

- Generacion de snapshot de OpenBao.

- Verificacion SHA-256 de la copia del snapshot.

## 9. Pendientes antes del despliegue publico

- Confirmar disponibilidad del VPS y dominio.

- Configurar certificados definitivos y renovacion.

- Configurar correo de produccion.

- Verificar la renovacion automatica de tokens.

- Confirmar la rotacion de credenciales expuestas durante las pruebas.

- Completar la separacion de secretos y credenciales de backups.

- Probar recuperacion de OpenBao en un entorno aislado.

- Probar restauracion con archivos adjuntos.

- Automatizar los backups de produccion.

- Revisar las vulnerabilidades detectadas en dependencias del frontend.

- Validar permisos y funcionamiento en el servidor definitivo.

Hasta completar las verificaciones correspondientes, el entorno no esta habilitado para almacenar datos reales.
