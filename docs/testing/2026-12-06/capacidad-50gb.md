# Capacidad: cuánto entra en 50 GB

[← Volver al resumen](README.md) · Cómo se midió: [Cómo testeamos](metodologia.md) · Campaña anterior: [2026-11-06](../2026-11-06/capacidad-50gb.md)

> **Diciembre:** la prueba de capacidad dio prácticamente lo mismo que en noviembre (diferencias de 1 % a 2 %). Las funciones nuevas no cambiaron cuánto ocupa cada aporte, archivo o backup, así que **la cuenta de cuánto entra en 50 GB sigue valiendo**. Lo que sí cambió es la operación del disco: hay alerta de espacio y rotación de backups (ver más abajo).

## Cuánto ocupa cada cosa (medido)

Se cargaron 200.000 aportes, 100 archivos de 1 MB y se hizo un volcado de la base, midiendo el disco en cada paso. MySQL guardó sus datos en un disco virtual con tope de 35 GB, para no llenar la máquina.

| Qué | Espacio | Notas |
|---|---|---|
| Un aporte | **~1,3 KB** en la base | Incluye índices y su fila en `registro_accion`. Medido entre 50.000 y 200.000 aportes |
| Un aporte en los binlogs | ~0,9 KB | MySQL los guarda **30 días** y después los borra solo |
| Un archivo adjunto | **su tamaño + 28 bytes** | Se guarda cifrado con AES-GCM; el cifrado casi no agrega |
| Una vista de perfil | ~0,3 KB | Una fila por persona, por niño y por día |
| Parte fija de MySQL | ~210 MB | Redo log (100 MB), tablas del sistema y undo. No crece con los datos |
| Backup de la base | ~0,4 KB por aporte comprimido | 200.000 aportes: 130 MB sin comprimir, 79 MB con gzip. El texto cifrado comprime poco |
| Imágenes de Docker | ~2,1 GB | MySQL 1,1 GB, backend 613 MB, OpenBao 259 MB, frontend 82 MB |

| Aportes | Tablas nov → dic | Binlogs nov → dic | MySQL en total nov → dic |
|---|---|---|---|
| 4.000 | 25 → 25 MB | 7 → 7 MB | 229 → 229 MB |
| 50.000 | 80 → 80 MB | 46 → 46 MB | 323 → 324 MB |
| 100.000 | 148 → 148 MB | 88 → 89 MB | 433 → 434 MB |
| 200.000 | 260 → **264 MB** | 173 → **175 MB** | 630 → **636 MB** |

![Cómo crece MySQL con la cantidad de aportes](graficos/crecimiento-base.svg)

![Dónde ocupa espacio MySQL con 200.000 aportes](graficos/disco-200mil.svg)

## Supuestos de uso

No hay datos reales de uso todavía. Estos supuestos son a propósito generosos; se pueden cambiar y rehacer la cuenta con la tabla de arriba.

| Supuesto (por niño) | Valor |
|---|---|
| Personas en su red | 5 |
| Aportes cargados | 2 por día → 730 por año |
| Aportes editados una vez | 20 % → 146 versiones por año |
| Personas que miran su perfil cada día | las 5 → 1.825 filas de vista por año |
| Archivos adjuntos | 2 por mes de 1 MB → 24 MB por año |

**Un niño ocupa ~26 MB por año:**

| Parte | Por año | Porcentaje |
|---|---|---|
| Archivos adjuntos | 24 MB | **93 %** |
| Aportes y versiones (876 × 1,3 KB) | 1,1 MB | 4 % |
| Vistas (1.825 × 0,3 KB) | 0,5 MB | 2 % |
| Binlogs (30 días) | ~0,2 MB | 1 % |

![Qué ocupa un niño en un año](graficos/nino-por-anio.svg)

**Los archivos adjuntos son casi todo el disco.** El texto ocupa muy poco.

## Cuánto queda libre en un disco de 50 GB

| Reserva | Espacio | Por qué |
|---|---|---|
| Sistema operativo y paquetes | 5 GB | Ubuntu Server con actualizaciones |
| Imágenes de Docker | 3 GB | 2,1 GB de imágenes más capas viejas al actualizar |
| Logs de Docker | 2 GB | La rotación está en el compose de desarrollo pero **no en el de producción** |
| Parte fija de MySQL | 0,2 GB | |
| **Margen libre (20 %)** | 10 GB | **Con el disco lleno TRAMA se cae entera** ([casos-limite.md](casos-limite.md#disco-lleno)). No conviene pasar del 80 % |
| **Queda para datos** | **~30 GB** | |

## Resultado

![Cómo se reparte un disco de 50 GB](graficos/capacidad-50gb.svg)

![Niño-años que entran en 50 GB](graficos/capacidad-escenarios.svg)

| Escenario | Por niño y año | Capacidad en 30 GB |
|---|---|---|
| **Backups en otro lado** (otro disco, otro servidor o almacenamiento externo) | 26 MB | **~1.150 niño-años** (por ejemplo, 575 niños durante 2 años) |
| **7 backups diarios en el mismo disco** | 26 MB + 7 copias de sus 24 MB de adjuntos ≈ 196 MB | **~150 niño-años** |
| **Sin archivos adjuntos** (solo texto) | 1,7 MB | ~17.500 niño-años |
| **Script de backup de noviembre** (diario, sin borrar los viejos) | crecía sin límite | Se llenaba en unos 12 días con 100 niños. **Ya no aplica:** desde diciembre se guardan los últimos 7 |

## Backups

| Problema de noviembre | Diciembre |
|---|---|
| `backup.sh` no borraba backups viejos | ✅ Guarda los últimos 7 (`BACKUPS_A_MANTENER`) |
| Los backups quedaban solo en el mismo disco | ✅ Puede copiar cada uno a otro lado (`BACKUP_COPIA_DIR`): **conviene configurarlo** |
| Cada backup copia todos los adjuntos | ❌ Sigue igual: con 7 backups en el mismo disco entran ~150 niño-años en vez de ~1.150 |
| Mientras se arma, necesita espacio libre igual al total de adjuntos | ❌ Sigue igual |

Con la rotación ya no se llena el disco en días como en noviembre, pero **7 copias completas de los adjuntos** siguen siendo lo que más ocupa. Guardarlos fuera del servidor (con `BACKUP_COPIA_DIR` apuntando a otro disco) y dejar pocos en el servidor libera la mayor parte del espacio.

## El límite que llega antes que el disco

Con los mismos supuestos, un niño activo llega a **1.000 aportes en unos 16 meses**. Desde ahí su perfil tarda **3,7 s** en 1 CPU · 2 GB (ver [casos-limite.md](casos-limite.md#niños-con-muchos-aportes-igual)). **El rendimiento se degrada mucho antes de que el disco se llene**, hasta que se paginen las listas.

## Operación del disco

| Recomendación de noviembre | Diciembre |
|---|---|
| Alerta de disco al 80 % | ✅ `scripts/alerta-disco.sh` (mail con el SMTP del `.env`). **Falta programarlo con cron en el servidor** |
| Rotación de logs de Docker | ⚠️ En `docker-compose.yml` sí; **en `docker-compose.prod.yml` no** |
| Binlogs con menos retención | ⚠️ 7 días (`--binlog-expire-logs-seconds=604800`) en `docker-compose.yml`; **en el de producción siguen los 30 días por defecto** |
| Backups fuera del servidor, con rotación | ✅ Rotación; ⚠️ la copia externa depende de configurar `BACKUP_COPIA_DIR` |
| Adjuntos en un almacenamiento aparte | ❌ Pendiente |
