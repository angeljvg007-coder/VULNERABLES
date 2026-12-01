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

- **Menú (paso 8):** la opción 74 ya apunta a `/actividades-vulnerables/new`. La consulta solo se abre desde el comprobante; falta una opción de menú propia (requiere script de BD).
- **Listas negras del BC:** en local no hay credenciales del proveedor, así que con BC = Sí la operación se detiene ("no fue posible validar"), como se diseñó. El caso con coincidencia no se pudo probar en local.
- **Reglas PLD:** EM003 no tiene reglas activas en la BD local; los momentos 6, 4 y 5 se llaman pero no se probó una regla que detenga la operación.
- **Calificación de riesgo:** `usp_califica_remesa_out` corre sin error pero deja `calificacion = 0`; revisar con los elementos nuevos de riesgo (M7, fase 2).
- **Hora:** `fn_getdate()` en el contenedor local regresa UTC (la confirmación sale 15:44 contra 09:44 local); es igual que remesas.

**Después (fase 2):** versión PM del mismo flujo (portal `-pm`), blindaje de inmuebles (902, mismos pasos con otros datos del bien), riesgo con los elementos nuevos (M7), avisos al SAT (M8) y la pantalla de administración de catálogos (M9).
