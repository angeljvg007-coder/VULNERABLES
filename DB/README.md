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
| 0014 | `0014_av_permiso_alta_pm.sql` | Actividades Vulnerables PM: permiso 77 "Alta de PM desde AV" en `seg_modulos` (sin página, hija de la 76, no sale en el menú) y al perfil 0. Si la empresa tiene acceso a la 77 en `empresa_modulos_servicios`, solo los perfiles con la 77 capturan una PM nueva en la operación; si no, basta la 76 (D2). No da acceso a ninguna empresa. Requiere 0007 | Osiris Quiroz | 2026-12-16 |
| 0015 | `0015_passwords_bcrypt.sql` | Passwords con hash bcrypt: `usuarios.password_usuario` y `pm_usuarios_prospecto.pwd` a 100; SPs nuevos `usp_login_usuario` / `usp_login_usuario_prospecto` (regresan el hash; la App compara con bcrypt); `usp_gestiona_usuario` (vacío conserva el password, nuevo lo exige, rechaza texto en claro con '04') y `usp_gestiona_pm_prospecto` (9.º parámetro `ppwd_hash`). Después hay que correr `node scripts/migrar-passwords-bcrypt.js --aplicar`. El rollback solo corre si los passwords vuelven a estar en claro | Osiris Quiroz | 2026-12-16 |
| 0016 | `0016_av_catalogos_actividad_pf_pm.sql` | Actividades Vulnerables: catálogos UIF del instructivo de Blindaje por tipo de persona, con vigencia: `ACTIVIDAD_ECONOMICA_PF` (167) y `GIRO_MERCANTIL_PM` (136) en `cat_av_catalogo_item`. Columna `cat_actividad_economica.ambito` (`GEN` remesas, `AV` las 302 claves UIF, que se dan de alta ahí para la calificación de riesgo). Las pantallas de remesas filtran `GEN`; AV lee el catálogo de su tipo de persona. El rollback borra las claves AV que ningún dato use. Requiere 0002. Ver `docs/actividades-vulnerables/catalogo-actividad-pf-pm.md` | Osiris Quiroz | 2026-12-16 |
| 0017 | `0017_av_catalogos_vehiculos_viii.sql` | Actividades Vulnerables fr. VIII (Vehículos): tipos de operación 801-803 (sin la 804, decisión Q1), "9 No aplica" en el nivel de blindaje solo para la VIII (Q2), catálogo nuevo `TIPO_VEHICULO` (terrestre, marítimo, aéreo), UMA de $117.31 vigente desde el 01/02/2026 y umbrales de la VIII (identificación 3,210 UMA, aviso 6,420 UMA) en `cat_av_umbral`. Requiere 0002 y 0003; su rollback va después del de 0018. Ver `docs/actividades-vulnerables/vehiculos-viii-vs-sistema.md` | Osiris Quiroz | 2026-12-17 |
| 0018 | `0018_av_operacion_vehiculo_viii.sql` | `av_operacion`: datos del vehículo de la VIII: `veh_tipo_item_id` (TIPO_VEHICULO), `veh_num_serie`, `veh_bandera` (`cat_paises.cod_iso2`), `veh_matricula` y `veh_sin_placas_repuve` (Q4). Las longitudes del SAT (marca y modelo 40, REPUVE 8, placas 12) las valida la App; las columnas no se acortan porque hay datos más largos. Requiere 0004 y 0017 | Osiris Quiroz | 2026-12-17 |
| 0019 | `0019_av_empresa_actividad.sql` | Actividades Vulnerables: tabla `av_empresa_actividad` con las actividades que opera cada empresa (N8); las empresas que ya tienen la opción 74 quedan con Blindaje (fr. IX). Se configura por script (ver "Configuración por cliente"). Requiere 0002, 0003 y 0006 | Osiris Quiroz | 2026-12-17 |
| 0020 | `0020_cat_paises_clave_telefonica.sql` | `cat_paises`: `clave_telefonica`, `telefono_long_min` y `telefono_long_max` (número nacional con lada) para el selector de país del teléfono; 236 países con clave y 6 territorios sin numeración propia en NULL. Fuentes: libphonenumber 8.13.51 y la lista E.164 de la UIT. La clave no identifica al país (+1 es de varios): se usa `cod_iso2`. Su rollback va después del de 0021 | Osiris Quiroz | 2026-12-24 |
| 0021 | `0021_telefono_clave_pais.sql` | País del teléfono (`telefono_clave_pais`, 2 letras) en `clientes`, `av_operacion_bc` y `av_operacion` (copia al operar); `clientes.telefono` de 10 a 15, con el número completo y `lada` vacía en los registros nuevos; `vw_clientes` agrega el país al final. No cambia los registros anteriores. El rollback se detiene si ya hay teléfonos de más de 10 dígitos. `usp_actualiza_perfil_cliente` va en 0022 | Osiris Quiroz | 2026-12-24 |
| 0022 | `0022_usp_actualiza_perfil_cliente_pais_telefono.sql` | `usp_actualiza_perfil_cliente`: parámetro nuevo al final `ptelefono_clave_pais` (29 → 30), para que al editar el teléfono en el detalle del cliente (Riesgos y PLD) se guarde también su país. Va junto con el cambio de `POST /riesgos/detalleupd`. Requiere 0021 | Osiris Quiroz | 2026-12-24 |

## Aplicar con el cliente `mysql`

El cliente `mysql` **quita los comentarios** de los SPs por defecto, y con ellos la huella `-- DB-NNNN`. Para conservarlos hay que usar `--comments`:

```bash
mysql --comments -h <host> -P <puerto> -u <usuario> -p <base> < DB/NNNN_descripcion_corta.sql
```

MySQL Workbench y DBeaver conservan los comentarios sin opciones adicionales.

## Configuración por cliente (sin pantalla)

Algunos permisos se activan por empresa o por perfil y la App no tiene pantalla para hacerlo: se aplican con un script
en la BD del cliente, después de que el script `DB/` que crea la opción ya esté aplicado. Ver la deuda técnica
DT-001 en [`docs/deuda-tecnica.md`](../docs/deuda-tecnica.md).

### Actividades Vulnerables (74) para una empresa

```sql
INSERT INTO empresa_modulos_servicios (cod_empresa, id_opcion, acceso) VALUES ('<EMPRESA>', '74', 1)
    ON DUPLICATE KEY UPDATE acceso = 1;
```

### Actividades que opera una empresa (DB-0019)

La opción 74 da acceso al menú; `av_empresa_actividad` dice qué actividades ve la empresa en el combo del paso 1. Con
una sola actividad, el combo sale preseleccionado y bloqueado. Ejemplo: agregar Vehículos (fr. VIII) a una empresa:

```sql
INSERT INTO av_empresa_actividad (cod_empresa, actividad_id)
SELECT '<EMPRESA>', id_actividades_vulnerable FROM cat_actividades_vulnerables WHERE fraccion = 'VIII'
    ON DUPLICATE KEY UPDATE status = 1;

-- Ver cómo quedó.
SELECT e.cod_empresa, a.fraccion, a.descripcion, e.status
  FROM av_empresa_actividad e JOIN cat_actividades_vulnerables a ON a.id_actividades_vulnerable = e.actividad_id
 WHERE e.cod_empresa = '<EMPRESA>';
```

Para quitarle una actividad sin perder el historial: `UPDATE av_empresa_actividad SET status = 0 WHERE cod_empresa = '<EMPRESA>' AND actividad_id = <ID>;`

### Actividades Vulnerables PM (76) para un perfil

```sql
INSERT INTO seg_perfil_modulos (id_perfil, id_modulo, status) VALUES (<PERFIL>, 76, 1);
```

### Permiso 77 "Alta de PM desde AV" (DB-0014)

Si la empresa **no** tiene acceso a la 77, cualquier perfil con la 76 puede dar de alta una persona moral nueva desde
la operación AV. Para que solo algunos perfiles puedan hacerlo:

```sql
-- 1. La empresa exige el permiso.
INSERT INTO empresa_modulos_servicios (cod_empresa, id_opcion, acceso) VALUES ('<EMPRESA>', '77', 1)
    ON DUPLICATE KEY UPDATE acceso = 1;
-- 2. Un INSERT por cada perfil autorizado (que ya tenga la 76).
INSERT INTO seg_perfil_modulos (id_perfil, id_modulo, status) VALUES (<PERFIL>, 77, 1);

-- Ver cómo quedó.
SELECT acceso FROM empresa_modulos_servicios WHERE cod_empresa = '<EMPRESA>' AND id_opcion = '77';
SELECT id_perfil FROM seg_perfil_modulos WHERE id_modulo = 77 AND status = 1;
```

Para que la empresa deje de exigirlo:

```sql
DELETE FROM empresa_modulos_servicios WHERE cod_empresa = '<EMPRESA>' AND id_opcion = '77';
```

`seg_perfil_modulos` no lleva la empresa: un perfil con la 77 la tiene en todas las empresas que lo usen. Los
usuarios ven el cambio al volver a entrar a la App.
