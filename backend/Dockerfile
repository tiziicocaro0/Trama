# Etapa 1: Compilar el proyecto con Java 21 y Maven
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /build

COPY pom.xml .
COPY src ./src

# Los tests se ejecutan en GitHub Actions con MySQL.
# Esta etapa solo empaqueta la aplicacion.
RUN mvn -B -DskipTests package

# Etapa 2: Ejecutar Spring Boot
FROM eclipse-temurin:21-jre

WORKDIR /app

# Crear un usuario sin privilegios de administrador.
# UID y GID fijos para poder administrar permisos de volumenes.
RUN groupadd --system --gid 10001 trama \
    && useradd --system --uid 10001 \
       --gid trama --no-create-home \
       --shell /usr/sbin/nologin trama \
    && mkdir -p /app/uploads /app/certs \
    && chown trama:trama /app/uploads /app/certs

# Copiar la aplicacion con permisos para el usuario trama
COPY --chown=trama:trama --from=build /build/target/*.jar app.jar

# La aplicacion no se ejecuta como root
USER trama

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
