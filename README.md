# Trama

![CI Trama](https://github.com/tiziicocaro0/Trama/actions/workflows/ci.yml/badge.svg?branch=develop)

Trama es una plataforma colaborativa diseñada para mejorar la comunicación y el seguimiento interdisciplinario de niños con Trastorno del Espectro Autista (TEA).

Su objetivo es centralizar la información relevante de cada niño y facilitar el intercambio de observaciones, avances y orientaciones entre familias, profesionales de la salud y educadores, promoviendo un acompañamiento integral y coordinado.

## Tecnologías utilizadas

### Backend
- Java 21
- Spring Boot
- Maven

### Frontend
- Node.js y npm
- Framework pendiente de configuración

### Herramientas e infraestructura
- Git y GitHub
- GitHub Actions (CI)
- Docker y Docker Compose
- Visual Studio Code

## Requisitos previos

Para trabajar con el proyecto se necesita:

- Git instalado
- Java JDK 21
- Node.js y npm
- Docker Desktop
- Visual Studio Code u otro IDE compatible

## Estructura del proyecto

```text
Trama/
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
├── frontend/
└── README.md
```

- `backend/`: aplicación desarrollada con Spring Boot y Maven.
- `frontend/`: interfaz de usuario.
- `.github/workflows/`: configuración de integración continua.
- `README.md`: documentación del proyecto.

**Nota:** el proyecto base del frontend todavía está en preparación.

**Para levantar TODO:** docker compose --profile demo up -d --build 
El enlace: https://dinghy-aide-snuggle.ngrok-free.dev

## Clonar el repositorio

Para descargar el proyecto por primera vez:

1. Abrir una terminal en la carpeta donde se desea guardar el proyecto.
2. Ejecutar:

```bash
git clone https://github.com/tiziicocaro0/Trama.git
```

3. Ingresar a la carpeta del proyecto:

```bash
cd Trama
```

4. Cambiar a la rama principal de desarrollo:

```bash
git switch develop
```

5. Abrir el proyecto en Visual Studio Code:

```bash
code .
```

## Flujo de trabajo con Git y GitHub

Para mantener el código organizado y evitar modificaciones accidentales en las ramas principales, el equipo utiliza un flujo de trabajo basado en ramas y Pull Requests.

### Ramas principales

- `main`: contiene la versión estable del proyecto.
- `develop`: rama predeterminada donde se integran los desarrollos.
- `feature/*`: ramas destinadas a nuevas funcionalidades.
- `fix/*`: ramas para corrección de errores.
- `chore/*`: ramas para tareas técnicas, mantenimiento y configuración.

### Reglas de trabajo

1. No realizar commits ni pushes directamente sobre `main` o `develop`.
2. Crear una rama de trabajo a partir de `develop` para cada tarea.
3. Realizar los cambios y commits en la rama correspondiente.
4. Subir la rama al repositorio remoto.
5. Crear un Pull Request hacia `develop`.
6. Solicitar la revisión de otro integrante del equipo.
7. Verificar que los tests automáticos se ejecuten correctamente.
8. Fusionar el Pull Request únicamente cuando esté aprobado y las verificaciones hayan pasado.
9. Integrar los cambios de `develop` a `main` mediante un Pull Request cuando se prepare una versión estable.

### Ejemplo: crear una rama de trabajo

Primero, actualizar `develop`:

```bash
git switch develop
git pull origin develop
```

Crear una rama para una nueva funcionalidad:

```bash
git switch -c feature/login
```

Realizar los cambios correspondientes y guardarlos:

```bash
git add .
git commit -m "feat: implementar login"
```

Subir la rama a GitHub:

```bash
git push -u origin feature/login
```

Finalmente, ingresar a GitHub y crear un Pull Request desde `feature/login` hacia `develop`.

### Flujo de integración

```text
develop
   |
   | Crear rama de trabajo
   v
feature/nombre-tarea
   |
   | Desarrollo y commits
   v
Pull Request hacia develop
   |
   | Revisión + tests
   v
develop
   |
   | Validación de versión estable
   v
Pull Request hacia main
   |
   | Revisión + tests
   v
main
```

## Protección de ramas

Las ramas `main` y `develop` tienen configuradas reglas de protección en GitHub.

Estas reglas establecen:

- Los cambios deben incorporarse mediante Pull Requests.
- Se requiere al menos una aprobación para fusionar cambios.
- Se bloquean los force pushes.
- Se restringe la eliminación de las ramas protegidas.

Las reglas deben respetarse incluso cuando un integrante tenga permisos de administración.

## Integración continua (CI)

Trama utiliza GitHub Actions para ejecutar verificaciones automáticas sobre los Pull Requests dirigidos a `develop` y `main`.

El workflow se encuentra en:

`.github/workflows/ci.yml`

### Backend

Se utiliza Maven para ejecutar los tests:

```bash
./mvnw test
```

En Windows, el comando equivalente es:

```powershell
.\mvnw.cmd test
```

### Frontend

El workflow está preparado para ejecutar:

```bash
npm ci
npm run lint
npm test
```

Los comandos definitivos se verificarán cuando esté disponible el proyecto frontend.

### Estado de la CI

- **Backend:** el CI levanta un MySQL de prueba y corre todos los tests en cada Pull Request.
- **Frontend:** el job se activa automáticamente cuando exista `frontend/package.json`.

### Configuración de Git Hooks

Trama usa un hook local `pre-push` que corre **los mismos pasos que el CI** antes de subir cambios, para no enterarse recién en el Pull Request de que algo falla.

#### Activación

Cada integrante debe activarlo **una vez** por cada copia local del repositorio. Desde la carpeta raíz de Trama:

```bash
git config core.hooksPath .githooks
```

#### Requisitos

- MySQL levantado: `docker compose up -d`
- Archivo `.env` en la raíz (copiado de `.env.example` y completado), con `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` y `JWT_SECRET`. El hook lo lee solo.
- Java 21 y Node 22, las mismas versiones del CI (si no coinciden, el hook avisa).

#### Funcionamiento

Primero hace `git fetch origin develop` y revisa que la rama que se sube **contenga todo el develop actual**. Si le faltan commits, cancela el push y pide `git merge origin/develop`. Así los tests prueban la rama tal como va a quedar después del merge, y no contra un develop viejo. Con varios PR abiertos, cada vez que se mergea uno, los demás tienen que traer develop antes de volver a pushear. Los push directos a `develop` o `main` no pasan por este chequeo, y si no hay conexión solo se avisa.

Después mira qué cambió entre los commits que se suben y llama a `scripts/verificar-ci.sh`:

| Si cambia… | Se corre |
| --- | --- |
| `backend/` | Se recrea la base `trama_test` **vacía** (como en el CI) y se corre `./mvnw -B clean test` |
| `frontend/` | `npm run lint` (ESLint + `check:estilos`) y `npm test -- --run` |
| `frontend/package.json` o `package-lock.json` | Además, `npm ci`, que falla si el lock no coincide con `package.json` |
| `.github/` | Backend y frontend |

En todos los casos se buscan marcadores de conflicto (`<<<<<<<` / `>>>>>>>`) olvidados. Si algo falla, el push se cancela.

También se puede correr a mano en cualquier momento:

```bash
sh scripts/verificar-ci.sh              # todo
sh scripts/verificar-ci.sh --backend    # solo backend
sh scripts/verificar-ci.sh --frontend   # solo frontend
```

**Nota:** el hook verifica tu copia de trabajo, así que conviene pushear con todo commiteado. Complementa los checks obligatorios de los Pull Requests, no los reemplaza.

## Despliegue local con Docker Compose

El proyecto cuenta con un entorno de prueba que permite levantar MySQL y el backend Spring Boot mediante Docker Compose, sin necesidad de iniciar manualmente cada servicio.

### 1. Requisitos

- Tener Docker Desktop instalado y en funcionamiento.
- Estar ubicado en la carpeta raíz del repositorio.
- Contar con el archivo `.env` configurado.

Si todavía no existe `.env`, copiar `.env.example` y completar las variables:

```env
MYSQL_PASSWORD=
MYSQL_ROOT_PASSWORD=
JWT_SECRET=
TRAMA_CRYPTO_KEY=
TRAMA_BACKUP_KEY=
```

`TRAMA_CRYPTO_KEY` y `TRAMA_BACKUP_KEY` son las claves de cifrado (AES-256, en Base64). Se generan una vez con `openssl rand -base64 32`, cada una por separado: tienen que ser distintas. Las variables `OPENBAO_*` las agrega solo `openbao/inicializar.sh` (ver la sección 9).

Las contraseñas y claves deben mantenerse privadas. El archivo `.env` no debe subirse al repositorio.

### 2. Levantar los servicios

Desde la raíz del proyecto, ejecutar:

```bash
docker compose --profile app up -d --build
```

Este comando construye la imagen del backend e inicia MySQL y el backend.

> **OpenBao:** el backend en Docker pide sus claves a OpenBao. La primera vez hay que inicializarlo, y después de cada reinicio hay que abrirlo: ver la [sección 9](#9-openbao-claves-de-cifrado). Mientras OpenBao esté sellado, el backend espera y no arranca.

> `docker compose up -d` (sin `--profile app`) levanta **solo MySQL**, que es lo que se usa para desarrollar con el backend corriendo desde el IDE. Así no chocan en el puerto 4002.

### 3. Comprobar el funcionamiento

Para consultar el estado de los contenedores:

```bash
docker compose ps
```

Para comprobar que Spring Boot está funcionando, acceder a:

http://localhost:4002/actuator/health

El resultado esperado es una respuesta HTTP 200:

```json
{"status":"UP"}
```

También se pueden consultar los registros del backend:

```bash
docker compose logs --tail=80 backend
```

### 4. Accesos del entorno local

| Servicio | Dirección |
|---|---|
| Backend | http://localhost:4002 |
| Estado del backend | http://localhost:4002/actuator/health |
| MySQL | localhost:3307 |

### 5. Detener los servicios

```bash
docker compose --profile app stop
```

Este comando detiene los contenedores sin eliminar los datos persistentes: la base (volumen `trama-mysql-data`) y los archivos adjuntos (volumen `trama-uploads`).

No utilizar `docker compose down -v`, ya que elimina también los volúmenes: se pierden la base **y** los archivos.

### 6. Archivos adjuntos

El backend guarda los archivos adjuntos cifrados en `/app/uploads`, dentro de su contenedor. Esa carpeta es el volumen persistente `trama-uploads`: los archivos no se pierden al reiniciar o reconstruir el contenedor.

| Dónde corre el backend | Carpeta de archivos |
|---|---|
| Docker Compose (`--profile app`) | `/app/uploads`, en el volumen `trama-uploads` |
| Desde el IDE o con `./mvnw` | `backend/uploads/`, ignorada por git. Se puede cambiar con `UPLOADS_DIR` en el `.env` |

Para ver los archivos guardados (cada uno tiene un nombre UUID y está cifrado):

```bash
docker exec trama-backend ls -la /app/uploads
```

La base y los archivos van juntos: la tabla `archivo` guarda el nombre de cada uno. Para respaldar o mover el entorno, siempre hay que copiar los dos volúmenes a la vez.

### 7. Backups cifrados

Un backup guarda **juntos** la base y los archivos adjuntos, en un solo archivo cifrado con AES-256. La clave (`TRAMA_BACKUP_KEY`) la pide a OpenBao, así que OpenBao tiene que estar abierto (ver la sección 9).

Hacer un backup (MySQL y OpenBao tienen que estar levantados):

```bash
docker compose --profile backup run --rm backup
```

Queda en `backups/trama-AAAAMMDD-HHMMSS.tar.gz.gpg`, carpeta ignorada por git. Se guardan solo los últimos 7 (`BACKUPS_A_MANTENER` en el `.env`): después de cada backup exitoso se borran los más viejos. Si `BACKUP_COPIA_DIR` apunta a otro disco o a una carpeta sincronizada fuera del servidor, cada backup se copia también ahí y se rota igual. Como van cifrados, se pueden guardar en cualquier lado.

Restaurar en una base de **prueba** (`trama_restaurada`), sin tocar los datos reales:

```bash
docker compose --profile backup run --rm --entrypoint sh backup \
    /scripts/restaurar.sh trama-AAAAMMDD-HHMMSS.tar.gz.gpg
```

Para restaurar sobre la base y los archivos **reales**, agregar `--sobrescribir-real` al final.

⚠️ Guardar las claves **fuera** de los backups: sin `TRAMA_BACKUP_KEY` el backup no se puede abrir, y sin `TRAMA_CRYPTO_KEY` los campos sensibles de la base restaurada no se pueden leer.

**Disco lleno.** Si el disco se llena, MySQL deja de guardar y TRAMA no se recupera sola. Los logs de Docker rotan solos (5 archivos de 10 MB por servicio) y MySQL guarda 7 días de binlogs. En el servidor, `scripts/alerta-disco.sh` revisa el disco de Docker y el de `backups/` y, si alguno pasa el 80 %, manda un mail a `ALERTA_DISCO_EMAIL` (del `.env`) con el SMTP de TRAMA. Se programa con cron, por ejemplo cada hora: `0 * * * * sh /ruta/a/trama/scripts/alerta-disco.sh >> /var/log/trama-disco.log 2>&1`.

### 8. Actualizar los contenedores

Después de traer cambios de `develop` que tocan el `docker-compose.yml`, el `Dockerfile` o el backend:

```bash
docker compose --profile app up -d --build
```

Los contenedores se recrean con la configuración nueva y los datos de los volúmenes se mantienen.

### 9. OpenBao (claves de cifrado)

OpenBao es el KMS de TRAMA: guarda `TRAMA_CRYPTO_KEY`, `TRAMA_BACKUP_KEY`, `JWT_SECRET` y la contraseña del correo, y se los entrega al backend en Docker y al backup. Cómo está armado y cómo funciona: [docs/plan-openbao.md](docs/plan-openbao.md).

**La primera vez** (una sola vez por entorno):

```bash
docker compose --profile app up -d openbao
sh openbao/inicializar.sh
```

Carga tus claves del `.env` en OpenBao y agrega al `.env` la clave de apertura y los tokens (`OPENBAO_*`).

**Después de reiniciar la Mac, Docker o el contenedor**, OpenBao arranca sellado. Para abrirlo:

```bash
sh openbao/abrir.sh
```

También renueva el token del backend por 32 días. El backend arranca solo cuando OpenBao queda abierto.

**Si ya tenías OpenBao de antes, o si cambiás `JWT_SECRET` o `SPRING_MAIL_PASSWORD` en el `.env`** (P21):

```bash
sh openbao/actualizar-secretos.sh
docker compose --profile app up -d --force-recreate backend
```

Nunca toca `TRAMA_CRYPTO_KEY` ni `TRAMA_BACKUP_KEY`.

**Si `abrir.sh` avisa que el token venció** (pasó más de un mes sin abrirlo):

```bash
sh openbao/nuevo-token.sh
docker compose --profile app up -d --force-recreate backend
```

⚠️ Para tener en cuenta:
- Desde el IDE, con `./mvnw` y en los tests, OpenBao **no se usa**: las claves salen del `.env`.
- `TRAMA_CRYPTO_KEY` **no se cambia nunca sola**: tiene que ser la misma en el `.env` y en OpenBao.
- `docker compose down -v` borra el volumen de OpenBao. Las claves siguen en el `.env`: se recupera borrando las líneas `OPENBAO_*` del `.env` y volviendo a correr `inicializar.sh`.
- El `.env` tiene la llave de todo: nunca se sube ni se comparte.

**Estado actual:** el despliegue mediante Docker Compose incluye MySQL y Spring Boot. La incorporación del frontend con Nginx queda pendiente hasta que el equipo integre su estructura en `develop`.

### 10. Demo para testers (ngrok)

Para que otras personas prueben TRAMA desde su navegador, el perfil `demo` levanta todo con un solo comando: MySQL, el back, el front compilado y un túnel de ngrok con el dominio fijo de TRAMA.

```powershell
.\demo.cmd
```

El script levanta los contenedores, espera a que el back responda y al final muestra el link de `NGROK_URL` y lo abre en el navegador (`-SinAbrir` para que no lo abra). La primera vez tarda unos minutos porque compila el back y el front. Sin el script, el equivalente es `docker compose --profile demo up -d --build`, pero no avisa cuándo está lista. Mientras la PC esté prendida, cualquiera puede entrar desde otra computadora o un celular. La primera vez, ngrok muestra una advertencia con el botón *Visit Site*.

Antes de usarlo, el `.env` necesita:

| Variable | Para qué |
|---|---|
| `NGROK_AUTHTOKEN` | Token de la cuenta de ngrok de TRAMA. Es secreto, como el resto del `.env`. |
| `NGROK_URL` | El dominio fijo de esa cuenta (`https://...ngrok-free.dev`). |
| `APP_URL` | El mismo dominio, para los links de los mails. |
| `INVITACION_URL_BASE` | El mismo dominio terminado en `/invitaciones`. |
| `SPRING_MAIL_PASSWORD` | Sin ella no llega el código del registro. |

Cómo funciona:

- **`backend-demo`** usa el perfil `dev` con las claves del `.env`. Comparte la base y la carpeta `backend/uploads` con el back que se corre con `mvnw`, así que se ven los mismos datos en los dos modos. No corren los dos a la vez: hay que frenar el back de `mvnw` antes de levantar la demo.
- **`frontend-demo`** sirve el front compilado con nginx, que reenvía `/api` al back que indique `DEMO_BACKEND_URL` (por defecto, `backend-demo`). Para el navegador, front y back son el mismo dominio, así que no hace falta tocar CORS.
- **`ngrok`** expone `frontend-demo` en `NGROK_URL`. El panel con los pedidos que entran está en http://localhost:4040.

Para probar en la misma PC sin pasar por el túnel: http://localhost:4173.

**Si el mail no sale desde Docker** (el log de `backend-demo` muestra `MailSendException ... Read timed out`): algunas redes, como las de instituciones, bloquean el SMTP. Para probar si es eso, el back puede correr en Windows con `mvnw` y Docker levantar solo el front y ngrok, apuntando a ese back:

```powershell
.\demo.cmd -BackEnWindows
```

El script levanta MySQL, abre el back en otra ventana, espera a que responda, levanta el front y ngrok y muestra el link. A mano son tres pasos: `docker compose up -d --wait mysql`, el back con `mvnw` y, con `DEMO_BACKEND_URL=http://host.docker.internal:4002`, `docker compose --profile demo up -d --build frontend-demo ngrok`.

Para ver qué pasa en el back:

```bash
docker compose logs -f backend-demo
```

Para apagar la demo sin perder datos:

```bash
docker compose --profile demo stop
```

> El plan gratis de ngrok admite un túnel a la vez por cuenta y unas 20.000 visitas por mes. Coordinar quién levanta la demo. Los testers tienen que cargar datos inventados, nunca de un nene real.

## Ejecución local

### Backend

Cuando esté disponible el proyecto Spring Boot, se podrá iniciar desde la carpeta `backend` utilizando Maven Wrapper.

En Windows:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

#### 1. Variables de entorno

Copiar `.env.example` como `.env` en la raíz del repo y completar los valores:

```
MYSQL_PASSWORD=...
MYSQL_ROOT_PASSWORD=...
JWT_SECRET=...
TRAMA_CRYPTO_KEY=...
```

- `JWT_SECRET`: al menos 32 caracteres. Se genera con `openssl rand -base64 48`.
- `TRAMA_CRYPTO_KEY`: exactamente 32 bytes en base64. Se genera con `openssl rand -base64 32`. Ver [Seguridad de los datos](#seguridad-de-los-datos).

El `.env` nunca se sube al repo.

#### 2. Levantar MySQL

Con Docker Desktop abierto, desde la raíz:

```bash
docker compose up -d mysql
```

Conexión: `jdbc:mysql://localhost:3307/trama`, usuario `trama`, contraseña la de `MYSQL_PASSWORD`.

Para apagarlo: `docker compose stop`. Ojo: `docker compose down -v` borra los datos.

#### 3. Levantar el backend

```bash
cd backend
./mvnw spring-boot:run      # macOS / Linux
.\mvnw.cmd spring-boot:run  # Windows
```

### Datos de prueba (solo desarrollo)

La app no trae datos ficticios: ni el jar ni la imagen de Docker los incluyen. Para verla con un perfil completo (revisar la estética, mostrarla o grabar un video) hay un comando aparte que levanta el back con datos de prueba en otra base, `trama_prueba`. La base `trama` de todos los días no se toca.

**Cómo levantarla:** dos terminales.

```powershell
# Terminal 1, en la raíz del repo: el back con los datos de prueba
.\datos-prueba.cmd              # Windows (la primera vez o para volver a empezar: .\datos-prueba.cmd -Reiniciar)
sh scripts/datos-prueba.sh      # macOS / Linux (o: sh scripts/datos-prueba.sh --reiniciar)

# Terminal 2, en la carpeta frontend: el front como siempre
cd frontend
npm run dev
```

Después se abre `http://localhost:5173`. Sin `-Reiniciar` se conserva lo que hayas cambiado; con `-Reiniciar` se borra `trama_prueba` y se vuelve a cargar desde cero.

**Qué carga:** un solo niño, **Valentina (Valen)**, 8 años, 2.º grado en una escuela híbrida, con toda su red aportando. Cada persona carga en las secciones que le corresponden: 42 aportes entre fortalezas, intereses, comunicación, perfil sensorial, estrategias, rutinas, "si se desregula" y notas profesionales, con lugares, visibilidades y fechas variados. Dos rutinas vienen armadas paso a paso, una con pictogramas en algunos pasos, y en "En casa" hay cinco actividades que sugieren los profesionales, cada una vinculada a un interés de Valen. Para probar la vista simple, se activa desde Mi perfil. Cada persona de la red y la propia Valen tienen foto de perfil (imágenes ficticias, en `backend/src/test/resources/datosprueba/fotos/`). También hay pictogramas y PDFs como adjuntos y en la pestaña Recursos, varios "Yo también lo observé", comentarios con @menciones, una revisión pendiente, y un calendario con actividades semanales, cambios de rutina y reuniones de equipo (una ya hecha, con su acta).

**Usuarios**, todos con la contraseña `Trama1234!`:

| Email | Quién es | Rol en la red de Valen |
|---|---|---|
| `tutor@trama.test` | Laura Ruiz, la mamá | Tutora admin |
| `cotutor@trama.test` | Pablo Gómez, el papá | Co-tutor admin |
| `familiar@trama.test` | Elena Sosa, la abuela | Familiar (puede cargar) |
| `docente@trama.test` | María Díaz | Docente de primaria |
| `psico@trama.test` | Diego Torres | Psicólogo (salud) |
| `terapeuta@trama.test` | Sofía Ramos | Terapeuta ocupacional (salud) |

Con las cuentas `@trama.test`, los mails van a Mailpit (`http://localhost:8025`) y nunca a Gmail.

**Con cuentas reales (por ejemplo, para grabar un video):** en el `.env` de tu PC (nunca en el repo) agregá los mails que quieras usar y reiniciá los datos con `-Reiniciar`:

```
DATOS_PRUEBA_EMAIL_TUTOR=...      # reemplaza a Laura, tutora
DATOS_PRUEBA_EMAIL_DOCENTE=...    # reemplaza a María, docente
DATOS_PRUEBA_EMAIL_TERAPEUTA=...  # reemplaza a Sofía, terapeuta ocupacional
```

Entran con la contraseña `Trama1234!` y, como los mails son de verdad, funcionan recuperar contraseña e invitaciones (los mails salen por Gmail). Al cargar, esas cuentas reciben algunos avisos de "nota nueva"; las `@trama.test` nunca reciben mails.

**Cómo funciona:** el código vive en `backend/src/test/java/com/trama/datosprueba/`. `TramaConDatosDePrueba` arranca la app con los perfiles `dev` y `datosprueba` (`./mvnw spring-boot:test-run`), `CargadorDatosDePrueba` crea la red, `AportesDeValen` carga lo que aporta cada persona y `EventosDeValen` arma el calendario y `FotosDeValen` sube las fotos de perfil (cuando la app ya arrancó, y solo a quien no tiene foto, así también completa una base cargada antes), con los mismos services que usa la app. Como está en `src/test`, nunca entra en el build; y como los nombres no terminan en `Test`, el CI no lo corre.

**Regla:** cada historia que suma una pantalla o una tabla nueva agrega sus datos en `AportesDeValen` (o en `CargadorDatosDePrueba` si es parte de la red).


### Frontend

Los comandos de instalación y ejecución se documentarán cuando se incorpore la estructura base del frontend.

## Seguridad de los datos

TRAMA guarda información sobre niños. Aunque hoy todos los datos son ficticios, el código se escribe como si fueran reales.

### Qué se cifra

Todo el texto libre que se carga sobre el niño se guarda cifrado en la base:

| Tabla | Columnas |
|---|---|
| `aporte` | `contenido`, `datos` |
| `aporte_version` | `contenido`, `datos` |
| `comentario` | `texto` |
| `evento` | `descripcion`, `acta` (actas de reunión) |
| `solicitud_revision` | `motivo` |

Los archivos adjuntos también se guardan cifrados en disco.

**No se cifran** los títulos de los aportes y eventos, porque se muestran en listados. Por eso un título nunca debe tener información sensible.

### Cómo se cifra

- **Algoritmo:** AES-256-GCM, con `CryptoService`.
- **Un IV aleatorio por valor:** el mismo texto cifrado dos veces da resultados distintos. El IV (12 bytes) se guarda adelante del texto cifrado, en la misma columna: `[IV][texto cifrado + tag]`.
- **Integridad:** GCM agrega un tag de autenticación. Si alguien modifica un dato en la base, no se puede descifrar.
- **En las entidades:** las columnas cifradas usan el convertidor `CifradoConverter`. Cifra al guardar y descifra al leer, así que el resto del código trabaja con texto normal.

```java
@Convert(converter = CifradoConverter.class)
@Column(name = "contenido", columnDefinition = "MEDIUMBLOB")
private String contenido;
```

### Dónde está la clave

- En la variable de entorno **`TRAMA_CRYPTO_KEY`** (32 bytes en base64) y, para el backend en Docker, en **OpenBao**, el KMS del proyecto (ver [docs/plan-openbao.md](docs/plan-openbao.md)).
- **Nunca en el código ni en el repositorio.** En local va en el `.env`, que está ignorado por git. En el CI se genera una clave nueva en cada corrida.
- **Distinta en cada entorno:** cada integrante genera la suya con `openssl rand -base64 32`, y producción tiene la propia.
- Si falta o no tiene 32 bytes, la app no arranca.
- ⚠️ **Si se pierde o se cambia la clave, lo cifrado con ella ya no se puede leer.** En local alcanza con reiniciar los datos de prueba (`datos-prueba.cmd -Reiniciar`). En producción, la clave se guarda y se respalda aparte.

### Reglas para el equipo

- Toda columna nueva con texto libre sobre el niño lleva `@Convert(converter = CifradoConverter.class)` y es de tipo `VARBINARY` o `MEDIUMBLOB`.
- No se filtra ni se busca con SQL sobre columnas cifradas (por ejemplo, los filtros de la bitácora y la búsqueda). Se leen los aportes del niño y se filtra en el service.
- En `VARBINARY(4096)` el texto puede tener hasta unos 4000 bytes, porque el IV y el tag ocupan 28. Validarlo con `@Size` en el DTO.
- Nunca se escribe contenido cifrado ni descifrado en los logs.

## Estado del proyecto

Trama se encuentra en etapa inicial de desarrollo.

Actualmente se trabaja en:

- Configuración del repositorio y permisos.
- Desarrollo de la estructura base del backend.
- Desarrollo de la estructura base del frontend.
- Integración continua con GitHub Actions.
- Preparación del entorno de desarrollo.

## Equipo

Proyecto académico desarrollado por el equipo de Trama.
