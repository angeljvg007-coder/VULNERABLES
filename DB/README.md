# DB — control de cambios a la base de datos

Todo cambio de estructura o lógica de la BD (tablas, columnas, índices, SPs, vistas, funciones, triggers, catálogos que van a todos los ambientes) se entrega aquí como script numerado, con su rollback.
Los datos de prueba solo locales siguen en `docker/seed/`.

## Archivos

```
DB/
  NNNN_descripcion_corta.sql            ← aplica el cambio
  NNNN_descripcion_corta.rollback.sql   ← lo revierte y deja la BD como estaba
```

- `NNNN` es un número de 4 dígitos consecutivo (`0001`, `0002`, …). Nunca se reutiliza ni se renumera.
- Un script ya aplicado no se edita: una corrección lleva un número nuevo.
- Si se modifica un SP, una vista o una función existente, el rollback incluye la **definición anterior completa**.

## Cabecera estándar

```sql
-- DB-NNNN | <descripción breve del cambio>
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: AAAA-MM-DD
-- Rollback: NNNN_descripcion_corta.rollback.sql
-- Verificar: <consulta que indica si el cambio está aplicado>
```

## Huella (cómo saber si una BD tiene el cambio)

No hay tabla de control: la huella va en comentarios dentro de los objetos.

- **SPs, vistas, funciones y triggers**: llevan `-- DB-NNNN` dentro del cuerpo. Consulta:
  ```sql
  SELECT ROUTINE_NAME FROM information_schema.ROUTINES
   WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_DEFINITION LIKE '%DB-0001%';
  SELECT TABLE_NAME FROM information_schema.VIEWS
   WHERE TABLE_SCHEMA = DATABASE() AND VIEW_DEFINITION LIKE '%DB-0001%';
  ```
  Nota: MySQL quita los comentarios de las vistas al guardarlas. Para una vista, la consulta `Verificar:` debe revisar su contenido (por ejemplo, una columna nueva).
- **Tablas y columnas**: llevan `COMMENT 'DB-NNNN ...'`. Consulta en `information_schema.TABLES.TABLE_COMMENT` o `COLUMNS.COLUMN_COMMENT`.
- **Datos de catálogo**: la consulta `Verificar:` de la cabecera revisa que existan los registros.

## Historial en objetos existentes

Al modificar un SP o una vista que ya existe, se conserva su cabecera y se agrega una línea:

```sql
-- 2026-11-11 Osiris Quiroz: DB-0003 agrega validación de bloqueo PM
```

## Dónde se aplica

Los scripts se prueban solo en la BD local (Docker `compliancedb`, puerto 3307). En producción los aplica el responsable, a mano.

## Scripts

| # | Script | Descripción | Autor | Fecha |
|---|--------|-------------|-------|-------|
| 0001 | `0001_preoperacion_folio_sin_sobrescribir.sql` | `usp_genera_preoperacion_app`: el folio de operación ya no borra operaciones existentes; solo reemplaza la preoperación propia (status F) | Osiris Quiroz | 2026-11-11 |
| 0002 | `0002_av_catalogos_vigencia.sql` | Actividades Vulnerables: tablas `cat_av_catalogo`, `cat_av_catalogo_item`, `cat_av_uma`, `cat_av_umbral` con `vigente_desde`/`vigente_hasta`; agrega `fraccion` y vigencia a `cat_actividades_vulnerables` | Osiris Quiroz | 2026-11-27 |
| 0003 | `0003_av_carga_catalogos_blindaje.sql` | Carga las 18 actividades (XII-D desde 01/06/2027) y los catálogos de Blindaje (tipo de operación IX, instrumento, forma de pago —simulada hasta 31/05/2027—, estado del vehículo, nivel de blindaje, tipo y parte del inmueble). Requiere 0002; su rollback va antes que el de 0002 | Osiris Quiroz | 2026-11-27 |
| 0004 | `0004_av_operacion.sql` | Actividades Vulnerables: tabla `av_operacion` con los datos propios de cada operación (actividad, valores de catálogo por id, montos, vehículo/inmueble, beneficiario controlador); la operación también va en `remesas_out` (decisión D1). Requiere 0002 y 0003 | Osiris Quiroz | 2026-11-29 |
| 0005 | `0005_av_operacion_bc.sql` | Actividades Vulnerables: tabla `av_operacion_bc` para el beneficiario controlador (varios por operación, domicilio estructurado); mueve los datos y quita las columnas `bc_*` de `av_operacion`. Requiere 0004 | Osiris Quiroz | 2026-12-04 |
| 0006 | `0006_av_menu_opciones.sql` | Actividades Vulnerables: opciones de menú 74 (registrar operación) y 75 (consulta de operaciones) en `seg_modulos`, hijas de Operaciones, asignadas solo al súper usuario; la empresa se habilita con la 74 en `empresa_modulos_servicios` | Osiris Quiroz | 2026-12-04 |
| 0007 | `0007_av_menu_opcion_pm.sql` | Actividades Vulnerables PM: opción de menú 76 (registrar operación de persona moral) en `seg_modulos`, hija de Operaciones PM (60), asignada solo al súper usuario; sin acceso de empresa propio, depende del de la 74. Requiere 0006 | Osiris Quiroz | 2026-12-08 |
| 0008 | `0008_av_operacion_pm.sql` | Actividades Vulnerables PM: `av_operacion.tipo_persona` (PF/PM; las existentes quedan PF), `cod_cliente` guarda el `cod_pm` en PM, y copia de la cuenta origen elegida (`cta_origen_banco`, `cta_origen_num`, `cta_origen_divisa`, `cta_origen_pais`). Requiere 0004 | Osiris Quiroz | 2026-12-08 |
| 0009 | `0009_av_tipo_servicio_pm.sql` | Actividades Vulnerables PM: tipo de servicio `AV` en `cat_tipo_servicio_pm` (y nivel 0 en `riesgos_cat_tipo_servicios` de las empresas que ya cargaron sus tipos PM), para que el campo 8 "Tipo de servicio" de la matriz de envíos PM califique las operaciones AV PM. Sin cambios en SPs; huella en el `COMMENT` de la tabla | Osiris Quiroz | 2026-12-08 |
| 0010 | `0010_av_catalogos_pm_sat.sql` | Actividades Vulnerables: catálogos SAT `NATURALEZA_JURIDICA` (5 valores) y `TIPO_PERSONA_MORAL` (17 valores) en `cat_av_catalogo` / `cat_av_catalogo_item`, vigentes desde hoy. Requiere 0002; su rollback va después del de 0011 | Osiris Quiroz | 2026-12-14 |
| 0011 | `0011_pm_datos_generales_datos_sat.sql` | Persona moral (Anexo 9): columnas `naturaleza_juridica_item_id`, `tipo_pm_item_id`, `otro_tipo_pm`, `telefono_clave_pais`, `origen_alta` en `pm_datos_generales` (con llave foránea a 0010); `razon_social` de 100 a 150 (no 254: los campos que la copian son de 150). Requiere 0010 | Osiris Quiroz | 2026-12-14 |
| 0012 | `0012_usp_gestiona_pm_datos_generales_sat.sql` | `usp_gestiona_pm_datos_generales`: 5 parámetros nuevos al final (39 → 44), RFC de 12 en PM mexicana, valida catálogos y "otro tipo", RFC duplicado también al actualizar, ya no sobrescribe `fec_insert`. Va junto con el cambio de `addgeneralesProcess`. Requiere 0011 | Osiris Quiroz | 2026-12-14 |
| 0013 | `0013_av_operacion_representante_figuras.sql` | `av_operacion`: `total_fig_juridicas` (figuras jurídicas antes del BC, una vez por aviso) y la copia del representante de la PM (`rep_*`, las llena la fase 3) | Osiris Quiroz | 2026-12-15 |

## Aplicar con el cliente `mysql`

El cliente `mysql` **quita los comentarios** de los SPs por defecto, y con ellos la huella `-- DB-NNNN`. Para conservarlos hay que usar `--comments`:

```bash
mysql --comments -h <host> -P <puerto> -u <usuario> -p <base> < DB/NNNN_descripcion_corta.sql
```

MySQL Workbench y DBeaver conservan los comentarios sin opciones adicionales.
