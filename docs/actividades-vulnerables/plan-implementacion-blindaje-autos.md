# Plan de implementación: Blindaje de Autos (PF)

- **Autor:** Osiris Quiroz
- **Creado:** 2026-11-29
- **Estado:** D1 decidida (opción A, 2026-11-29); D2–D4 con sus valores por defecto mientras Negocio responde
- Relacionado: [`alcance.md`](alcance.md), [`plan-vigencias-catalogos.md`](plan-vigencias-catalogos.md), [`dudas-negocio.md`](dudas-negocio.md), [`mockups-blindaje.html`](mockups-blindaje.html)

## 1. ¿Qué les falta a los mockups?

Los mockups cubren la **captura**: actividad, cliente, cliente y transacción, y confirmación. Lo que no cubren:

| # | Falta | Por qué importa | ¿Bloquea autos? |
|---|-------|-----------------|-----------------|
| M1 | **Comprobante PF** después de confirmar (el de PM sí existe) | Cierra la operación; el cliente se lleva su constancia | Sí (se puede reusar el recibo de Remesas) |
| M2 | **Cliente nuevo**: el mockup solo muestra "Cliente encontrado" | El caso más común en un primer servicio | Sí |
| M3 | **Coincidencia en listas negras** (cliente y beneficiario controlador): qué ve el usuario y qué pasa | Es el control PLD principal | Sí (cliente: igual que Remesas; BC: duda C3) |
| M4 | **Alertas PLD y umbrales** (mensajes cuando una regla detiene o avisa) | Reglas de cotización, identificación y envío | No (se reusan los mensajes actuales) |
| M5 | **"¿Pagó un tercero?" = Sí**: qué datos se piden | Duda N4 sin respuesta | No (se guarda solo Sí/No) |
| M6 | **Consulta de operaciones AV** (buscar, ver detalle, reimprimir, cancelar) | Sin esto, una operación guardada no se puede volver a ver | Recomendado |
| M7 | **Riesgo del cliente** con los elementos nuevos (actividad, forma de pago, instrumento, terceros; págs. 62–70) | Lo pide el documento | No (fase 2) |
| M8 | **Aviso al SAT / reportes** | Salida regulatoria | No (fase 2) |
| M9 | **Pantalla de administración de catálogos** (solo existe como simulación) | Hoy los catálogos se cargan con scripts | No |

Del lado del **código**: la ruta `src/routes/actividades-vulnerables-envio.js` y las vistas de `src/views/actividades-vulnerables/` **siguen siendo una copia del envío de remesas** (transmisor, corresponsal, país destino, comisión…). Lo único propio de AV es el folio, la fecha de registro y los catálogos con vigencia (DB-0002/0003, `lib/catalogosAV.js`).

## 2. Decisiones que se necesitan antes de programar

| # | Decisión | Opciones | Recomendación |
|---|----------|----------|---------------|
| D1 | **Dónde se guarda la operación** | **A.** Una fila en `remesas_out` (folio en `cve_cobro`, tipo de servicio "AV") + una tabla nueva `av_operacion` con los datos propios (actividad, tipo de operación, instrumento, forma de pago, tercero, vehículo, BC). **B.** Solo tablas nuevas. | **Decidido 2026-11-29: A.** `remesas_out` la leen 96 SPs y 13 vistas: reglas PLD (acumulados, umbrales), riesgo, consultas, bloqueos y reportes. Con A todo eso ve las operaciones AV sin crear SPs. Con B habría que rehacer esa lógica. |
| D2 | ¿El monto incluye IVA? (N2) | Total = monto + IVA, o el monto ya lo incluye | Mientras no respondan: **monto + IVA**, como en los mockups |
| D3 | Dónde se guarda el **beneficiario controlador** | En `clientes` (se puede buscar y reusar) o solo dentro de la operación | Dentro de la operación (`av_operacion`) en esta fase; se mueve a `clientes` si Negocio pide reusarlo (N6) |
| D4 | Campos del vehículo obligatorios (N5) | Todos, o REPUVE y placas opcionales si es nuevo | Todos obligatorios, salvo REPUVE y placas cuando el estado es "Nuevo" |

Las demás dudas abiertas no detienen el desarrollo; se usa lo que dice la columna "Qué hicimos mientras" de `dudas-negocio.md`.

## 3. Pasos para implementar Blindaje de Autos (PF)

Cada paso termina con algo que se puede probar en la app local.

1. **BD: tabla de la operación AV** — **Hecho 2026-11-29:** `DB/0004_av_operacion.sql` y su rollback, aplicados y probados en local (VIN inválido, folio duplicado y monto 0 se rechazan). `av_operacion` guarda el folio, la empresa, la fecha de registro, la actividad, los ids de catálogo (tipo de operación, instrumento, forma de pago, estado del vehículo, nivel de blindaje), la divisa, el monto, el IVA, el total, el tipo de cambio, el tercero, los datos del vehículo (marca, modelo, año, VIN, REPUVE, placas) y los del BC. Con D1-A, además se revisa qué valores fijos se mandan a `usp_genera_preoperacion_app` (DB-0001) para los campos de remesa que no aplican.
2. **Paso 1, Actividad y cotización**: nueva vista y ruta que reemplazan la cotización de remesas. Combos desde `catalogosAV` (actividad IX, tipo de operación 901, instrumento, forma de pago); divisa con MXN preseleccionado; panel de cotización con IVA de `parametros_sistema` y tipo de cambio de `tc_empresa`; reglas PLD del momento 6 (cotización).
3. **Paso 2, Cliente**: se reusan la búsqueda (`usp_busquedaCliente`), el partial de identificación y la validación en listas (momento 4). Se agrega el camino de **cliente nuevo** (M2) y el de **coincidencia en listas** (M3), igual que en Remesas.
4. **Paso 3, Cliente y transacción**: partials de datos adicionales y domicilio; contacto (lada + teléfono = 10 dígitos, email); actividad económica y origen de los recursos; beneficiario controlador con su validación en listas; datos del vehículo (VIN de 17 caracteres sin I, O ni Q; año; estado; nivel de blindaje A–E). Validación en el navegador (`FormsValidations/ActividadesVulnerables-Validation.js`) **y** en el servidor.
5. **Paso 4, Confirmación v2**: pantalla de resumen y modal corto. Al confirmar se revalida todo en el servidor (folio de la sesión, valores vigentes en la fecha de registro, montos) y se aplican las reglas del momento 5 (envío). Se guarda en una transacción: `remesas_out` + `av_operacion` + bitácora.
6. **Comprobante** (M1): se adapta el recibo de remesas (plantilla e impresión) con los datos de la operación de blindaje.
7. **Consulta de operaciones AV** (M6): listado por fecha y folio, detalle y reimpresión del comprobante. La cancelación se puede dejar para después.
8. **Menú y permisos**: la opción 74 ya existe; se revisa que apunte al flujo nuevo y que el perfil "vendedor" pueda registrar.
9. **Pruebas de punta a punta en la BD local**: cliente existente, cliente nuevo, cliente en listas, BC en listas, regla PLD que detiene, montos con IVA, vehículo nuevo y usado, folio vencido o repetido, valor de catálogo vencido.

### Avance (2026-11-29)

Pasos 1 a 7 y 9 **hechos** y probados en la app local (sin commit):

- Ruta `src/routes/actividades-vulnerables-envio.js` reescrita (ya no es copia de remesas): `/actividades-vulnerables/new` → `new-operacion` → `cliente` / `new-busqueda` → `datos` / `new-datos` → `confirmacion` / `new-confirmar` → `comprobante/:folio`; además `cancelar` y `consulta`.
- `src/lib/operacionAV.js`: validaciones del servidor y guardado (preoperación F en `remesas_out` + `av_operacion`; al confirmar, `remesas_out` 'R' y `av_operacion` 'A' en una transacción, luego `usp_califica_remesa_out`). `remesas_out`: transmisor = empresa, corresponsal = agente del usuario, `tipo_servicio = 'AV'`.
- Vistas `blindaje-paso1..3`, `blindaje-confirmacion` (v2), `blindaje-comprobante`, `consulta`, partials `av-pasos` y `av-cotizacion`; validación en navegador `FormsValidations/BlindajeValidation.js`. Se borraron las vistas copiadas de remesas.
- Probado con EM003 / `hidrocar.aga.envio`: operación completa en MXN, cotización en USD (TC de `tc_empresa`), cliente nuevo y existente (precarga), validaciones del servidor (tipo 902, monto 0, EUR, fracción VIII, valor de catálogo falso, VIN con O, RFC, lada+teléfono, año, email, REPUVE/placas en usado), cancelar (borra la preoperación), confirmar sin pasar por los pasos y comprobante inexistente.

Pendientes y observaciones:

- ~~**Menú (paso 8):** la consulta solo se abría desde el comprobante.~~ Resuelto el 2026-12-04 con DB-0006 (ver abajo).
- ~~**Listas negras del BC:** en local no hay credenciales del proveedor, así que con BC = Sí la operación se detiene ("no fue posible validar"), como se diseñó. El caso con coincidencia no se pudo probar en local.~~ Resuelto el 2026-12-05 con el modo simulado de listas (ver abajo).
- ~~**Reglas PLD:** no se había probado una regla que detenga la operación.~~ Probado el 2026-12-05 con la regla 43 (ver abajo); quedan dudas C7 y C8.
- ~~**Calificación de riesgo:** `usp_califica_remesa_out` corre sin error pero deja `calificacion = 0`.~~ Resuelto el 2026-12-05 con una matriz de riesgo propia para AV (ver abajo); los elementos nuevos siguen en M7, fase 2.
- ~~**Hora:** `fn_getdate()` en el contenedor local regresa UTC (la confirmación sale 15:44 contra 09:44 local); es igual que remesas.~~ Resuelto el 2026-12-05: el MySQL local (`docker/mysql/conf.d/compliance.cnf`) y la guía del Droplet quedan en `default-time-zone = '-06:00'`. `fn_getdate()` es `now()`, así que antes una operación hecha después de las 18:00 se guardaba con la fecha del día siguiente en `remesas_out` mientras `av_operacion.fecha_registro` (de Node) tenía la correcta. Desfase fijo y no 'America/Mexico_City' porque México no tiene horario de verano desde 2022 y el nombre impide arrancar MySQL sin las tablas de zonas horarias. Los datos ya guardados no se convirtieron: los registros locales anteriores siguen en UTC.

### Avance (2026-12-04): beneficiario controlador según el documento oficial

Al revisar la prueba se vio que el BC no seguía el documento (págs. 12 a 16): faltaban país de nacimiento, nacionalidad y género, el domicilio era un texto libre y se capturaba dentro del paso 3. Se rehízo:

- **`DB/0005_av_operacion_bc.sql`** (+ rollback): tabla `av_operacion_bc` (folio + consecutivo, FK a `av_operacion` con borrado en cascada) con identificación (incluye expedición, vencimiento y país de emisión), datos adicionales, domicilio estructurado + texto armado, contacto, resultado de listas y `cod_cliente_origen`. Mueve los BC existentes y quita las 14 columnas `bc_*` de `av_operacion`. Aplicado, revertido y vuelto a aplicar en local; el rollback deja `av_operacion` idéntica a DB-0004.
- **Pantallas** `blindaje-bc-identificacion`, `blindaje-bc-datos`, `blindaje-bc-contacto` (partial `av-bc-pasos`), rutas `/actividades-vulnerables/bc/*`: al marcar "Sí" en el paso 3 se guarda lo capturado (`req.session.avPaso3`) y se abre la 9.1; la captura en curso vive en `req.session.avBCCaptura` y, al terminar la 9.3 con listas negras, pasa a `req.session.avBC`. "Regresar al paso 3 sin cambios" descarta la captura en curso. En el paso 3, "SI" muestra un "+" con el detalle y "Editar".
- **"Buscar cliente"** (9.1): consulta de solo lectura en `clientes` por nombre y fecha de nacimiento; precarga 9.2 y 9.3; detiene si está bloqueado o dado de baja; rechaza que el BC sea el mismo cliente.
- **Servidor** (`operacionAV.js`): los datos adicionales, el domicilio y el contacto se validan con las mismas funciones para el cliente y el BC; la colonia del BC se valida contra SEPOMEX. Al continuar el paso 3 se revalida el BC completo y se exige la validación en listas. El guardado inserta en `av_operacion_bc`; confirmación y comprobante muestran el BC completo.
- El paso 3 ahora conserva lo capturado al regresar desde la confirmación (antes se recargaba desde el cliente y se perdía el vehículo).
- El partial `identificacionCte-ctr.hbs` acepta `urlcancelar`: en AV (paso 2 y 9.1) "Cancelar operación" ya cancela la operación AV, no la de remesas.
- Probado en la BD local sin levantar la app (script de prueba): validaciones de las tres pantallas, búsqueda sin alta, rechazo del mismo cliente, colonia que no es del CP, domicilio extranjero, paso 3 sin BC o sin listas, confirmación con BC (folio de prueba `901261204NC3GC2`), comprobante y compilación de las vistas.
- **Pendiente de probar en la app:** el recorrido en el navegador. En local la 9.3 se detiene en "No fue posible validar al beneficiario controlador en listas negras" porque no hay credenciales del proveedor, así que la captura del BC no se puede terminar en local (mismo pendiente de listas de arriba).

### Avance (2026-12-04): pendientes cerrados en local

- **"NO EXISTE VALOR" en origen de recursos:** el id 0 del catálogo (`vw_origen_recursos_empresa`) ya no sale en el combo del paso 3 ni pasa la validación del servidor (`a.id <> 0`), igual que hace `catalogosBD.js` en otros combos.
- **Opción de menú de la consulta:** `DB/0006_av_menu_opciones.sql` (+ rollback) da de alta en `seg_modulos` la 74 "Actividades Vulnerables" (antes solo existía en el seed local) y la 75 "Consulta de Actividades Vulnerables" (orden 2, después de la 74), y se las asigna solo al súper usuario (0); cada ambiente las asigna a sus perfiles y habilita la empresa en `empresa_modulos_servicios` con la 74. La 75 se oculta si la empresa no tiene la 74 (`config_gral.js`, `MODULOS_DEPENDIENTES`). En las rutas, la consulta y el comprobante piden en el perfil la 74 o la 75; el registro sigue pidiendo la 74. El seed `docker/seed/11_*` quedó solo con los datos de prueba (acceso de EM003, perfil 27 con 74 y 75) y ahora requiere DB-0006. Aplicado, revertido y vuelto a aplicar en local; probado con script: menú de EM003 (perfil 27 y 0), menú vacío en una empresa sin AV, y un perfil solo con la 75 entra a consulta y comprobante pero no al registro.

### Avance (2026-12-05): regla PLD que detiene la operación

- **Seed local `docker/seed/12_seed_regla_pld_av.sh`:** activa en EM003 la regla 43 (idRegla 80, monto en MXN) con límite de 500,000 y bloqueo.
- **Cómo se evalúa:** `usp_validacion_reglasPLD_OUT_V2` recorre las reglas tipo I activas de la empresa (no filtra por momento) contra la preoperación de `remesas_out`, que AV crea en el paso 2. Por eso la regla 43 detiene la operación ya en el paso 2 (momento 4). En el momento 6 (cotización) todavía no hay preoperación y el SP no evalúa nada, igual que en remesas.
- **Hueco encontrado:** antes, al detenerse se borraba la preoperación y el cajero se quedaba en el paso 2 con el mismo folio. Al reintentar, la regla 43 encontraba su propio bloqueo y regresaba '02', que Node tomaba como '00': la operación pasaba. Además, el bloqueo quedaba apuntando a una operación borrada.
- **Decisión (2026-12-05): retener y terminar.** Si la regla deja un bloqueo vigente (08 o 10), la operación se conserva (status F + bloqueo) para Cumplimiento, se termina en sesión y se regresa a una operación nueva con el aviso "quedó retenida para revisión de Cumplimiento" y el folio (`terminaSiRetenida` en la ruta, `operacionAV.operacionRetenida`). `registrarPreoperacion` rechaza un folio retenido. Si se detiene sin bloqueo (por ejemplo, listas negras sin validar), se mantiene lo de antes: se borra la preoperación y se puede reintentar.
- **Probado en local** con la ruta del paso 2 y una petición simulada (sin enviar correos): 950,000 queda retenida y se termina la sesión, el reintento con el mismo folio se rechaza, y 300,000 pasa. Falta el recorrido en el navegador.
- Dudas abiertas: cómo se libera una operación AV retenida (C7) y qué reglas de remesas aplican a AV (C8).

### Avance (2026-12-05): calificación de riesgo

- **Causa de la calificación 0:** `usp_califica_remesa_out` → `usp_calificaRiesgo` solo evalúa los campos de la matriz `cat_empresa_campos_riesgo` de la empresa para el `tipo_servicio` de la operación y su nivel de monto. Las operaciones AV llevan `tipo_servicio = 'AV'`, y la pantalla *Riesgos → Configuración de Catálogos → Envíos de remesa PF* solo configuraba '02' (efectivo) y '03' (depósito), así que AV nunca tenía campos. Además, en la BD local la matriz está vacía para todas las empresas, así que ahí también las remesas califican 0.
- **Decisión (2026-12-05): pestaña propia.** En esa pantalla se agregó la pestaña *Actividades Vulnerables* (`tipo_servicio` 'AV', envío 'PEN'), visible solo si la empresa tiene acceso a la opción 74 (`routes/riesgos.js`, `views/riesgos/config-catalogos-envios.hbs`). Cumplimiento elige los campos y porcentajes de AV aparte de remesas. Se guarda con el mismo endpoint (`/riesgos/ajx/updCamposNV`). Sin cambios en los SPs ni scripts de BD.
- **Pendiente por ambiente:** cada empresa con AV tiene que configurar su matriz AV; sin ella, sus operaciones AV siguen calificando 0. Los campos son los mismos de remesas: instrumento, forma de pago y los demás elementos nuevos del documento siguen en M7, fase 2.
- **Seed local `docker/seed/13_seed_matriz_riesgo_av.sh`:** matriz AV de EM003 (divisa, identificación, estado y actividad, 25 % cada uno) y niveles de prueba en sus catálogos de riesgo.
- **Probado en local:** recalculada la operación `901261204NC3GC2` con `usp_califica_remesa_out`: calificación 2 (Medio), 4 campos calificados, 0 sin validar. La pantalla, simulada sin levantar la app, arma la pestaña con los campos marcados para EM003 y no la muestra en EM001 (sin AV). Falta el recorrido en el navegador.

### Avance (2026-12-05): listas negras simuladas en local

- **Decisión (2026-12-05): modo simulado.** `src/lib/Apis/Listas.js` (`resultadoSimulado`): con `LISTAS_SIMULADAS=1` en el `.env` no se consulta ningún proveedor; el apellido paterno "COINCIDENCIA" (o una razón social que lo contenga, en PM) regresa una coincidencia (01) con un registro de "LISTA SIMULADA", y cualquier otro nombre regresa sin coincidencias (00). Sin la variable el código hace lo mismo que antes. Documentada en `.env.example`; **nunca** se pone en un servidor.
- Aplica a todo lo que usa `validaListasNegras`: el BC de AV (9.3), el cliente (regla 5 en el momento 4) y remesas. Con el cliente, una coincidencia simulada lo deja bloqueado (status 08) y registra la coincidencia en las tablas de Cumplimiento de la BD local, igual que una real.
- **Probado en local** con la ruta de la 9.3 (captura del BC simulada): "COINCIDENCIA" muestra "tiene coincidencia en listas negras" y no continúa; otro apellido termina la captura (`SIN COINCIDENCIA`) y regresa al paso 3; sin la variable sale "No hay credenciales configuradas", como antes.
- Con coincidencia, el BC solo se detiene en pantalla: no se registra bloqueo ni coincidencia para Cumplimiento (duda C3).

### Avance (2026-12-08): versión PM, decisiones y datos de prueba

- **Decisión (2026-12-06):** AV PM es una opción propia bajo "Operaciones PM" (menú 60), como el envío de remesa PM. Reusa lo común de AV (actividad, liquidación, vehículo, BC 9.1–9.3, confirmación, comprobante); la consulta es una sola para PF y PM.
- **Decisión (2026-12-08):** se pide la **cuenta origen** de la PM, como el documento (pág. 85), elegida de sus cuentas registradas (`vw_pm_datos_bancarios`, endpoint `/ajx/get_datos_cliente_datos_bancarios`). Duda N11 para Negocio.
- **Datos de prueba:** seed local 16 (`docker/seed/16_seed_persona_moral_av.sh`): PM `BLINDAJES PRUEBA AV` en EM003 con dos cuentas. Probado: `Cat_clientes_pm` la regresa y `Get_vw_pm_datos_bancarios` sus dos cuentas; rollback y recarga probados. El seed también da el acceso (ver abajo).
- **Opción de menú (DB-0007, 2026-12-08):** opción 76 "Actividades Vulnerables" hija de Operaciones PM (60), página `/actividades-vulnerables-pm/new`, solo perfil 0. Sin acceso de empresa propio: `config_gral.js` la oculta junto con la 75 si la empresa no tiene la 74. Además el menú PM solo aparece si la empresa tiene `empresas.operaPersonaMoral = 'S'` (lo filtra `vw_perfil_modulos`); el seed 16 lo pone en EM003 y da 60 y 76 al perfil 27. Aplicado, revertido y reaplicado en local; probado con `Get_menu_sistema`: EM003 ve "Operaciones PM → Actividades Vulnerables", EM001 no. La ruta aún no existe (404 si se abre).
- **Pantallas (decidido 2026-12-08):** varios BC por operación PM, en una lista con Ver detalle, Quitar y Agregar otro BC; una sola pantalla después del paso 1 (PM, cuenta origen, datos de seguridad, lista de BC, vehículo).
- **BD (DB-0008, 2026-12-08):** `av_operacion.tipo_persona` y la cuenta origen copiada (`cta_origen_*`); `cod_cliente` guarda el `cod_pm`. Aplicado, revertido (definición idéntica) y reaplicado en local; las 10 operaciones existentes quedaron PF.
- **Pantallas PM (2026-12-08):** `src/routes/actividades-vulnerables-pm.js` (registrado en `index.js`). Flujo: 1 Actividad (vista de PF) → 2 Persona moral y transacción (`blindaje-pm-datos.hbs` + `BlindajePMValidation.js`) → 3 Confirmación (`blindaje-pm-confirmacion.hbs`) → comprobante y consulta comunes (`/actividades-vulnerables/comprobante/:folio`, `/consulta`, con columna Persona).
  - Paso 2: combo de PM (`Cat_clientes_pm`), tabla de cuentas que se carga al elegirla (`/actividades-vulnerables-pm/cuentas/:cod_pm`), actividad económica y origen de recursos (`tipo_producto 'PE'`), lista de BC y vehículo. La PM debe estar activa, con nivel de riesgo y sin bloqueo en `clientes_bloqueados_pm` (08/10).
  - BC: Agregar / Editar / Quitar mandan la pantalla sin validar a `/bc/iniciar` o `/bc/quitar`, que la guardan en sesión; las pantallas 9.1–9.3 son las de PF (con `avBase`); al terminar la 9.3 se valida en listas negras y entra a `req.session.avBCs`. No se acepta la misma persona dos veces (nombre + fecha de nacimiento).
  - Al continuar el paso 2: preoperación (status F, `remesas_out.tipo_remesa 'PM'`, `data_1` = cuenta, `cod_remitenteAsociado` = `cod_pm`) y reglas PLD de PM momento 4 (`aplicacion_reglas_pld_out_pm`), como el envío PM. En el paso 1 no se aplican reglas PM: la consulta de reglas externas no filtra por momento y la de listas pide la PM.
  - Confirmar: no modifica el expediente de la PM; guarda los BC con consecutivo 1..n en `av_operacion_bc` y califica con `usp_califica_remesa_out_pm`.
  - Las vistas compartidas (paso 1, BC, `av-pasos`) toman la URL base de `res.locals.avBase`; el vehículo pasó al partial `av-vehiculo.hbs` y a `BlindajeVehiculo.js` (PF y PM).
  - Probado en local (HTTP con el usuario `hidrocar.aga.envio` y en el navegador): dos BC, duplicado rechazado, quitar, editar, regreso sin cambios, confirmación, comprobante, consulta; `av_operacion` PM con cuenta BANORTE USD y `av_operacion_bc` 1 y 2. PF sigue funcionando (paso 1 → 2).
- **Riesgo PM (2026-12-08):** `usp_calificaRiesgo_pm` toma la matriz solo por `tipo_operacion = 'ENV'` (la de Riesgos PM → Envíos, tipo de servicio 02), sin separar por tipo de servicio, así que AV PM usa la misma matriz que la remesa PM. Decidido: AV se distingue con el campo 8 "Tipo de servicio" (`remesas_out.tipo_servicio = 'AV'`); `DB/0009` agrega `AV` a `cat_tipo_servicio_pm`. Seed local 17 (`17_seed_matriz_riesgo_av_pm.sh`): matriz de envíos PM de EM003 (agente, divisa, tipo de servicio, empresa cliente) y niveles de prueba. Probado: las operaciones AV PM califican 1.50 → 2 con los 4 campos validados (AV en nivel 3), recalculadas con el SP y en una operación nueva desde la app. Sin cambios en código ni SPs. DB-0009 aplicado, revertido (tabla idéntica) y reaplicado en local.
- **Falta:** revisar con Negocio la duda N11 (cuenta origen).

**Después (fase 2):** versión PM del mismo flujo (portal `-pm`), blindaje de inmuebles (902, mismos pasos con otros datos del bien), riesgo con los elementos nuevos (M7), avisos al SAT (M8) y la pantalla de administración de catálogos (M9).
