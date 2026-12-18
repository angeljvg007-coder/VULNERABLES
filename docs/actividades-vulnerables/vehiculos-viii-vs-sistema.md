# Fracción VIII, Vehículos aéreos, marítimos o terrestres: comparación con lo que ya tenemos

Fecha: 2026-12-17. Autor: Osiris Quiroz.

Fuentes:
- `../Información/VIII-VEHICULOS/VIII. Vehiculos_27nov26.pdf` (maqueta de Negocio, 19 láminas).
- `../Información/compilado_formatosofic_24sep26.pdf`, **Anexo 8** (formato oficial del aviso, fr. VIII), comparado con el Anexo 9 (Blindaje).
- `../Información/VULNERABLES 25NOV2026.pdf` (págs. 31 y 51, tipo de operación; catálogo de nivel de blindaje).
- `../Información/Comparativo_Tipo_Operacion_Actividades_Vulnerables_2027.xlsx`.
- La BD local (`compliancedb`) y el código de AV (`src/lib/operacionAV.js`, `src/routes/actividades-vulnerables-*.js`, `src/views/actividades-vulnerables/`).

## 1. Orden de captura: maqueta VIII contra el flujo actual

| Paso | Maqueta VIII (PDF) | Flujo actual (Blindaje PF) |
|---|---|---|
| 1 Actividad | Solo el combo de actividad y el folio | Actividad, **tipo de operación** y **liquidación** (instrumento, forma de pago, divisa, monto, tercero) con cotización e IVA |
| 2 Cliente | Identificación, nombre, fecha de nacimiento, **RFC y CURP** | Igual (RFC y CURP ya están) |
| 3 Cliente y transacción | Contacto (clave país, lada, teléfono, email) → seguridad (actividad económica, origen de recursos) → BC Sí/No → figuras jurídicas → **tipo de operación** → **tipo de vehículo** → datos del vehículo → **liquidación** → Guardar | Datos adicionales y domicilio → contacto → seguridad → BC → figuras jurídicas → vehículo |
| 4 | — | Confirmación y comprobante |

La diferencia: en la maqueta VIII el tipo de operación y la liquidación pasan al **final** del paso 3. La maqueta de Blindaje (IX) los tenía en el paso 1, que es como está construido.

**Decisión del usuario (2026-12-17): se queda el orden actual.** Para la VIII solo se agrega al paso 1 el **tipo de vehículo**, porque decide qué datos del vehículo se piden en el paso 3.

## 2. Qué cambia en campos y catálogos (Anexo 8 contra Anexo 9)

### Igual que Blindaje
Persona objeto del aviso (PF, PM), domicilio nacional y extranjero, teléfono con clave de país, correo, BC (solo PF) con `total_fig_juridicas`, liquidación (fecha de pago, forma de pago, instrumento, moneda, monto, tercero SI/NO), aviso por acumulación, CP de la sucursal y fecha de la operación. Los catálogos de instrumento, forma de pago, moneda, país y actividad económica o giro son los mismos.

### Diferente

| # | Tema | Anexo 8 (VIII) | Blindaje hoy (IX) |
|---|---|---|---|
| V1 | Tipo de operación | 801 Venta de vehículos nuevos, 802 Venta de vehículos usados, 803 Intercambio o permuta. Desde el 01/06/2027 entra la **804** Comercialización o distribución de vehículos blindados (pág. 51 y Comparativo 2027) | 901 vehículo, 902 inmueble |
| V2 | Tipo de vehículo | **Terrestre, marítimo o aéreo** (`<tipo_vehiculo>`), independiente del tipo de operación | No existe: 901 ya es "vehículo terrestre" |
| V3 | Datos del terrestre | Marca (1-40), modelo (1-40), año, VIN (17), REPUVE (8), placas (1-12), nivel de blindaje | Lo mismo **más el estado** Nuevo/Usado (`<estado_bien>`) |
| V4 | Datos del marítimo y del aéreo | Marca (1-40), modelo (1-40), año, **número de serie (20)**, **bandera** (país, 2 letras), **matrícula (1-12)**, nivel de blindaje | No existen |
| V5 | Estado del vehículo | **No existe** en el aviso: lo da el tipo de operación (801 nuevo, 802 usado) | Obligatorio |
| V6 | Nivel de blindaje | Mismo catálogo **más "9 No aplica"** | Solo A a E (7 claves) |
| V7 | Marca y modelo | La maqueta dice "Catálogo de autos" | Texto libre |
| V8 | Umbrales | Los de la fr. VIII (identificación, aviso y efectivo del art. 32) **no vienen en el PDF** | Los de Blindaje (simulados) |
| V9 | Folio | La maqueta muestra 901… (copiado de Blindaje) | Prefijo 901 fijo |

## 3. Contra la aplicación y la BD

### Lo que ya sirve sin cambios
- `cat_actividades_vulnerables` ya trae la VIII (id 9).
- El motor de catálogos con vigencias y `clave_padre` (`cat_av_catalogo_item`, `catalogosAV.vigentes(catalogo, fecha, fraccion)`) se diseñó justo para esto: los valores de la VIII se cargan con `clave_padre = 'VIII'`.
- `cat_av_umbral` ya tiene umbrales por tipo de operación (está vacía y se simulan).
- Pasos 1-2-3, cliente PF, PM registrada y PM nueva, BC (uno en PF, varios en PM), listas negras, reglas PLD (momento 4/5), riesgo (tipo de servicio AV), preoperación en `remesas_out` + `av_operacion`, confirmación, comprobante y consulta.
- `av_operacion.veh_*` cubre el vehículo terrestre; `veh_estado_item_id` ya acepta NULL.

### Lo que falta o está fijo en Blindaje

| Dónde | Qué |
|---|---|
| `operacionAV.js:262` y `:266` | `validarOperacion` rechaza todo lo que no sea fracción IX y tipo 901 |
| `operacionAV.js:29` | `FRACCION_BLINDAJE = "IX"` se usa para filtrar el nivel de blindaje y para preseleccionar la actividad (rutas PF y PM) |
| `operacionAV.js` `validarVehiculo` | Exige estado del vehículo; solo valida el terrestre |
| `partials/av-vehiculo.hbs`, `BlindajeVehiculo.js` | Solo el formulario del terrestre, con estado |
| Confirmación, comprobante, consulta | Muestran el estado; no conocen número de serie, bandera ni matrícula |
| `catalogosFunctions.generarFolio_operacion_av` | Prefijo `901` por defecto |
| `cat_av_catalogo_item` | Faltan TIPO_OPERACION 801-803, "9 No aplica" en NIVEL_BLINDAJE, un catálogo TIPO_VEHICULO |
| `av_operacion` | Faltan tipo de vehículo, número de serie, bandera y matrícula |
| Empresa-actividad (N8) | Decidido el 2026-12-11, **no implementado**: hoy el combo muestra las 17 fracciones. Con dos actividades activas ya hace falta |
| Longitudes (también afecta a IX) | Marca y modelo 60 (SAT 40), REPUVE 20 (SAT 8), placas 15 (SAT 12) |

## 4. Recomendación: mismo flujo y mismo módulo

**No hace falta un módulo nuevo.** La VIII comparte con la IX todo lo que no es el bien: persona, BC, liquidación, listas, reglas, riesgo, confirmación y aviso. Lo único propio es el tipo de operación, el tipo y los datos del vehículo, los umbrales y el prefijo del folio. Un módulo aparte duplicaría las rutas PF y PM (unas 1,300 líneas) y cada arreglo habría que hacerlo dos veces.

La propuesta es pasar de "flujo de Blindaje" a "flujo AV con configuración por fracción": la actividad elegida en el paso 1 decide los tipos de operación, el formulario del bien, los umbrales y el prefijo del folio.

## 5. Plan

**Fase 0. Dudas para Negocio y Cumplimiento (antes de codificar)**
- Q1. ¿Entra la 804 desde el 01/06/2027? La maqueta no la trae; la pág. 51 de `VULNERABLES 25NOV2026.pdf` y el Comparativo 2027 sí. **Decidido 2026-12-17 (B): solo 801-803, como la maqueta.** La 804 se agrega con otro script cuando Negocio la confirme; queda como pendiente a revisar antes del 01/06/2027.
- Q2. "9 No aplica": la decisión P3 lo dejó solo para marítimo y aéreo. En la VIII se venden autos terrestres **sin blindaje**: ¿también se permite en el terrestre? **Decidido 2026-12-17 (A): en la VIII el "9 No aplica" sale en los tres tipos (terrestre, marítimo y aéreo); en la IX solo A a E. Ajusta P3: el 9 es de la fracción VIII, no de un tipo de vehículo.**
- Q3. "Catálogo de autos" para marca y modelo: no existe en la BD y el SAT no lo publica (texto de 1-40). ¿Texto libre como hoy, o hay un catálogo de origen? No cubriría barcos ni aviones. **Decidido 2026-12-17 (A): texto libre en los tres tipos, mayúsculas, máximo 40 (SAT); el máximo de 40 también se aplica a Blindaje.**
- Q4. REPUVE y placas en la venta de un auto nuevo (801): N5 los hizo obligatorios en Blindaje. ¿Igual aquí? **Decidido 2026-12-17 (A): obligatorios en todos los casos, como N5. Pendiente con Cumplimiento: qué valor fijo se captura si el auto aún no tiene placas. Longitudes al SAT en IX y VIII: REPUVE 8 exactos, placas hasta 12.** **Reabierta 2026-12-17:** el instructivo de la VIII (`VIII-VEHICULOS/MATRIZ_VEHICULOS_OCT26.xlsx`, reglas VC371414R1-VC371416R1) pide **al menos uno** de VIN, REPUVE o placas; los otros son opcionales. La premisa "un aviso sin ellos se rechaza" era incorrecta. **Decidido de nuevo 2026-12-17 (A): VIN siempre obligatorio; REPUVE y placas obligatorios salvo que se marque la casilla "El vehículo aún no tiene placas / REPUVE" (quedan vacíos, sin valor de relleno). Ya no hace falta el valor fijo de Cumplimiento. Bandera y matrícula (marítimo y aéreo): obligatorias si se conocen. Blindaje (N5) sin cambio.**
- Q5. Umbrales de la VIII (identificación, aviso, acumulación) y efectivo del art. 32: hace falta el PDF de obligaciones del SAT para Vehículos, como el de Blindaje. **Respondido 2026-12-17 por el usuario: identificación desde 3,210 UMA ($376,565.10) y aviso desde 6,420 UMA ($753,130.20); los pesos corresponden a una UMA de $117.31. Se cargan en `cat_av_umbral` para 801-803. `cat_av_uma` está vacía: hay que cargar el valor de la UMA.** **5b (2026-12-17, A): acumulación y efectivo igual que Blindaje (C8, C9) con valores por fracción: suma 6 meses móviles de operaciones VIII confirmadas del mismo cliente, avisable al llegar a 6,420 UMA sin detenerse; alerta de efectivo desde 3,210 UMA (simulado, confirmar con Cumplimiento).**
- Q6. Monto: en Blindaje el total es monto + IVA (servicio). En la venta de un vehículo, ¿el precio capturado ya incluye IVA? **Decidido 2026-12-17 (B): igual que Blindaje, se captura el precio sin IVA y el sistema suma el 16% (parámetro IVA); umbrales contra el total con IVA. Riesgo anotado: en usados el IVA real puede no ser el 16% del precio completo.**
- Q7. Prefijo del folio para la VIII: ¿801, o 901 para todas las actividades? **Decidido 2026-12-17 (A): 901 para todas las actividades, como muestran las maquetas de IX y VIII; la actividad se distingue por av_operacion.actividad_id. (El 801 que se propuso era solo una analogía sin fuente.)**

**Fase 1. BD (scripts en `DB/` con rollback)**. **Hecha 2026-12-17, aplicada solo en la BD local** (aplicar → rollback → reaplicar probado; commit 72c14f8).
- DB-0017: TIPO_OPERACION 801-803 (`clave_padre 'VIII'`, sin la 804, Q1), "9 No aplica" en NIVEL_BLINDAJE (`clave_padre 'VIII'`, Q2), catálogo TIPO_VEHICULO (1 terrestre, 2 marítimo, 3 aéreo), UMA $117.31 desde el 01/02/2026 y umbrales de 801-803 (3,210 / 6,420 UMA). Comprobado: IX sigue viendo 7 niveles y 901-902; VIII ve 8 niveles y 801-803.
- DB-0018: `av_operacion` + `veh_tipo_item_id`, `veh_num_serie` (20), `veh_bandera` (2), `veh_matricula` (12), `veh_sin_placas_repuve` (0/1, Q4). Las longitudes del SAT (marca y modelo 40, REPUVE 8, placas 12) se validan en la App: no se acortan las columnas porque hay datos de prueba más largos (12 de 33 operaciones locales tienen REPUVE distinto de 8).
- DB-0019: tabla `av_empresa_actividad` (N8); las empresas con la opción 74 quedan con la IX (en local, EM003). Script de configuración por cliente en `DB/README.md`.
- Pendiente fuera de estos scripts: el límite de efectivo (art. 32) no tiene columna en `cat_av_umbral`; queda en la App (simulado, como Blindaje).

**Fase 2. Aplicación (PF y PM a la vez, la lógica es compartida)**. **Hecha 2026-12-17; prueba manual del usuario en la App pasó el 2026-12-18 (PF terrestre, PM marítimo, PF aéreo, Blindaje IX sin regresiones).**
Cómo quedó:
- `catalogosAV.actividadesEmpresa` / `actividadEmpresa` leen `av_empresa_actividad` (sin caché). Sin actividades asignadas, `/new` avisa y regresa al menú; con una sola, el combo la trae elegida y sin otra opción.
- `operacionAV.catalogosPaso1`: tipos de operación de las fracciones de la empresa, con `fraccion` y `habilitado` (`TIPOS_HABILITADOS`: IX 901; VIII 801-803). El paso 1 filtra los tipos por la actividad (JS) y muestra "Tipo de vehículo" solo en la VIII.
- `validarOperacion`: la actividad debe estar asignada; tipo por fracción; en la VIII, tipo de vehículo obligatorio. La operación en sesión guarda `fraccion` y `tipo_vehiculo`.
- `validarVehiculo` por fracción y tipo. Formatos del SAT en IX y VIII: marca y modelo hasta 40 sin acentos (A-Z, Ñ, 0-9, espacio `, . : /`), REPUVE de 8, placas y matrícula hasta 12, número de serie hasta 20 (`A-Z 0-9 _ -`). VIII terrestre: VIN obligatorio, REPUVE y placas salvo la casilla "aún no tiene placas ni REPUVE" (quedan NULL). Marítimo o aéreo: número de serie obligatorio; bandera (`cat_paises.cod_iso2`) y matrícula si se conocen. Año de 1900 al siguiente.
- Guardado en las columnas de DB-0018; estado NULL en la VIII. `obtener` arma `operacion.vehiculo`; `listar` da la fracción y el VIN o número de serie.
- Al confirmar (PF y PM), `catalogosSiguenVigentes` revisa catálogos por fracción y la asignación de la actividad.
- Vistas: partial `av-vehiculo.hbs` con las variantes (IX, VIII terrestre, VIII marítimo/aéreo), partial nuevo `av-vehiculo-detalle.hbs` en las dos confirmaciones y el comprobante, consulta con fracción y "VIN / serie", títulos sin "· Blindaje". `BlindajeVehiculo.js` 1.2.
- Probado con un script contra la BD local (EM003 con IX y VIII): combos, casos válidos e inválidos de los tres tipos, IX usado sin cambios, `obtener` / `listar` y las columnas del UPDATE.
- 2026-12-18: en la PM, si no tiene apoderado en el expediente, el representante se precarga de su última operación registrada (`operacionAV.representantePM`), con aviso resaltado "la PM no tiene apoderado registrado". No escribe en el expediente (D4).
- Observación sin cambiar: en la IX, el código pide REPUVE y placas solo si el vehículo es usado (decisión D4), mientras que N5 del análisis de Blindaje los da como obligatorios también en nuevos. Queda como está hasta que se decida.

Plan original:
- `operacionAV`: tomar la fracción de la actividad elegida; aceptar IX/901 y VIII/801-803; tipo de vehículo obligatorio en la VIII.
- `validarVehiculo` por tipo: terrestre (VIN, REPUVE, placas), marítimo o aéreo (número de serie, bandera del catálogo de países, matrícula). Estado solo en IX.
- Paso 1: el combo de tipo de operación y el de tipo de vehículo dependen de la actividad. El combo de actividad, filtrado por empresa (N8).
- Partial `av-vehiculo.hbs` con las tres variantes; confirmación, comprobante y consulta.
- Folio: sin cambios, 901 para todas (Q7).
- Renombrar etiquetas "Blindaje" en pantallas compartidas (los nombres de archivo pueden quedarse).

**Fase 3. PLD y riesgo**
- Umbrales de la VIII en `cat_av_umbral` (Q5).
- Reglas y matriz de riesgo: hoy todo es tipo de servicio AV. Decidir si la actividad pesa en la calificación.

**Fase 4. Pruebas**: guion de prueba VIII (terrestre, marítimo, aéreo; PF y PM; IX sin regresiones).

**Fase 5 (después)**: aviso XML de la VIII junto con el de Blindaje (M8).
