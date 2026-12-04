# Trama - despliegue y mantenimiento en produccion

## Estado
Configuracion preparada, pendiente de validacion.
No se ha realizado un despliegue publico.

## 1. Requisitos del servidor
- VPS Linux con Docker Engine y Docker Compose.
- Dominio apuntando a la IP publica del VPS.
- Puertos 80 y 443 habilitados para HTTPS.
- Acceso SSH restringido a administradores.
- Espacio suficiente para base de datos, archivos y backups.

## 2. Configuracion inicial
1. Obtener una copia autorizada del repositorio.
2. Completar .env.prod con secretos exclusivos de produccion.
3. No utilizar datos reales durante las primeras pruebas.
4. Obtener el certificado TLS del dominio.
5. Preparar los certificados internos de OpenBao.
6. Crear el truststore del backend.
7. Verificar los permisos de archivos y directorios.

Los secretos deben permanecer fuera de Git.

## 3. Validacion
Antes de iniciar los servicios, ejecutar:

docker compose --env-file .env.prod -f docker-compose.prod.yml config --quiet

Comprobar:
- Que solo Nginx publique puertos.
- Que las claves privadas no esten en el repositorio.
- Que los volumenes tengan permisos adecuados.
- Que los certificados no esten vencidos.

## 4. Inicio

1. Iniciar MySQL y OpenBao:

   docker compose --env-file .env.prod -f docker-compose.prod.yml up -d mysql openbao

2. Si es una instalación nueva, inicializar OpenBao una sola vez,
   siguiendo OPENBAO-PROD.md.

3. Desbloquear OpenBao de forma segura.
   Comprobar que su estado sea healthy.

4. Iniciar el backend, frontend y proxy:

docker compose --env-file .env.prod -f docker-compose.prod.yml up -d backend frontend proxy

## 5. Actualizaciones
1. Confirmar que los tests y CI aprobaron los cambios.
2. Generar y verificar un backup recuperable.
3. Registrar las versiones actuales.
4. Aplicar las actualizaciones aprobadas.
5. Recrear solo los servicios necesarios.
6. Verificar funcionamiento y revisar logs.
7. Ante fallas, aplicar el procedimiento de recuperacion.

No eliminar volumenes persistentes durante una actualizacion.

## 6. Mantenimiento
- Supervisar disponibilidad, errores y uso de disco.
- Revisar logs sin publicar contrasenas ni tokens.
- Renovar los certificados antes de su vencimiento.
- Revisar periodicamente permisos y credenciales.
- Ejecutar backups y comprobar su restauracion.
- Aplicar actualizaciones de seguridad planificadas.

## 7. Limitaciones pendientes
- Contratar o habilitar un VPS.
- Configurar el dominio y certificado publico.
- Validar Docker Compose y los permisos reales.
- Probar inicializacion y desbloqueo de OpenBao.
- Probar actualizacion y restauracion de backups.

Hasta completar estas pruebas, el entorno no esta
habilitado para almacenar datos reales.
