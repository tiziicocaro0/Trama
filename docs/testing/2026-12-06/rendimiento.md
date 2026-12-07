# Rendimiento: techo de cada servidor y qué lo satura

[← Volver al resumen](README.md) · Cómo se midió: [metodologia.md](metodologia.md) · Campaña anterior: [2026-11-06](../2026-11-06/rendimiento.md)

## En una línea

**El rendimiento no cambió respecto de noviembre.** Los techos, la cadena que satura a TRAMA y el reparto de la CPU son los mismos, con diferencias de hasta ±10 % entre corridas. Las funciones nuevas no empeoraron los flujos de siempre, pero tampoco se aplicó ninguno de los arreglos de rendimiento.

![Techo de cada servidor: noviembre y diciembre](graficos/techo-nov-dic.svg)

| Servidor | Techo nov (re-logins · login una vez) | Techo dic (re-logins · login una vez) | Cambio |
|---|---|---|---|
| 1 CPU · 1 GB | No arranca | No arranca | Igual |
| 1 CPU · 1 GB ajustado | Se cae con 50 usuarios | **Se cae con 25 usuarios** | Peor |
| 1 CPU · 2 GB | 118 · 162 pedidos/s | 118 · 163 pedidos/s | Igual |
| 2 CPU · 4 GB | 196 · 282 pedidos/s | 182 · 253 pedidos/s | −7 % a −10 % |

**Sobre la baja en 4 GB:** en el escalón de 300 usuarios diciembre rindió **más** que noviembre (142 contra 128 pedidos/s en la grabación de saturación) y en el de 600, menos (114 contra 122). Java Flight Recorder muestra el mismo reparto de la CPU en los dos meses (BCrypt 74 % a 78 %, Hibernate 6 % a 8 %). Las diferencias van en las dos direcciones: es **variación entre corridas**, no un cambio del código.

## Escalera hasta saturar (diciembre)

CPU en porcentaje de **un** núcleo (backend + MySQL).

### 1 CPU · 1 GB

**Con el compose actual sigue sin arrancar:** MySQL muere por memoria al iniciar (`OOMKilled`, código `137`).

**Ajustado:**

| Usuarios | p95 | Mediana | Errores | Pedidos/s | CPU | RAM backend | RAM MySQL |
|---|---|---|---|---|---|---|---|
| 10 | 111 ms | 22 ms | 0 % | 7 | 19 % + 3 % | 418 MB | 137 MB |
| 25 | — | — | **43,5 %** | 8 | — | **418 MB (límite)** | 151 MB |

El backend vive pegado a su límite desde el arranque, igual que en noviembre. Esta vez el sistema lo mató ya con 25 usuarios (en noviembre, con 50): está en el borde, y cualquier variación lo tira.

### 1 CPU · 2 GB

| Usuarios | p95 | Mediana | Errores | Pedidos/s | CPU | RAM backend | RAM MySQL |
|---|---|---|---|---|---|---|---|
| 10 | 71 ms | 21 ms | 0 % | 8 | 18 % + 4 % | 416 MB | 380 MB |
| 25 | 54 ms | 13 ms | 0 % | 18 | 25 % + 6 % | 429 MB | 381 MB |
| 50 | 54 ms | 9 ms | 0 % | 36 | 29 % + 10 % | 447 MB | 386 MB |
| 100 | 243 ms | 8 ms | 0 % | 70 | 45 % + 14 % | 494 MB | 394 MB |
| 200 | 1,4 s | 32 ms | 0 % | **118** | 71 % + 18 % | 544 MB | 404 MB |
| 300 | 4,2 s | 732 ms | 0 % | 107 | 77 % + 19 % | 555 MB | 407 MB |
| 500 | 17,4 s | 2,5 s | 0,4 % | 79 | 84 % + 14 % | 587 MB | 416 MB |

### 2 CPU · 4 GB

| Usuarios | p95 | Mediana | Errores | Pedidos/s | CPU | RAM backend | RAM MySQL |
|---|---|---|---|---|---|---|---|
| 10 | 79 ms | 18 ms | 0 % | 8 | 22 % + 4 % | 475 MB | 384 MB |
| 50 | 27 ms | 8 ms | 0 % | 37 | 38 % + 11 % | 479 MB | 403 MB |
| 100 | 29 ms | 6 ms | 0 % | 73 | 53 % + 16 % | 490 MB | 415 MB |
| 200 | 447 ms | 8 ms | 0 % | 141 | 100 % + 27 % | 514 MB | 422 MB |
| 300 | 1,3 s | 36 ms | 0 % | 181 | 142 % + 42 % | 605 MB | 427 MB |
| 500 | 4,3 s | 837 ms | 0 % | **182** | 150 % + 41 % | 609 MB | 429 MB |
| 750 | 12,0 s | 2,2 s | 0 % | 158 | 157 % + 36 % | 653 MB | 433 MB |

![Tiempo de respuesta p95](graficos/latencia-p95.svg)
![Pedidos atendidos por segundo](graficos/pedidos-por-segundo.svg)
![Pedidos con error](graficos/errores.svg)
![Memoria por escalón](graficos/memoria.svg)
![CPU por escalón](graficos/cpu.svg)
![Disco escrito por MySQL en cada escalón](graficos/disco-escrito.svg)

Lo mismo que en noviembre: **la memoria nunca fue el límite** en 2 GB y 4 GB, el límite es la **CPU**; pasado el techo, el servidor atiende menos pedidos; y la mediana se mantiene baja mientras el p95 se dispara, el síntoma de una **cola**.

## Variante "login una vez"

| Usuarios | 2 GB nov | 2 GB dic | 4 GB nov | 4 GB dic |
|---|---|---|---|---|
| 100 | 186 ms · 70/s | 140 ms · 71/s | 14 ms · 74/s | 14 ms · 74/s |
| 200 | 832 ms · 128/s | 827 ms · 127/s | 65 ms · 146/s | 111 ms · 145/s |
| 300 | 1,8 s · **162/s** | 1,8 s · **163/s** | 523 ms · 202/s | 475 ms · 200/s |
| 500 | 13,6 s · 117/s | 12,7 s · 118/s | 1,7 s · **282/s** | 2,3 s · **253/s** |

![Peso de los logins en 1 CPU · 2 GB](graficos/login-1cpu-2gb.svg)
![Peso de los logins en 2 CPU · 4 GB](graficos/login-2cpu-4gb.svg)

## Qué satura a TRAMA (sin cambios)

| Medición (Java Flight Recorder) | 2 GB · 400 nov | 2 GB · 400 dic | 4 GB · 600 nov | 4 GB · 600 dic |
|---|---|---|---|---|
| CPU en **BCrypt** | 75 % | 70 % | 75 % | 74 % |
| Tiempo total esperando conexión (en 60 s) | 10.671 s | 10.691 s | 11.150 s | 11.174 s |
| Pausa más larga del recolector de basura | 159 ms | 167 ms | 27 ms | 30 ms |
| Consultas SQL por pedido (200 usuarios, 2 GB) | 27,5 | 28,4 | — | — |

![CPU por capa con el servidor saturado (2 GB)](graficos/saturacion-cpu-2gb.svg)

![CPU por capa con el servidor saturado (4 GB)](graficos/saturacion-cpu-4gb.svg)

![Segundos esperando una conexión a la base](graficos/espera-conexion.svg)

La cadena es la misma que en noviembre: **BCrypt** se come la CPU; por **Open Session In View** (sigue activado) el login retiene una de las **10 conexiones** mientras calcula; con la CPU ocupada las conexiones se agotan y todos los pedidos hacen cola. Ninguno de los tres eslabones se tocó.

![Las consultas que más se repiten](graficos/sql-por-pedido.svg)

Hay **casi una consulta más por pedido** (28,4 contra 27,5): la lista de aportes ahora también trae el conteo de comentarios. Se hace en una sola consulta, así que el impacto es chico, pero el problema de fondo (unas 28 consultas por pedido, con el N+1 de adjuntos) sigue.

## Costo de cada flujo

| Flujo | p95 | Memoria por pedido | Qué usa la CPU |
|---|---|---|---|
| Iniciar sesión | 119 ms | — (ver nota) | **BCrypt, 99 %** |
| Inicio (mis niños) | 21 ms | 657 KB | Tomcat 27 %, filtro JWT 25 %, proyectos 17 % |
| Ver aportes (20) | 31 ms | 2,2 MB | Aportes 41 %, filtro JWT 14 %, Tomcat 12 % |
| Bitácora | 34 ms | 3,0 MB | Aportes 43 %, Tomcat 13 %, permisos 12 % |
| Cargar aporte | 27 ms | 920 KB | Tomcat 32 %, filtro JWT 16 % |
| Editar aporte | 40 ms | 1,3 MB | Tomcat 24 %, aportes 23 %, filtro JWT 18 % |
| Subir archivo de 1 MB | 99 ms | 6,0 MB | Cifrado 46 %, Tomcat 38 % |
| **Exportar en PDF** *(nuevo)* | 157 ms | **~43 MB** | Armado del PDF 68 %, aportes 12 % |
| **Buscar** *(nuevo)* | 35 ms | **~11 MB** | Aportes 70 %, cifrado 8 % |

![Memoria por pedido y flujo](graficos/flujos-memoria.svg)

Los flujos de siempre piden la misma memoria que en noviembre. **Nota:** para el login, Java Flight Recorder estimó 3,4 MB por pedido contra 606 KB en noviembre, pero el tiempo (p95 de 119 contra 117 ms) y el reparto de la CPU son idénticos: con objetos chicos y muy repetidos, como los de BCrypt, el muestreo de JFR varía mucho entre grabaciones, así que ese dato no se compara.

## Prueba larga (20 minutos, 100 usuarios)

| Servidor | p95 nov | p95 dic | Errores | RAM del backend (máximo por tramo de 4 min) |
|---|---|---|---|---|
| 1 CPU · 2 GB | 87 ms | 112 ms | 0 % | de 546 a 564 MB |
| 2 CPU · 4 GB | 33 ms | 46 ms | 0 % | estable |

![Memoria del backend durante 20 minutos](graficos/larga-memoria.svg)

![CPU del backend durante 20 minutos](graficos/larga-cpu.svg)

**Sin fuga de memoria**, igual que en noviembre: la leve suba coincide con los aportes que se cargan durante la prueba.

## Resiliencia: MySQL se cae con gente usando la app

| Servidor | El login vuelve (nov) | El login vuelve (dic) | Errores |
|---|---|---|---|
| 1 CPU · 2 GB | 9 s | 9 s | 0,8 % |
| 2 CPU · 4 GB | 8 s | 8 s | 0,8 % |

![Resiliencia](graficos/resiliencia.svg)

**TRAMA se sigue recuperando sola.** Durante el corte los pedidos esperan hasta 30 s en vez de fallar.

## Arranque

| Servidor | Hasta responder | RAM del backend sin uso |
|---|---|---|
| 1 CPU · 2 GB | 12 s (nov: 11 s) | 348 MB (nov: 350 MB) |
| 2 CPU · 4 GB | 7 s (nov: 8 s) | 440 MB (nov: 573 MB, medido con el backend todavía arrancando) |
