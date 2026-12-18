# Catálogo de actividad económica y giro mercantil en AV: hallazgos y propuesta

Fecha: 2026-12-16. Revisión hecha sobre la BD local (`compliancedb`, Docker, puerto 3307) y el código de `Develop`.
Implementado el mismo día: ver la sección 7.

## 1. Cómo maneja hoy el sistema el catálogo

### Tablas

| Tabla | Qué es | Llave | Hoy en local |
|---|---|---|---|
| `cat_actividad_economica` | Catálogo **global**: clave de 7 dígitos y descripción. No distingue PF/PM ni tiene vigencia | `cod_actividad` | 1,414 claves, todas con `status = 1` |
| `actividad_empresa` | Qué claves usa cada empresa **y su nivel de riesgo** (`id_nivel`). Es la matriz de riesgo PF por empresa | `cod_empresa, cod_actividad` | EM001 y EM002: 1,248 (viejo). EM003: 167 (nuevo) |
| `riesgos_cat_actividad_empresa` | Nivel de riesgo por empresa **y por `tipo_servicio`** (PF/PM) | — | EM003 / PM: 1,415 (viejo **y** nuevo) |
| `cat_av_catalogo` / `cat_av_catalogo_item` (DB-0002) | Catálogos SAT de AV **con vigencia** (`vigente_desde`, `vigente_hasta`), leídos con `catalogosAV.vigentes()` | `id` | No tienen actividad ni giro |

### Cómo llegan las claves a cada pantalla

| Forma de cargar | Pantallas | Qué ven hoy |
|---|---|---|
| **Global**: `catalogosBD.Cat_actividad_economica()` lee toda la tabla | Alta de PM nueva desde AV ("Actividad mercantil (giro)", [actividades-vulnerables-pm.js:366](../../src/routes/actividades-vulnerables-pm.js)), mantenimiento de PM, riesgos PM, empresas, agentes, corresponsales | **1,414 mezcladas** |
| **Por empresa**: `actividad_empresa` ⋈ `cat_actividad_economica` | AV PF paso 3 ([actividades-vulnerables-envio.js:260](../../src/routes/actividades-vulnerables-envio.js)), AV PM "Datos de seguridad" ([actividades-vulnerables-pm.js:193](../../src/routes/actividades-vulnerables-pm.js)), envío de remesas, autocompletar de `ajax-petitions.js` | Lo que tenga la empresa (EM003: las 167 nuevas) |
| "Cargar catálogo base" de riesgos ([riesgos.js:828](../../src/routes/riesgos.js), [riesgos-pm.js:470](../../src/routes/riesgos-pm.js)) | Copia **todo** `cat_actividad_economica` a la matriz de la empresa | Otra vía de mezcla: cualquier empresa que la use recibe viejo + nuevo |

La calificación de riesgo (`usp_califica_remesa_out`) toma `remesas_out.actividadEconomica` y su nivel de la
matriz de la empresa; la vista `vw_detalle_calificacion_giro_out` saca la descripción de `cat_actividad_economica`.
**Por eso las claves que se usen en AV tienen que seguir existiendo en `cat_actividad_economica`.**

### Validación en el servidor

- AV PF y AV PM (operación): `cboActividad` solo se recorta a 7 caracteres (`operacionAV.js:320` y `:482`); **no se valida contra ningún catálogo**.
- Alta de PM desde AV: se valida contra `cat_actividad_economica` completo (`operacionAVPM.js:78`), es decir, contra la mezcla.

## 2. De dónde salió la mezcla

- El catálogo de Prod (exportado el 2026-10-11, `db/catalogos/clientes/cat_actividad_economica.sql`) trae **1,247 claves** (el "viejo": `0111013 CULTIVO DE ALPISTE`, …). Ahí no estaba la mezcla.
- El seed local [`docker/seed/05_actividad_hidrocar.sql`](../../docker/seed/05_actividad_hidrocar.sql) dio de alta las **167 claves** de `Templates-Helpers/CATALOGO ACTIVIDAD ECONOMICA.xlsx` en el catálogo **global** y las ligó solo a EM003. Su propia cabecera ya advertía que las pantallas sin filtro las verían todas las empresas.
- El seed [`18_catalogos_riesgo_cliente_pm.sql`](../../docker/seed/18_catalogos_riesgo_cliente_pm.sql) copió después el catálogo global completo (viejo + nuevo) a la matriz PM de EM003.
- El Droplet se cargó con el dump de la BD local (camino A de `docs/despliegue-digitalocean/03-pasos-base-de-datos.md`), así que **muy probablemente tiene la misma mezcla**. No lo revisé.
- Las 167 claves nuevas no chocan con ninguna vieja: ninguna existía antes. Por eso se pueden separar sin perder datos.

## 3. Qué pide el SAT (instructivo nuevo, `instructivo_bli2.xlsx`)

| Persona del aviso | Campo | Catálogo |
|---|---|---|
| PF (3.5.1.1.8) | `<actividad_economica>` | "CATÁLOGO ACTIVIDAD ECONÓMICA provisto por la UIF" |
| PM (3.5.1.2.5) | `<giro_mercantil>` | "CATÁLOGO DE GIRO MERCANTIL, ACTIVIDAD U OBJETO SOCIAL provisto por la UIF" |
| Representante (3.5.1.2.6) y beneficiario controlador (3.6) | — | **No llevan actividad** |

Son **dos catálogos distintos**, uno por tipo de persona. Los dos vienen embebidos en el instructivo
(renglón 29, sección 3.5.1.1 PF: "Actividad Económica"; renglón 35, sección 3.5.1.2 PM: "Giro Mercantil").
El usuario los descargó a `../Información/PF - Actividad Económica.xlsx` y `../Información/PM - Actividad Económica - Giro Mercantil.xlsx`.

Revisión de los archivos (2026-12-16):

| | PF: Actividad económica | PM: Giro mercantil |
|---|---|---|
| Claves | 167 | 136 |
| Igual en `instructivo_bli.xlsx` (vigente) y en `instructivo_bli2.xlsx` (desde 01/06/2027) | Sí, idénticos | Sí, idénticos |
| Contra lo que ya hay en la BD | Son **las mismas 167 claves** del Excel de `Templates-Helpers` que cargó el seed 05. Solo difieren 8 descripciones en espacios dobles o "ü" | **Solo `1000000 NO APLICA` existe.** Las otras 135 son nuevas: el catálogo viejo de 1,247 claves **no es** el de giro de la UIF |
| Claves de 7 dígitos, sin duplicados | Sí | Sí |
| Descripción más larga | 152 | **237** (`5270013`): no cabe en `cat_actividad_economica.descripcion VARCHAR(200)` |
| Clave en ambos catálogos | `1000000 NO APLICA` | `1000000 NO APLICA` |

Detalles del texto oficial que se respetan tal cual en la carga (y se normalizan solo al generar el XML):
"LINGüISTICA", "ANTIGÜEDADES", un espacio doble en `5270013` y la errata "SREVICIOS FINANCIEROS" en una clave.

Conclusión: **el catálogo viejo (1,247) no sirve para ningún aviso de AV.** Es el catálogo de remesas y se queda solo para remesas.

## 4. Qué datos ya usan cada catálogo (local)

| Tabla | Registros | Clave nueva (PF) | Clave vieja |
|---|---:|---:|---:|
| `clientes` (PF) | 14 | 8 | 0 (el resto vacío) |
| `pm_datos_generales` (giro de la PM) | 3 | 0 | 3 |
| `remesas_out` | 32 | 21 | 2 |
| `empresas` | 5 | 0 | 5 |
| `agentes_sucursales` | 3,919 | 0 | 3,919 |

Hallazgo: en las operaciones **AV PM**, el combo "Datos de seguridad → Actividad económica" usa la matriz PF de EM003, así que
`remesas_out.actividadEconomica` de las operaciones PM quedó con **ocupaciones de persona física**
(por ejemplo "TRANSPORTE AEREO - PILOTOS DE AVIACION") en lugar del giro de la PM.

## 5. Propuesta

### Principio

- **Qué claves existen** lo decide el SAT y depende del **tipo de persona**: catálogo global de AV, con vigencia, uno para PF y otro para PM.
- **Qué nivel de riesgo tiene cada clave** sigue siendo **por empresa** (cada sujeto obligado calibra su matriz). Esto no cambia.
- El catálogo viejo **no se borra**: lo usan remesas, empresas, agentes y corresponsales (más de 3,900 registros). Solo se deja de mostrar en AV, y el nuevo deja de mostrarse fuera de AV.

### Cambios en BD: `DB-0016` (con su rollback)

1. **`cat_actividad_economica`**:
   - Agregar `ambito VARCHAR(3) NOT NULL DEFAULT 'GEN' COMMENT 'DB-0016 GEN remesas | AV solo Actividades Vulnerables'`.
   - `descripcion` se queda en 200: la clave `5270013` (237) se guarda ahí cortada; el texto completo está en `cat_av_catalogo_item`, que es de donde lo leen las pantallas de AV. Así el rollback no tiene que cambiar el tamaño de una columna de remesas.
   - Las 167 claves PF y las 136 PM (302 distintas, porque `1000000` está en las dos) quedan con `ambito = 'AV'`; el resto, `GEN`.
   - En Prod no existe ninguna: el script las inserta con el texto oficial (`INSERT … ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion), ambito = 'AV'`), así queda igual en local, en el Droplet y en Prod.
   - Siguen en esta tabla para que la calificación de riesgo y `vw_detalle_calificacion_giro_out` sigan funcionando sin tocar SPs ni vistas.
2. **`cat_av_catalogo`**: dos catálogos nuevos con vigencia, uno por tipo de persona, los dos con `vigente_desde = '2020-01-01'` (como el resto) y sin `vigente_hasta`, porque el formato de 2027 trae los mismos:
   - `ACTIVIDAD_ECONOMICA_PF`: 167 claves (`PF - Actividad Económica.xlsx`).
   - `GIRO_MERCANTIL_PM`: 136 claves (`PM - Actividad Económica - Giro Mercantil.xlsx`).
3. Con esto, cuando la UIF cambie un catálogo, se carga la versión nueva con su `vigente_desde` y se cierra la anterior con `vigente_hasta`, sin tocar el código. Es el mismo mecanismo que ya usan tipo de operación, instrumento, etc.

### Cambios en código

| Dónde | Cambio |
|---|---|
| `catalogosBD.Cat_actividad_economica()` | Filtrar `ambito = 'GEN'`: empresas, agentes, corresponsales, mantenimiento PM y riesgos PM dejan de ver las claves de AV |
| "Cargar catálogo base" (`riesgos.js:828`, `riesgos-pm.js:470`) | Copiar solo `ambito = 'GEN'`, para que no vuelva a mezclarse |
| AV PF paso 3 (`actividades-vulnerables-envio.js:260`) | Leer `catalogosAV.vigentes('ACTIVIDAD_ECONOMICA_PF', fecha)`, en lugar de la matriz de la empresa |
| AV PM, alta de PM nueva (`actividades-vulnerables-pm.js:366`) | Leer `catalogosAV.vigentes('GIRO_MERCANTIL_PM', fecha)` |
| AV PM, operación "Datos de seguridad" (`actividades-vulnerables-pm.js:193`) | El combo pasa a "Giro mercantil" del catálogo `GIRO_MERCANTIL_PM`. Se precarga con `pm_datos_generales.cod_actividad` **solo si es un giro válido**; si la PM viene de remesas con una clave vieja, el cajero elige el giro. Se guarda en `remesas_out.actividadEconomica` de esa operación, como ya pasa hoy; el expediente de la PM no se toca |
| AV PF paso 3 | Igual: precarga `clientes.actividadEconomica` solo si está en `ACTIVIDAD_ECONOMICA_PF`; si no, el cajero elige |
| Validación (`operacionAV.js:320`, `:482`; `operacionAVPM.js:78`) | Validar la clave con `catalogosAV.valorVigente` del catálogo que corresponde al tipo de persona y a la fecha de registro |
| Vistas `.hbs` de AV | El `<option value>` debe ser la **clave** (7 dígitos), no el `id` del item: `remesas_out.actividadEconomica` y `pm_datos_generales.cod_actividad` guardan la clave |
| `catalogosAV.CATALOGOS` | Registrar los dos códigos nuevos |
| Representante y BC | Sin cambio: el aviso no les pide actividad |

### Limpieza de la mezcla

| Dónde | Acción |
|---|---|
| Matriz PM de EM003 (`riesgos_cat_actividad_empresa`, tipo PM) | Quitar las 167 ocupaciones PF (no aplican a PM) y agregar las 136 claves de giro con un nivel de prueba. Va en un seed local (`docker/seed/20_…` con rollback) porque es dato de prueba. El nivel real de cada giro lo define Cumplimiento (duda C11) |
| PM de prueba en `pm_datos_generales` (3, con claves viejas) | Corregir su giro a una clave de `GIRO_MERCANTIL_PM` en el mismo seed |
| Matriz PF de EM003 (`actividad_empresa`) | Ya tiene solo las 167 nuevas: se queda |
| Seed 05 | Deja de insertar en el catálogo global (eso pasa a DB-0016); solo liga EM003 en `actividad_empresa` |
| Operaciones AV PM de prueba con ocupación PF en `remesas_out` | Son datos de prueba locales: se dejan como están, o se corrigen con el giro de su PM si se quieren usar en el XML |
| Droplet | Aplicar DB-0016 igual que en local. Antes, confirmar con una consulta que tiene la mezcla |

### Orden sugerido

1. DB-0016 (columna `ambito`, `descripcion` a 250, 302 claves AV, catálogos `ACTIVIDAD_ECONOMICA_PF` y `GIRO_MERCANTIL_PM`).
2. Código: separación GEN/AV en las pantallas de remesas y riesgos; AV PF y AV PM con su catálogo, precarga solo si la clave es válida, y validación en el servidor.
3. Seed local de limpieza de EM003 (matriz PM y las 3 PM de prueba). El seed 05 deja de insertar en el catálogo global.
4. Guion de prueba: PF, PM nueva, PM existente con giro viejo, y pantallas de remesas sin claves AV.
5. Droplet: confirmar la mezcla con una consulta y aplicar DB-0016 con el deploy.

## 6. Decisiones

- 2026-12-16: el catálogo de giro PM es el embebido en el instructivo (renglón 35), no el viejo de 1,247 claves.
  Queda resuelta la duda de la versión anterior de este documento.
- Pendiente de Cumplimiento: nivel de riesgo de cada giro PM y de cada actividad PF en la matriz de cada empresa (C11).

## 7. Implementación (2026-12-16)

Aplicado en la BD local; el rollback de DB-0016 y del seed 20 se probó y deja las tablas idénticas (conteo y suma de CRC32 por fila).

| Pieza | Qué quedó |
|---|---|
| `DB/0016_av_catalogos_actividad_pf_pm.sql` | Columna `ambito`; 302 claves AV en `cat_actividad_economica` (local: 1,247 GEN + 302 AV); `ACTIVIDAD_ECONOMICA_PF` 167 y `GIRO_MERCANTIL_PM` 136 en `cat_av_catalogo_item` |
| `catalogosAV.js` | `actividadesPorPersona(tipo, fecha)` para los combos (`id` = clave) y `actividadPorClave(tipo, clave, fecha)` para validar |
| Remesas y catálogos (`Cat_actividad_economica`, `remesas-envio.js`, autocompletar de `ajax-petitions.js`) | Solo `ambito = 'GEN'` |
| "Cargar catálogo base" de riesgos PF y PM | GEN y, si la empresa tiene la opción 74, el catálogo UIF de su tipo de persona |
| AV PF paso 3 | Combo y validación con `ACTIVIDAD_ECONOMICA_PF`; precarga del expediente solo si la clave es válida |
| AV PM operación | El combo pasa a "Giro mercantil" (`GIRO_MERCANTIL_PM`), precargado con el giro de la PM si es válido; la confirmación dice "Giro mercantil" |
| AV PM alta nueva | Combo y validación con `GIRO_MERCANTIL_PM` |
| Seeds | 05 solo liga las claves PF a EM003; 20 limpia la matriz PM y el giro de las 3 PM de prueba |

Encontrado de paso: la precarga de la actividad del cliente PF en el paso 3 nunca funcionó, porque leía
`dataCliente.actividadeconomica` y la columna es `actividadEconomica`. Quedó corregido junto con este cambio.

Sin cambio, a propósito:
- Reportes regulatorios de remesas (`ReportesReg_Cat_actividad_economica`, `vw_cat_actividad_economica`): siguen con el catálogo completo para poder filtrar operaciones con cualquier clave.
- Representante y beneficiario controlador: el aviso no les pide actividad.
- Las operaciones AV PM de prueba anteriores conservan la ocupación de PF en `remesas_out.actividadEconomica`.

### Prueba manual (la App la corre el usuario): pasó el 2026-12-17

1. AV PF (`hidrocar.aga.envio`): el combo de actividad del paso 3 muestra 167 ocupaciones; un cliente existente con actividad válida sale precargado; la operación termina y la confirmación muestra la actividad.
2. AV PM, PM registrada (BLINDAJES DE PRUEBA AV): el combo dice "Giro mercantil", muestra 136 giros y viene precargado con "INDUSTRIA - VEHICULOS BLINDADOS…"; la confirmación dice "Giro mercantil".
3. AV PM, PM nueva: el combo "Actividad mercantil (giro)" muestra 136 giros; se da de alta y su giro sale en el resumen.
4. Remesas / mantenimiento (empresas, agentes, corresponsales, PM): el combo de actividad ya no muestra ocupaciones como "ADMINISTRACION - CONTADORES Y AUDITORES" ni giros como "INDUSTRIA - AUTOMOTRIZ" (1,247 opciones).
5. Riesgos → catálogo de actividades PM de EM003: 1,384 registros, sin ocupaciones de PF.

Droplet: antes del deploy, confirmar la mezcla con
`SELECT COUNT(*) FROM cat_actividad_economica;` (1,414 = mezcla) y aplicar DB-0016 con `mysql --comments`.

## 8. Combos con búsqueda (2026-12-17)

Con catálogos de 136 a 250 opciones, los combos de AV PF y PM ahora muestran una lista corta (200 px con scroll) y un
campo "Escribe para buscar..." que filtra conforme se escribe, sin importar acentos, Ñ ni mayúsculas
("ensenanza" encuentra "ENSEÑANZA").

Estilos: los mismos que el resto de la App (`select2.min.js`, `select2.css` y las reglas de select2 de `AdminLTE.css`),
sin estilos propios. Se comparó contra un combo inicializado como en las demás pantallas y se ven iguales. Lo único
agregado es el borde rojo del combo cuando falta (como los demás campos de AV) y el texto del campo de búsqueda.

- Se usa el select2 4.0.3 que ya estaba en `src/public/js/plugins/select2/`. Los combos de AV ya tenían la clase
  `select2`, pero la librería no se cargaba en esas pantallas.
- `AVFormulario.js` (v1.8) convierte los combos de clase `select2` y los de más de 20 opciones de cada `form.av-form`.
  Los combos chicos (paso 1, vehículo, género) se quedan normales.
- Las vistas que cargan `AVFormulario.js` cargan antes select2 y su traducción al español.
- Los scripts de domicilio (`ajx.js`) cambian opciones y valores sin avisar; `AVFormulario.js` vuelve a pintar el
  combo cuando cambian sus opciones o cuando se le asigna un valor con `.val()`.
- Al marcar un campo en rojo, el foco va a la caja visible del combo.
- El repintado no dispara el `onchange="..."` del combo (jQuery lo ejecuta aunque el evento lleve namespace). Antes de
  v1.8, al llenar el Estado desde el CP se ejecutaba `getMpo()`, que recargaba los municipios y borraba el del CP.
- Ciudad desde el CP (`ajx.js` v1.0.2, partial de domicilio): se llena con la de SEPOMEX si el CP la trae; si no, se
  respeta lo capturado, salvo que viniera de otro CP. Se muestra como está en el catálogo (sin normalizar).

Prueba manual: en los combos de país, nacionalidad, actividad/giro, PM registrada, banco, divisa, clave de país del
teléfono, estado, municipio y colonia, escribir parte del texto y elegir; con CP nacional, estado, municipio y colonia
se llenan y se ven seleccionados; dejar uno vacío y enviar: sale en el aviso y el combo queda en rojo.

## 9. Resultado de la prueba manual (2026-12-17)

| Prueba | Evidencia | Resultado |
|---|---|---|
| 1. AV PF | Folio 901261217MSV7VU, CP 07010: actividad 6330200 (PF), municipio 005 y ciudad desde el CP | Pasó |
| 2-3. AV PM nueva | Folio 9012612177E7BFF, PM00326350001: giro 5730016, CP 44100 con estado, municipio, colonia y ciudad | Pasó |
| 4. Mantenimiento → Empresas | El combo no trae "contadores" ni "INDUSTRIA - AUTOMOTRIZ"; sí "automo" (19) y "SERVICIOS DE BLINDAJE" | Pasó |
| 5. Riesgos → actividad PM de EM003 | 1,384 registros (1,247 GEN + 136 giros + "0"), sin ocupaciones de PF | Pasó |

En la prueba 4, una primera búsqueda de "automo" y "blindaje" mostró "No results found"; al repetirla salieron los
resultados correctos. No se pudo reproducir (las 1,247 opciones vienen completas en el HTML) y esa pantalla no cambió.

## 10. Giro de la PM en Mantenimiento PM y en Riesgos (2026-12-17)

**Hallazgo.** En Mantenimiento → Persona Moral y en Riesgos → Calif. de riesgos x cliente PM → Consulta, el combo
"Actividad Mercantil" mostraba el catálogo de remesas (GEN, 1,247 claves: "AGRICULTURA", "CULTIVO DE ALPISTE"…). Las PM
dadas de alta desde AV tienen un giro de `GIRO_MERCANTIL_PM` (p. ej. 3380005), que no estaba en el combo: no salía
seleccionado y, al guardar en Mantenimiento, obligaba a cambiarlo por una clave de remesas y se perdía el giro del aviso.
La sección 5 había dejado esas pantallas en GEN a propósito, sin considerar que también editan las PM de AV.

**Decisión del usuario (opción A).** El sistema parte de la base de remesas, pero será solo para AV. Empresa con la
opción 74 (Actividades Vulnerables): el combo muestra solo los giros UIF vigentes (`GIRO_MERCANTIL_PM`). Empresa sin la
opción 74: sigue con GEN. No se mezclan los dos catálogos en el combo.

| Pieza | Qué quedó |
|---|---|
| `catalogosAV.empresaTieneAV(empresa)` | Opción 74 con acceso en `empresa_modulos_servicios` |
| `catalogosAV.actividadesPMEmpresa(empresa, claveActual)` | Lista del combo según la empresa. Si la PM tiene una clave que no está en la lista, se agrega al inicio con la leyenda "(no es del catálogo vigente: elige otra)", para que se vea qué tiene |
| `catalogosAV.validaActividadPM(empresa, clave)` | En empresa con AV, la clave debe ser un giro vigente; si no, error al guardar |
| `catalogos-persona-moral.js` y `riesgos-pm.js` | `GetCatalogosGenerales(req, 1, cod_actividad)` usa la lista nueva; el guardado de datos generales valida el giro |

Cómo se llega a cada pantalla (no hay opción "Mantenimiento" en el menú):
- `catalogos-persona-moral.js` (título "Mantenimiento Catálogo Cliente Persona Moral", con guardado): menú
  **Riesgos → Calif. de Riesgos X Cliente PM** (opción 30, página `/mantenimiento/persona-moral`).
- `riesgos-pm.js` (`/pld/detalleClientePM`, solo consulta): botón **"Ver Detalle del cliente"** del detalle de una
  remesa PM en PLD (`pld/remesa-detalle-pm.hbs`).

Sin BD nueva: no hay script en `DB/`.

Sin cambio, por ahora: la "Actividad Mercantil" de accionistas PM, propietarios y beneficiarios PM (secciones 3 y 7 de
`GetCatalogosGenerales`) sigue con GEN; el aviso no la pide.

Prueba con la BD local (script de Node contra `catalogosAV`): EM003 (con AV) da 136 giros y 3380005 queda en la lista;
una clave vieja (0111013) sale marcada y `validaActividadPM` la rechaza; una empresa sin AV da las 1,247 de GEN.

Prueba manual (la App la corre el usuario): pasó el 2026-12-17.
1. Riesgos → Calif. de riesgos x cliente PM → Consulta → editar "BLINDAJES DE PRUEBA AV": el combo muestra
   "INDUSTRIA - VEHICULOS BLINDADOS Y EQUIPO PARA EL BLINDAJE DE VEHICULOS" seleccionado y 136 opciones.
2. Mantenimiento → Persona Moral → la misma PM: igual; cambiar el teléfono y guardar: se guarda y el giro no cambia.

| Prueba | Evidencia | Resultado |
|---|---|---|
| 1. Riesgos → editar "BLINDAJES DE PRUEBA AV" | Combo con "INDUSTRIA - VEHICULOS BLINDADOS Y EQUIPO PARA EL BLINDAJE DE VEHICULOS" seleccionado | Pasó |
| 2. Mantenimiento PM → cambiar teléfono y guardar | PM00326341001: teléfono 57420145366 guardado, `cod_actividad` sigue en 3380005 | Pasó |

Prueba en el Droplet (release 20261217-211732, 25267f0), 2026-12-17: pasó. En Riesgos → Calif. de Riesgos X Cliente PM,
"BLINDAJES PRUEBA AV" muestra su giro seleccionado y el combo trae los giros UIF (empieza en "ASOCIACIONES -
ORGANIZACIONES CIVILES"); se guardó con el giro intacto. Para guardar pidió "No. de Empleados", que en el Droplet estaba
vacío.

Pendiente de decisión (usuario y Cumplimiento): esta pantalla viene de remesas y exige página web, escritura, folio
mercantil, objeto social y número de empleados, que el alta de PM desde AV no captura (las PM creadas desde AV los
tienen en NULL). Así, una PM de AV no se puede guardar aquí sin llenar datos que el aviso no pide. Propuesta: hacerlos
opcionales en empresas con la opción 74.
