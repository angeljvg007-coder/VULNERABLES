# Plan: catálogos con vigencia, Actividades Vulnerables (Blindaje PF y PM)

- **Autor:** Osiris Quiroz
- **Fecha:** 2026-11-27
- **Fuente:** `VULNERABLES 25NOV2026.pdf` (columnas "Vigente al 31/05/2027" / "Vigente desde 01/06/2027") y [`alcance.md`](alcance.md)
- **Estado:** propuesta, no implementada. Todavía no hay scripts en `DB/`.

## 1. Regla de negocio

> El catálogo que aplica lo decide la **fecha de registro** de la operación.

- La **fecha de registro** es el día en que se genera el folio, al entrar a *Actividades Vulnerables*. Se guarda en la sesión junto con el folio.
- Durante toda la captura, los combos muestran **solo los registros vigentes en esa fecha**, aunque la captura cruce la medianoche.
- Al guardar, el servidor vuelve a validar que cada valor elegido estuviera vigente en esa fecha.
- La operación guarda el **identificador del registro** que se usó (ver sección 3). Así, al consultarla años después, muestra el significado que tenía cuando se capturó.

Ejemplo: una operación registrada el **31/05/2027** usa el catálogo viejo; una registrada el **01/06/2027**, el nuevo. El cambio ocurre solo al llegar la fecha. No hay que hacer nada ese día ni correr ningún proceso nocturno.

## 2. Qué datos se comportan así

Revisé cada catálogo del documento para la actividad de blindaje y para los que esta usa.

| Dato | ¿Cambia el 01/06/2027? | Qué cambia | Pág. |
|------|------------------------|------------|------|
| **Actividad vulnerable** (fracciones) | **Sí** | Entra la fracción XII-D (facilitadores LGMASC), que "no existía"; el Anexo 14 de la XIV "pasa a informe en ceros" | 56–57 |
| **Tipo de operación** | **Sí**, en general | Blindaje (901, 902) no cambia, pero otras fracciones sí. En la VIII (pág. 51, decisión P2) 801–803 siguen igual y **entra la 804** "Comercialización o distribución de vehículos blindados" | 9, 31, 46–58 |
| **Forma de pago** | **Sí** | El documento no trae los valores "Vigente al 31/05/2027". **Simulados** mientras Negocio los define: 1 Contado, 2 Parcialidades, 3 Crédito (hasta 31/05/2027). Desde el 01/06/2027, los 5 del documento (ver P1) | 9 |
| Instrumento monetario | No | Mismos 16 valores en ambas columnas | 9 |
| Estado del vehículo | No | Nuevo / Usado | 18 |
| Nivel de blindaje | No | A … E. "9 No aplica" está en el catálogo con `clave_padre = 'VIII'`: solo sale en Vehículos marítimos y aéreos, nunca en Blindaje (decisión P3) | 18, 35 |
| Tipo de inmueble | No | "No cambian los datos de estos catálogos" | 26 |
| Parte del inmueble objeto del servicio | No | Igual | 26 |

**No vienen en el documento, pero también cambian con el tiempo** y conviene manejarlos igual:

| Dato | Por qué |
|------|---------|
| **Valor de la UMA** | Cambia cada año (lo publica el INEGI y rige desde el 1 de febrero). Los umbrales de la ley están en UMA. Hoy no existe en la BD. |
| **Umbrales de identificación y de aviso** por tipo de operación (en UMA) | Cambian con las reformas. La matriz de riesgos pasa a tener solo estas 2 columnas (págs. 61–62). |
| IVA | Cambia rara vez. Hoy es un solo valor en `parametros_sistema`; se puede dejar así. |

**No tienen vigencia** (se quedan como están): divisas, países, SEPOMEX, tipos de identificación, actividad económica y origen de los recursos. Los tres últimos los configura cada empresa.

> Aunque un catálogo **no cambie** el 01/06/2027, recomiendo darle también la estructura con vigencia. Así, el próximo cambio del SAT es solo carga de datos, sin tocar código.

## 3. Modelo propuesto

### Opción recomendada: una tabla genérica para los catálogos del SAT

Los catálogos pequeños tienen la misma forma (clave, descripción, nombre corto y vigencia). En lugar de 7 tablas casi iguales, propongo dos:

```sql
-- Qué catálogos existen
cat_av_catalogo (
  codigo        VARCHAR(30) PK,   -- 'TIPO_OPERACION', 'INSTRUMENTO', 'FORMA_PAGO', 'ESTADO_VEHICULO',
                                  -- 'NIVEL_BLINDAJE', 'TIPO_INMUEBLE', 'PARTE_INMUEBLE'
  nombre        VARCHAR(100),
  status        TINYINT
)

-- Los valores de cada catálogo, con su vigencia
cat_av_catalogo_item (
  id             INT AUTO_INCREMENT PK,   -- lo que guarda la operación
  catalogo       VARCHAR(30)  FK -> cat_av_catalogo.codigo,
  clave          VARCHAR(10),             -- la clave del SAT: '901', '1', 'A'…
  descripcion    VARCHAR(250),
  nombre_corto   VARCHAR(100) NULL,
  clave_padre    VARCHAR(10)  NOT NULL DEFAULT '', -- fracción a la que aplica ('IX', 'VIII'); '' = a todas
  orden          INT,
  vigente_desde  DATE NOT NULL,
  vigente_hasta  DATE NULL,               -- NULL = sin fecha de fin
  status         TINYINT DEFAULT 1,
  UNIQUE (catalogo, clave, clave_padre, vigente_desde),
  INDEX ix_vigencia (catalogo, vigente_desde, vigente_hasta)
)
```

**Por qué una tabla genérica:** una sola consulta, un solo caché, una sola pantalla de administración y un solo tipo de script de carga, para todos los catálogos.

**Por qué la operación guarda `id` y no `clave`:** porque la clave **puede cambiar de significado** (la pág. 31 del documento lo planteaba con la 803; aunque se eligió la pág. 51, el modelo lo soporta). El `id` apunta siempre a la descripción que estaba vigente. Para el aviso al SAT se obtiene la `clave` con un join.

**Actividades vulnerables:** se queda en la tabla que ya existe, `cat_actividades_vulnerables`, porque riesgos la referencia (pág. 70). Se le agregan `fraccion` (I, II, … V Bis, XII-D), `vigente_desde` y `vigente_hasta`.

**Alternativa:** una tabla por catálogo, cada una con `vigente_desde` y `vigente_hasta`. Es más explícita, con llaves foráneas por catálogo, pero son 7 tablas, 7 consultas y 7 pantallas de administración. Solo conviene si algún catálogo necesita columnas propias.

### Consulta de "vigentes" (la única que se necesita)

```sql
SELECT id, clave, descripcion, nombre_corto
FROM cat_av_catalogo_item
WHERE catalogo = ?
  AND status = 1
  AND vigente_desde <= ?                              -- fecha de registro
  AND (vigente_hasta IS NULL OR vigente_hasta >= ?)
ORDER BY orden;
```

Va en un helper de Node (por ejemplo `lib/catalogosAV.js`, `vigentes(catalogo, fecha)`). **No se crean vistas, SPs ni funciones en la BD**, para respetar la regla del proyecto.

### UMA y umbrales (misma regla)

```sql
cat_av_uma (
  vigente_desde  DATE PK,          -- 1 de febrero de cada año
  vigente_hasta  DATE NULL,
  valor_diario   DECIMAL(10,2)
)

cat_av_umbral (
  id                        INT AUTO_INCREMENT PK,
  tipo_operacion_item_id    INT FK -> cat_av_catalogo_item.id,
  umbral_identificacion_uma DECIMAL(12,2) NULL,   -- NULL = siempre se identifica
  umbral_aviso_uma          DECIMAL(12,2),
  vigente_desde             DATE NOT NULL,
  vigente_hasta             DATE NULL
)
```

Monto en pesos del umbral = `umbral_uma × valor_diario` de la UMA vigente en la fecha de registro.

## 4. Cómo se carga un cambio de catálogo (ejemplo)

Para la fracción VIII (pág. 51), 801–803 no cambian y entra la 804. Se haría con un script `DB/NNNN_…sql` y su rollback, aplicado semanas antes:

```sql
-- Agregar un valor nuevo: solo un INSERT con fecha de inicio
INSERT INTO cat_av_catalogo_item (catalogo, clave, descripcion, nombre_corto, clave_padre, orden, vigente_desde)
VALUES ('TIPO_OPERACION', '804', 'Comercialización o distribución de vehículos blindados', NULL, 'VIII', 4, '2027-06-01');
```

Si una clave **cambiara de significado** (como planteaba la pág. 31 con la 803), se cierra la versión vieja y se abre otra con la misma clave:

```sql
UPDATE cat_av_catalogo_item SET vigente_hasta = '2027-05-31'
 WHERE catalogo = 'TIPO_OPERACION' AND clave = '803' AND vigente_hasta IS NULL;
INSERT INTO cat_av_catalogo_item (catalogo, clave, descripcion, clave_padre, orden, vigente_desde)
VALUES ('TIPO_OPERACION', '803', '<nuevo significado>', 'VIII', 3, '2027-06-01');
```

- Los registros que **no cambian** no se tocan: siguen con `vigente_hasta = NULL`, **sin duplicarlos**.
- Un registro que **se elimina** solo se cierra con `vigente_hasta`. Nunca se borra, porque hay operaciones que lo usan.
- Un registro que solo **cambia de texto** se cierra y se abre uno nuevo con la misma clave, igual que el ejemplo.

## 5. Eficiencia

1. **Caché en memoria por día.** Los catálogos son pequeños (decenas de registros) y solo cambian en fechas conocidas. El helper guarda `(catalogo, fecha) → lista` y lo borra al cambiar el día o cuando el administrador edita un catálogo. Así, los 3 pasos de captura no consultan la BD en cada pantalla.
2. **Un índice** `(catalogo, vigente_desde, vigente_hasta)`: la consulta de vigentes lo usa directo.
3. **Sin procesos programados.** Nadie tiene que "activar" el catálogo nuevo el 01/06/2027; la comparación de fechas lo hace sola.
4. **Sin duplicar** lo que no cambia, así que la tabla crece solo con los cambios reales.
5. **Validación al guardar** con la misma consulta y la fecha de registro de la sesión, para que nadie mande un valor vencido desde el navegador.

## 6. Reglas para la pantalla de administración de catálogos

- Se puede **agregar** un registro con su `vigente_desde`.
- Un registro que ya usan operaciones **no se edita ni se borra**: solo se cierra (`vigente_hasta`) y se crea uno nuevo.
- No se permiten dos versiones de la misma clave con fechas que se encimen.
- Una vista previa muestra **"cómo se verá el combo en la fecha X"**, útil para revisar un cambio antes de que entre en vigor.

## 7. Tablas para Blindaje PF y PM (punto 3)

| Dato de la pantalla | Tabla | Situación |
|---------------------|-------|-----------|
| Folio | sesión (`folio_operacion_av`) | Existe (fase 1 del folio) |
| Actividad vulnerable | `cat_actividades_vulnerables` | Existe **vacía**; se le agregan fracción y vigencia |
| Tipo de operación (901 / 902) | `cat_av_catalogo_item` (`TIPO_OPERACION`) | Nueva |
| Instrumento monetario | `cat_av_catalogo_item` (`INSTRUMENTO`) | Nueva |
| Divisa | `cat_divisas` / `vw_divisas_empresa` | Existe (catálogo completo, MXN preseleccionado) |
| Tipo de cambio | `tc_empresa` | Existe (solo dólar → peso) |
| IVA | `parametros_sistema` (`IVA`) | Existe |
| Forma de pago | `cat_av_catalogo_item` (`FORMA_PAGO`) | Nueva |
| ¿Pagó un tercero? | Valor fijo Sí / No | No requiere tabla |
| Cliente PF: identificación, datos, domicilio | `clientes`, `cliente_identificacion`, `cat_identificaciones`, SEPOMEX | Existe |
| Cliente PM | Tablas PM actuales (selección de una lista) | Existe |
| Actividad económica / origen de los recursos | `actividad_empresa` + `cat_actividad_economica` / `vw_origen_recursos_empresa` | Existe |
| Beneficiario controlador (PF) | Por definir (¿`clientes` o tabla propia?) | Decisión pendiente |
| Estado del vehículo | `cat_av_catalogo_item` (`ESTADO_VEHICULO`) | Nueva |
| Nivel de blindaje | `cat_av_catalogo_item` (`NIVEL_BLINDAJE`) | Nueva |
| Tipo de inmueble | `cat_av_catalogo_item` (`TIPO_INMUEBLE`) | Nueva |
| Parte del inmueble | `cat_av_catalogo_item` (`PARTE_INMUEBLE`) | Nueva |
| CP del inmueble | `cat_*_spmx` (SEPOMEX) | Existe |
| La operación y los datos del bien | Por definir | Se decide al final, como acordamos |
| UMA y umbrales | `cat_av_uma`, `cat_av_umbral` | Nuevas |

## 8. Preguntas para Negocio

- **P1. Forma de pago:** ~~la columna "Vigente al 31/05/2027" está vacía~~. **Respondida 2026-11-27:** Negocio no ha definido esos datos. Se simulan 3 valores hasta el 31/05/2027 (Contado, Parcialidades, Crédito), obligatorios; desde el 01/06/2027 aplican los 5 del documento. Cuando Negocio mande la lista real se sustituye en la carga (`DB/0003`), sin cambiar código.
- **P2. Tipo de operación, fracción VIII:** ~~la pág. 31 y la pág. 51 traen listas distintas~~. **Respondida 2026-11-27:** se toma la **pág. 51**: 801 Venta de vehículos nuevos, 802 Venta de vehículos usados y 803 Intercambio o permuta de vehículos siguen igual; desde el 01/06/2027 entra la 804 Comercialización o distribución de vehículos blindados. (No afecta a blindaje.)
- **P3. Nivel de blindaje:** ~~el "9 No aplica" ¿aplica solo a marítimos y aéreos?~~ **Respondida 2026-11-27:** solo en Vehículos marítimos y aéreos (fr. VIII). En Blindaje (fr. IX) el combo muestra únicamente los 7 niveles A–E y es obligatorio. Se filtra por `clave_padre` en el mismo catálogo.
- **P4. Riesgos:** ~~¿el nivel de riesgo se copia o se configura otra vez?~~ **Respondida 2026-11-27:** se **copia sola**. El mismo script que carga la versión nueva copia el nivel de riesgo del registro viejo al nuevo cuando la clave es la misma. Los valores totalmente nuevos quedan sin nivel y la pantalla de riesgos los marca "Por configurar".

Lo que sigue abierto con Negocio y Cumplimiento está en [`dudas-negocio.md`](dudas-negocio.md).

## 9. Siguiente paso, una vez aprobado

**Hecho 2026-11-27:** `DB/0002_av_catalogos_vigencia.sql` (tablas y columnas) y `DB/0003_av_carga_catalogos_blindaje.sql` (18 actividades, 7 catálogos, 56 valores), con su rollback. Aplicados y probados solo en la BD local (vigencias al 27/11/2026 y al 01/06/2027, rollback y reaplicación).

Cambio respecto al diseño: `clave_padre` es `''` (no `NULL`) cuando el valor aplica a todas las fracciones, para que la llave única no deje pasar duplicados. La consulta de vigentes filtra con `clave_padre IN ('', ?)`.

`cat_av_uma` y `cat_av_umbral` quedan vacías hasta que Cumplimiento defina los umbrales (duda C1).

**Hecho 2026-11-27:** helper `src/lib/catalogosAV.js`:
- `vigentes(catalogo, fecha, fraccion)` y `actividadesVigentes(fecha)`, con caché en memoria que se vacía al cambiar el día (en la Ciudad de México) o con `limpiarCache()`.
- `valorVigente(...)` y `actividadVigente(...)` para validar al guardar.
- `fechaRegistro(req)`: lee `req.session.fecha_registro_av`, que `GET /actividades-vulnerables/new` fija junto con el folio.
- Endpoint `GET /actividades-vulnerables/catalogos/:catalogo[?fraccion=IX]` (también `ACTIVIDADES`) que regresa `{ fecha, valores }` para llenar combos por AJAX.

Siguiente: construir las pantallas de Blindaje (hoy las vistas de `views/actividades-vulnerables` siguen siendo copia de Remesas) y usar estos combos y validaciones.
