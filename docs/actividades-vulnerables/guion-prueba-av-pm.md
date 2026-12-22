# Guion de prueba: Actividades Vulnerables PM (Blindaje de vehículos)

Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> · 2026-12-08

Prueba manual, paso a paso, del registro de una operación de blindaje de vehículo para **persona moral** en la BD local.
Cada caso tiene pasos y resultado esperado; marca `[x]` lo que pase y anota en **Observaciones** lo que no.

Diseño y decisiones: [`plan-implementacion-blindaje-autos.md`](plan-implementacion-blindaje-autos.md) (sección "Avance (2026-12-08)") y la sección 9 de [`alcance.md`](alcance.md).

---

## 0. Preparación

### 0.1 Base de datos local

Con el contenedor `compliance-mysql` arriba, revisa que todo esté aplicado (todas las columnas deben dar 1):

```bash
env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD=root_local_2026 compliance-mysql mysql -uroot compliancedb -e "
SELECT
 (SELECT COUNT(*) FROM seg_modulos WHERE id_menu = 1 AND id_opcion = 76)                                      AS db0007_menu,
 (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_NAME = 'av_operacion' AND COLUMN_NAME = 'tipo_persona') AS db0008_columnas,
 (SELECT COUNT(*) FROM cat_tipo_servicio_pm WHERE cod_tipo_servicio = 'AV')                                   AS db0009_tipo_av,
 (SELECT COUNT(*) FROM pm_datos_generales WHERE cod_empresa = 'EM003' AND rfc = 'BPA010101AA1')              AS seed16_pm,
 (SELECT COUNT(*) > 0 FROM cat_empresa_campos_riesgo WHERE cod_empresa = 'EM003' AND tipo_operacion = 'ENV') AS seed17_matriz,
 (SELECT operaPersonaMoral = 'S' FROM empresas WHERE idEmpresa = 'EM003')                                     AS em003_opera_pm,
 (SELECT COUNT(*) = 8 FROM information_schema.COLUMNS WHERE TABLE_NAME = 'av_operacion' AND COLUMN_COMMENT LIKE 'DB-0013%') AS db0013_figuras;"
```

Si algo da 0:

| Falta | Cómo se carga |
|---|---|
| `db0007_menu`, `db0008_columnas`, `db0009_tipo_av`, `db0013_figuras` | `DB/0007_*.sql`, `DB/0008_*.sql`, `DB/0009_*.sql`, `DB/0013_*.sql` con `mysql --comments` |
| `seed16_pm`, `em003_opera_pm` | `./docker/seed/16_seed_persona_moral_av.sh` |
| `seed17_matriz` | `./docker/seed/17_seed_matriz_riesgo_av_pm.sh` |

### 0.2 Aplicación

1. En `.env` debe estar `LISTAS_SIMULADAS=1` (las listas negras se simulan: un apellido paterno `COINCIDENCIA` da coincidencia).
2. Levanta la app: `npm run dev` y abre http://localhost:4002.
3. Entra con:
   - Usuario: `hidrocar.aga.envio` (perfil 27, cajero de Actividades Vulnerables)
   - Password: el de ese usuario en `docker/seed/07_envio_usuarios.sql`
   - Empresa: `HIDROCAR`

### 0.3 Datos de prueba

| Dato                | Valor                                                                                        |
| ------------------- | -------------------------------------------------------------------------------------------- |
| Persona moral       | **BLINDAJES PRUEBA AV** · razón social BLINDAJES DE PRUEBA AV SA DE CV · RFC `BPA010101AA1`  |
| Cuentas de la PM    | BBVA MEXICO `012180001234567890` (MXN) · BANORTE `072180009876543210` (USD)                  |
| BC 1                | LAURA BC UNO PRUEBA · nac. 15/03/1980 · RFC `BUPL800315AB1` · CURP `BUPL800315MDFRRR01`      |
| BC 2                | MARIO BC DOS PRUEBA · nac. 20/07/1975 · RFC `BAPM750720CD2` · CURP `BAPM750720HDFRRR02`      |
| BC con coincidencia | JUAN COINCIDENCIA PRUEBA · nac. 01/01/1970 · RFC `COPJ700101AB3` · CURP `COPJ700101HDFRRR03` |
| Vehículo            | TOYOTA LAND CRUISER 2025 · VIN `JTMHV05J804123456` · nuevo                                   |

Identificación de los BC: CREDENCIAL PARA VOTAR, número de 10 a 13 posiciones (BC 1 `1475055019`, BC 2 `1475055020`, BC con coincidencia `1475055021`) y año de vencimiento `2029`.

---

## 1. Menú y acceso

- [ ] **1.1** En el menú lateral aparece **Operaciones PM → Actividades Vulnerables**.
- [ ] **1.2** Al abrirla, la página es `/actividades-vulnerables-pm/new`, con el título **"Registrar actividad vulnerable · Blindaje · Persona moral"** y tres pasos: *1 Actividad · 2 Persona moral y transacción · 3 Confirmación*.
- [ ] **1.3** Arriba a la derecha aparece el **folio de la operación** (empieza con `901`).

Observaciones:

---

## 2. Paso 1: actividad y cotización

| #    | Paso                                                                                                                                      | Resultado esperado                                                                                                                                                                                                      | ✓   |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| 2.0  | Revisa las etiquetas                                                                                                                      | Cada campo obligatorio lleva un **\*** rojo y arriba a la derecha dice "\* Campo obligatorio" (igual en el paso 2 y en las pantallas 9.2 y 9.3 del BC)                                                                  | [ ] |
| 2.1  | Pulsa **Continuar** sin capturar nada                                                                                                     | No avanza; aviso **"Revisa la información"** con todos los faltantes a la vez ("Selecciona: Actividad vulnerable.", "Captura: Monto de la operación.", …) y borde rojo en cada uno. Ya no sale la burbuja del navegador | [ ] |
| 2.1b | Captura uno de los campos en rojo                                                                                                         | Su borde rojo se quita al capturarlo                                                                                                                                                                                    | [ ] |
| 2.2  | Actividad: *IX. Servicios de blindaje…* · Tipo de operación: *901 · …vehículos terrestres*                                                | La 902 aparece como "(próximamente)"                                                                                                                                                                                    | [ ] |
| 2.3  | Instrumento: *8 · Transferencia interbancaria* · Divisa: *MXN* · Forma de pago: *1 · Contado* · Monto: `850000` · ¿Pagó un tercero?: *No* | El panel **Cotización** muestra Monto 850,000.00 MXN, IVA (16 %) 136,000.00 MXN, Importe total **986,000.00 MXN**                                                                                                       | [ ] |
| 2.4  | **Continuar**                                                                                                                             | Pasa a `/actividades-vulnerables-pm/datos` (paso 2)                                                                                                                                                                     | [ ] |

Observaciones:

- 2026-12-09 · 2.1: no sale el aviso "Revisa la información"; el navegador muestra su burbuja ("Seleccione un elemento de la lista.") solo en el primer campo vacío, porque el paso 1 valida únicamente con `required` nativo. Vista compartida PF/PM. Decidir al final si se iguala al paso 2.
- 2.2: pasó (902 "(próximamente)").
- 2.3 y 2.4: pasaron (850,000.00 / 136,000.00 / 986,000.00 MXN; repetida con *8 · Transferencia*). En un primer intento se usó *1 · Efectivo*: el sistema lo acepta por 850,000 MXN. Revisar con Cumplimiento: el art. 32 de la LFPIORPI restringe el efectivo en blindaje desde 3,210 UMA (posible duda nueva).

---

## 3. Paso 2: persona moral y cuenta origen

| #   | Paso                                        | Resultado esperado                                                                                                                                                                                | ✓   |
| --- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| 3.1 | Revisa el panel izquierdo                   | "Datos de la operación" con lo capturado en el paso 1                                                                                                                                             | [ ] |
| 3.2 | Abre el combo **Remitente (persona moral)** | Aparece *BLINDAJES PRUEBA AV* (solo PM con nivel de riesgo)                                                                                                                                       | [ ] |
| 3.3 | Elige *BLINDAJES PRUEBA AV*                 | Debajo del combo: `RFC BPA010101AA1 · constituida el 01/01/2001`. La tabla **Cuenta origen** carga 2 cuentas (BANORTE USD y BBVA MEXICO MXN)                                                      | [ ] |
| 3.4 | Selecciona la cuenta **BANORTE**            | La fila se resalta en verde                                                                                                                                                                       | [ ] |
| 3.5 | Pulsa **Continuar** sin llenar lo demás     | No avanza; aparece el aviso "Revisa la información" con todo lo que falta (actividad económica, origen de los recursos, marca, modelo, año, VIN, estado y nivel de blindaje) y borde rojo en cada faltante | [ ] |
| 3.6 | Estado del vehículo: **Usado**              | REPUVE y placas ganan el **\***; con **Nuevo** lo pierden                                                                                                                                         | [ ] |

Observaciones:

- 2026-12-09 · 3.5: igual que 2.1, sale la burbuja nativa del navegador en vez del aviso. Causa: los campos `required` del paso 2 y del partial `av-vehiculo.hbs` hacen que el navegador detenga el envío antes de que corra el `submit` de `BlindajePMValidation.js`, así que el aviso solo aparece cuando lo nativo ya está completo. Decidir al final.
- 2026-12-15 · 2.1 y 3.5: corregido. Los formularios AV llevan `novalidate` y `AVFormulario.js` junta los obligatorios vacíos con las validaciones de cada pantalla en un solo aviso; además marca los obligatorios con `*` (los del domicilio cambian entre nacional y extranjero). Repetir 2.0–2.1b, 3.5–3.6 y en 9.2 del BC dejar todo vacío y alternar Nacional/Extranjero.
- 2026-12-15 · 2.0–2.1b, 3.5–3.6: pasaron. La caja roja "Revisa la información" de abajo (`#dvErroresAV`) se quedaba con la lista vieja aunque ya se capturaron los campos: **quitada** al terminar la prueba (quedan el aviso y los bordes rojos; `AVFormulario.js` v1.4).
- 3.1–3.4: pasaron. Nota: la operación es en MXN y la cuenta origen BANORTE es USD; el sistema no compara divisas (entra en la duda N11).

---

## 4. Beneficiarios controladores (BC)

### 4.1 Entrar y regresar sin cambios

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 4.1.1 | En "¿Existe otro beneficiario controlador…?" marca **Sí** | Abre la pantalla de identificación del BC: encabezado **"Beneficiario controlador 1 (persona física)"**, subpasos 1-2-3, y los pasos de PM arriba (paso 2 activo) | [ ] |
| 4.1.2 | Pulsa **"Regresar a la operación sin cambios"** | Vuelve al paso 2 con la PM y la cuenta BANORTE **todavía elegidas**; la pregunta del BC regresa a **No** | [ ] |

### 4.2 Capturar el BC 1

| #     | Paso                                                                                                                                                                               | Resultado esperado                                                                                                                                                                         | ✓   |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- |
| 4.2.1 | Marca **Sí** de nuevo                                                                                                                                                              | Pantalla 9.1 del BC 1                                                                                                                                                                      | [ ] |
| 4.2.2 | 9.1: identificación y nombre de **BC 1** (tabla 0.3) · **Buscar cliente**                                                                                                          | Pasa a 9.2 "Datos adicionales y domicilio"; arriba se ve el nombre y la fecha de nacimiento del BC                                                                                         | [ ] |
| 4.2.3 | 9.2: país de nacimiento México, nacionalidad mexicana, género, RFC y CURP de BC 1, domicilio nacional (CP `06600` y elige estado/municipio/colonia, calle, número) · **Continuar** | Pasa a 9.3 "Contacto"                                                                                                                                                                      | [ ] |
| 4.2.4 | 9.3: lada `55`, teléfono `5512345678`, correo `bc1@prueba.mx` · **Continuar**                                                                                                      | Regresa al paso 2 con el mensaje "Beneficiario controlador capturado y validado en listas negras". La lista muestra **1 · LAURA BC UNO PRUEBA**, su RFC y la etiqueta **SIN COINCIDENCIA** | [ ] |
| 4.2.5 | **Ver detalle** en el BC 1                                                                                                                                                         | Se despliega su identificación, fecha de nacimiento, país, nacionalidad, género, RFC/CURP, domicilio y contacto. **Ver detalle** otra vez lo cierra                                        | [ ] |

### 4.3 Agregar el BC 2

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 4.3.1 | **Agregar beneficiario controlador** | Pantalla 9.1 con encabezado **"Beneficiario controlador 2"** | [ ] |
| 4.3.2 | Captura **BC 2** igual que en 4.2 (correo `bc2@prueba.mx`) | Regresa con la lista **1 LAURA… · 2 MARIO…**, ambos SIN COINCIDENCIA | [ ] |

### 4.4 Validaciones del BC

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 4.4.1 | **Agregar** y captura en 9.1 los datos de **BC 1** otra vez · **Buscar cliente** | No avanza: "Esa persona ya está capturada como beneficiario controlador de la operación." | [ ] |
| 4.4.2 | Cambia a los datos de **BC con coincidencia** y termina 9.1, 9.2 y 9.3 | En 9.3 no avanza: "El beneficiario controlador tiene coincidencia en listas negras…" | [ ] |
| 4.4.3 | **Regresar a la operación sin cambios** | La lista sigue con los 2 BC; el de coincidencia **no** se agregó | [ ] |

### 4.5 Editar y quitar

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 4.5.1 | **Editar** en el BC 2 | Abre 9.1 del **BC 2** con sus datos precargados | [ ] |
| 4.5.2 | Avanza a 9.3, cambia el teléfono a `5587654321` · **Continuar** | Regresa; el BC 2 sigue en la posición 2 y en Ver detalle aparece el teléfono nuevo | [ ] |
| 4.5.3 | **Quitar** en el BC 2 | Pide confirmación "¿Quitar a MARIO BC DOS de la operación?" | [ ] |
| 4.5.4 | Confirma **Quitar** | Mensaje "Beneficiario controlador quitado de la operación."; la lista queda solo con el BC 1 | [ ] |
| 4.5.5 | Vuelve a agregar el **BC 2** (como 4.3) | Lista con 2 BC | [ ] |

### 4.6 Figuras jurídicas antes del BC (fase 2, DB-0013)

Se pregunta **una vez por operación**, no por BC (instructivo del aviso, `<total_fig_juridicas>`).

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 4.6.1 | Con BC en la lista, revisa debajo de **Agregar beneficiario controlador** | Campo **"¿Cuántas figuras jurídicas hay antes del beneficiario controlador?"**. Con "No" en la pregunta del BC el campo no se ve | [ ] |
| 4.6.2 | Déjalo vacío y pulsa **Continuar** (con el resto del paso 2 completo) | No avanza: "Indica cuántas figuras jurídicas hay antes del beneficiario controlador (número de 0 a 9999)." | [ ] |
| 4.6.3 | Captura letras o un número negativo | Mismo mensaje | [ ] |
| 4.6.4 | Captura `2` · **Continuar** | Pasa a la confirmación | [ ] |
| 4.6.5 | Regresa con **Editar** | El campo conserva el `2` | [ ] |

### 4.7 Precarga del BC desde una operación anterior (2026-12-15)

"Buscar cliente" en 9.1 precarga primero desde `clientes`; si la persona no es cliente, toma su captura más reciente como BC en una operación **registrada** (status A) de la empresa. No la da de alta como cliente (N6) y las listas negras se validan de nuevo al terminar 9.3.

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 4.7.1 | En una operación nueva (PF o PM), captura en 9.1 a **BC 1** (LAURA, ya registrada en `9012612155BVRRE`) · **Buscar cliente** | 9.2 sale llena (país, nacionalidad, género, RFC, CURP, domicilio) y arriba dice "Datos precargados de la operación 9012612155BVRRE; revísalos" | [ ] |
| 4.7.2 | **Continuar** a 9.3 | Lada, teléfono y correo precargados | [ ] |
| 4.7.3 | Cambia algún dato y termina | Se guarda lo nuevo; la operación anterior no cambia | [ ] |
| 4.7.4 | En 9.1 captura una persona que nunca se ha capturado | 9.2 y 9.3 salen vacías, sin aviso de precarga | [ ] |

Observaciones:

- 2026-12-09 · 4.1 a 4.5: pasaron (duplicado y coincidencia en listas detenidos; editar y quitar correctos). El dato de identificación del guion estaba mal (el número pide 10 a 13 posiciones y año de vencimiento); corregido en 0.3.

---

## 5. Paso 2: datos de seguridad y vehículo

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 5.1 | Revisa que la PM y la cuenta BANORTE sigan elegidas después de todo el punto 4 | Siguen elegidas | [ ] |
| 5.2 | Actividad económica: cualquiera · Origen de los recursos: cualquiera | — | [ ] |
| 5.3 | Vehículo: marca/modelo en minúsculas | Se convierten a mayúsculas al teclear | [ ] |
| 5.4 | VIN: teclea `jtmhv05j8o4123456` (con una **o**) | Se pasa a mayúsculas, quita la O y avisa qué quitó; contador n/17 | [ ] |
| 5.5 | Captura el VIN correcto `JTMHV05J804123456`, año `2025`, estado **Nuevo**, nivel de blindaje cualquiera | REPUVE y placas no son obligatorios | [ ] |
| 5.6 | Cambia el estado a **Usado** y pulsa Continuar sin REPUVE ni placas | No avanza: el navegador marca REPUVE y placas como obligatorios. Regresa a **Nuevo** | [ ] |
| 5.7 | **Continuar** | Pasa a **Confirmación** (paso 3) | [ ] |

Observaciones:

- 2026-12-09 · 5.1 a 5.7: pasaron.

---

## 6. Paso 3: confirmación

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 6.1 | Revisa el encabezado | "Tipo de cliente: **Persona moral**", estado "Pendiente de confirmar", monto y total con IVA | [ ] |
| 6.2 | Validaciones de cumplimiento | "Persona moral: validada…" · "Beneficiarios controladores: **2** · todos SIN COINCIDENCIA…" · "Figuras jurídicas antes del BC: **2**" (sin BC, esta línea no sale) | [ ] |
| 6.3 | Tarjeta **Persona moral** | Razón social, RFC, cuenta origen *BANORTE · 072180009876543210 · DOLAR AMERICANO · MEXICO*, actividad económica y origen de recursos | [ ] |
| 6.4 | Tarjetas **Beneficiario controlador 1** y **2** | Datos completos de cada uno | [ ] |
| 6.5 | **Editar** en cualquier tarjeta | Regresa al paso 2 con todo lo capturado (PM, cuenta, BC, vehículo) · **Continuar** vuelve a la confirmación | [ ] |
| 6.6 | Intenta pulsar **Confirmar operación** sin marcar la casilla | El botón está deshabilitado; la casilla parpadea | [ ] |
| 6.7 | Marca "Revisé los datos con el **representante de la persona moral**…" · **Confirmar operación** | Modal "¿Registrar la operación?" con el folio, la razón social y el total | [ ] |
| 6.8 | **Sí, registrar** | Abre el comprobante | [ ] |

Anota el folio: `901261209KYQJ3Q` (con BC) y `901261209SQ89T9` (sin BC) · 2026-12-09: 6.1 a 6.8 pasaron.

---

## 7. Comprobante y consulta

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 7.1 | Revisa el comprobante (`/actividades-vulnerables/comprobante/<folio>`) | Sección **Cliente persona moral** (razón social, RFC, cuenta origen), **Beneficiario controlador: estructura** con "Figuras jurídicas antes del BC: 2" y **Beneficiario controlador 1** y **2** numerados; vehículo y montos | [ ] |
| 7.2 | Firmas | "Firma del **representante de la persona moral**" | [ ] |
| 7.3 | **Imprimir** | Vista de impresión correcta | [ ] |
| 7.4 | **Nueva operación** | Lleva a `/actividades-vulnerables-pm/new` (no a la de PF) | [ ] |
| 7.5 | **Operaciones → Consulta de Actividades Vulnerables**, busca por el folio | Aparece la operación con **Persona = PM**, cliente = razón social, estado Registrada; el enlace **Comprobante** abre el mismo comprobante | [ ] |

Observaciones:

- 2026-12-09 · 7.1 a 7.5: pasaron con `901261209KYQJ3Q`.

---

## 8. Revisión en la BD

Sustituye `<FOLIO>` por el folio anotado:

```bash
env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD=root_local_2026 compliance-mysql mysql -uroot --default-character-set=utf8mb4 compliancedb -e "
SELECT folio, cod_cliente, tipo_persona, status, tiene_bc, total_fig_juridicas, cta_origen_banco, cta_origen_num, cta_origen_divisa, cta_origen_pais, veh_vin
  FROM av_operacion WHERE folio = '<FOLIO>';
SELECT consecutivo, nombre, apaterno, resultado_listas FROM av_operacion_bc WHERE folio = '<FOLIO>';
SELECT status, tipo_remesa, tipo_servicio, data_1, nombre_remitente, cod_remitenteAsociado, calificacion, total_campos_calificados, campos_no_validos
  FROM remesas_out WHERE cve_cobro = '<FOLIO>';"
```

| # | Esperado | ✓ |
|---|---|---|
| 8.1 | `av_operacion`: `tipo_persona` **PM**, `cod_cliente` = cod_pm de la PM, `status` **A**, `tiene_bc` 1, `total_fig_juridicas` **2** (NULL en la operación sin BC), cuenta `20` / `072180009876543210` / `USD` / `MEX` | [ ] |
| 8.2 | `av_operacion_bc`: consecutivos **1 y 2**, ambos `SIN COINCIDENCIA` | [ ] |
| 8.3 | `remesas_out`: `status` **R**, `tipo_remesa` **PM**, `tipo_servicio` **AV**, `data_1` = número de cuenta, `nombre_remitente` = razón social | [ ] |
| 8.4 | Riesgo: `calificacion` **2**, `total_campos_calificados` 4, `campos_no_validos` vacío (seed 17: (1 + 1 + 3 + 1) / 4 = 1.50) | [ ] |

Observaciones:

- 2026-12-15 · fase 2 (bloques A–D): pasaron con `901261215W9UG8G` (1 BC, figuras jurídicas 2): `av_operacion` PM · A · tiene_bc 1 · total_fig_juridicas 2; BC 1 SIN COINCIDENCIA; `remesas_out` R · PM · AV · calificación 2 con 4 campos. Antes de confirmar estaba en F (preoperación), como se espera.
- 2026-12-09 · 8.1 a 8.4: pasaron con los dos folios. `901261209KYQJ3Q`: PM00326341001, A, BC 1 (ANTONIO FERNANDEZ LUNA, SIN COINCIDENCIA), BANORTE 20 / USD / MEX; `901261209SQ89T9`: sin BC, BBVA 26 / MXN / MEX. En `remesas_out` ambos R · PM · AV, data_1 = cuenta, razón social, calificación 2 con 4 campos y sin campos no válidos. La prueba se hizo con datos propios (1 BC y sin BC), no con los 2 BC del guion; los 2 BC quedaron cubiertos en la sección 4 y en la prueba automática del 2026-12-08 (`901261208FBWCJB`).

---

## 9. Casos de excepción

### 9.1 Cancelar a medio camino

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 9.1.1 | Nueva operación PM, llega hasta **Confirmación** y anota el folio | — | [ ] |
| 9.1.2 | **Cancelar operación** · acepta | Regresa al menú | [ ] |
| 9.1.3 | Busca el folio en la consulta y en la BD (consultas del punto 8) | No aparece en la consulta (solo muestra registradas y canceladas); en la BD sigue en `av_operacion` y `remesas_out` con status **F** (decisión 2026-12-09: no se borra, como en Remesas), con vehículo, BC (`av_operacion_bc`) y datos de seguridad (desde 2026-12-10 se guardan al continuar el paso 2) | [ ] |

Observaciones:

- 2026-12-09/10 · 9.1: pasó con el cambio "cancelar no borra" (folio `901261210JQJAGE`): regresa al menú y queda en `F` en `av_operacion` y `remesas_out`. La preoperación guarda la actividad, los montos, la PM y la cuenta origen; el vehículo y los BC solo se guardan al confirmar, así que en una cancelada no quedan → 2026-12-10 se cambió: ahora se guardan al continuar el paso 2 (PM) / paso 3 (PF); repetir 9.1. Repetida 2026-12-10 con `901261210UZWC6B` (sin BC): queda en `F` con vehículo, cuenta y datos de seguridad. Los BC en la preoperación se probaron por script (`901261210PRUEBADET`: 2 BC en `F`, quitar uno deja 1, confirmar deja 2). Un primer intento (`901261209WUDCXD`) mandó al login porque nodemon reinició la app al cambiar el código y se perdió la sesión (store en memoria).

### 9.2 PM bloqueada

1. Bloquea la PM de prueba (BD local):

   ```bash
   env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD=root_local_2026 compliance-mysql mysql -uroot compliancedb -e "
   INSERT INTO clientes_bloqueados_pm (id_registro, cod_empresa, cod_cliente, status_bloqueo, fecha_registro, observaciones, origen_bloqueo)
   SELECT 'PRUEBA-GUION-AV-PM', 'EM003', cod_pm, '08', NOW(), 'Prueba guion AV PM', 'PRUEBA'
     FROM pm_datos_generales WHERE cod_empresa = 'EM003' AND rfc = 'BPA010101AA1';"
   ```

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 9.2.1 | Nueva operación PM, paso 1, y en el paso 2 elige la PM | En rojo: "La persona moral está bloqueada, favor de comunicarse al área de cumplimiento."; no carga cuentas | [ ] |
| 9.2.2 | Llena lo demás y **Continuar** | No avanza; muestra el mismo mensaje | [ ] |

2. Quita el bloqueo y cancela la operación:

   ```bash
   env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD=root_local_2026 compliance-mysql mysql -uroot compliancedb -e "
   DELETE FROM clientes_bloqueados_pm WHERE id_registro = 'PRUEBA-GUION-AV-PM';"
   ```

Observaciones 9.2:

- 2026-12-10 · 9.2.1 pasó (mensaje en rojo, sin cuentas: "No es posible operar con esta persona moral."). 9.2.2: no avanza, pero el aviso dice "Selecciona la cuenta origen." (validación del navegador) en vez de "La persona moral está bloqueada…"; el mensaje de bloqueo sí queda en rojo bajo el combo. Decidir al final junto con 2.1 y 3.5. Bloqueo quitado.

### 9.3 Sesión vencida o URL directa

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 9.3.1 | Sin operación en curso, abre http://localhost:4002/actividades-vulnerables-pm/confirmacion | Redirige a nueva operación con "La operación expiró o no es válida…" | [ ] |

- 2026-12-10 · 9.3.1: pasó.

---

## 10. Que PF siga igual

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 10.1 | **Operaciones → Actividades Vulnerables** (PF) | Título sin "Persona moral", 4 pasos (Actividad, Cliente, Cliente y transacción, Confirmación) | [ ] |
| 10.2 | Registra una operación PF completa con BC (como antes) | Pantallas del BC con "Regresar a la operación sin cambios"; vehículo igual que antes; comprobante con "Cliente" y "Firma del cliente" | [ ] |
| 10.2b | En el paso 3 de PF, con el BC capturado (fase 2) | Debajo del detalle del BC aparece "¿Cuántas figuras jurídicas…?"; vacío no avanza; con `0` avanza; la confirmación y el comprobante muestran el valor y `av_operacion.total_fig_juridicas` = 0 | [ ] |
| 10.3 | En la consulta | La operación PF aparece con **Persona = PF** | [ ] |

- 2026-12-15 · 10.2b y paso 3 PF (aviso único, `*`, bordes rojos): pasaron con `9012612155BVRRE`: `av_operacion` PF · A · tiene_bc 1 · total_fig_juridicas 0; BC LAURA SIN COINCIDENCIA; `remesas_out` R · AV · calificación 2 con 4 campos (`tipo_remesa` NULL, igual que las PF anteriores). Con 850,000 MXN la PF quedó retenida por la regla 43 (límite 500,000 MXN, folio `901261215ZPNP5X` en F): esperado. **Hallazgo:** al cliente se le capturaron la identificación, RFC, CURP y correo del BC y el sistema lo aceptó: no se valida que el BC sea una persona distinta del cliente. Decidir con Cumplimiento.
- 2026-12-10 · 10.1 a 10.3: pasaron. 10.2: `9012612109RGJFU` (PF con BC, después de los cambios de cancelar y guardar detalle): `av_operacion` A con vehículo y BC; `av_operacion_bc` 1 (SIN COINCIDENCIA); `remesas_out` R con domicilio, teléfono, nacionalidad, actividad y origen de recursos; calificación 2 con 4 campos.

---

## 11. Riesgo PM (opcional, con un usuario con acceso a Riesgos)

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 11.1 | Abre http://localhost:4002/riesgos/catalogos/tipoServicios-pm | En la lista aparece **AV · ACTIVIDADES VULNERABLES** con nivel 3 (seed 17) | [ ] |
| 11.2 | Riesgos PM → configuración de catálogos (envíos) | La matriz de envíos tiene marcados agente, divisa destino, tipo de servicio y empresa cliente al 25 % | [ ] |

---

## 12. Fase 3a: representante, cuenta según instrumento y BC según naturaleza (2026-12-15)

La PM de prueba tiene naturaleza **9 "Ninguna de las anteriores"** y **no tiene apoderado** registrado.

| # | Paso | Resultado esperado | ✓ |
|---|---|---|---|
| 12.1 | Nueva operación PM, paso 1 con instrumento **1 · Efectivo** (monto `150000`) · Continuar · elige la PM | **No** aparece la tabla de cuenta origen; dice "No se pide cuenta origen: el pago es con Efectivo…". Debajo del combo: RFC, fecha de constitución y "Ninguna de las anteriores" | [ ] |
| 12.2 | Revisa la sección **Representante o persona que realiza la operación** | Nombre y apellido paterno con `*`; los campos vacíos (la PM no tiene apoderado) | [ ] |
| 12.3 | Llena lo demás, BC en **No** · Continuar | No avanza: "…naturaleza jurídica… debe llevar al menos un beneficiario controlador" y el aviso del representante "captura al menos la fecha de nacimiento, el RFC o la CURP" | [ ] |
| 12.4 | Representante `ANA LOPEZ`, fecha `16/03/1980`, RFC `LOAA800315AB1` · Continuar | "…la fecha de nacimiento, el RFC y la CURP no coinciden entre sí." (aviso del servidor) | [ ] |
| 12.5 | Corrige la fecha a `15/03/1980`, captura un BC (LAURA se precarga) y figuras `0` · Continuar | Pasa a la confirmación: tarjeta **Representante que realiza la operación**, "Representante: SIN COINCIDENCIA en listas negras" y Cuenta origen "No aplica (pago con Efectivo)" | [ ] |
| 12.6 | Confirma | Comprobante con **Representante que realizó la operación** y su nombre bajo "Firma del representante…"; sin cuenta origen | [ ] |
| 12.7 | Repite con instrumento **8 · Transferencia** | La tabla de cuenta origen vuelve a aparecer y es obligatoria | [ ] |
| 12.8 | Representante con apellido paterno `COINCIDENCIA` · Continuar | No avanza: "El representante que realiza la operación tiene coincidencia en listas negras…" | [ ] |
| 12.9 | (Opcional) Captura el apoderado de la PM en Mantenimiento → Persona Moral y vuelve a elegirla en AV | El representante se precarga con el apoderado | [ ] |

BD (folio de 12.6): `select rep_nombre, rep_apaterno, rep_fec_nacimiento, rep_rfc, rep_resultado_listas, cta_origen_num, tiene_bc from av_operacion where folio = '<FOLIO>';` → ANA · LOPEZ · 1980-03-15 · LOAA800315AB1 · SIN COINCIDENCIA · NULL · 1.

## 13. Fase 3b: persona moral nueva dentro de la operación (2026-12-15)

Antes de empezar:
- Corre una vez `./docker/seed/18_seed_catalogos_riesgo_cliente_pm.sh`. Carga los catálogos de riesgo del cliente PM de EM003; sin ellos la PM nueva no se puede calificar. Ya está corrido en tu BD local.
- Reinicia la App y vuelve a entrar.
- En el paso 1 elige un instrumento de **transferencia** (clave 8, 9 o 10) para que se pida la cuenta (PM-4).

| # | Acción | Esperado | ✔ |
|---|---|---|---|
| 13.1 | Llega al paso 2 | Arriba de "Persona moral" aparecen las opciones **Registrada** (marcada) y **Nueva** | [ ] |
| 13.2 | Marca **Nueva** | Abre la pantalla **1 Identificación** con los subpasos 1 a 4 arriba | [ ] |
| 13.3 | Continuar con todo vacío | Un solo aviso con los obligatorios; los campos se marcan en rojo | [ ] |
| 13.4 | Tipo de PM `99 · Otro` | Aparece "Otro tipo de persona moral" (de 5 a 100 caracteres) | [ ] |
| 13.5 | Captura: razón social `TRANSPORTES NORTE AV SA DE CV`, nacionalidad México, RFC `TNA180320XY2`, fecha de constitución `21/03/2018`, cualquier actividad, naturaleza `9`, tipo de PM normal · Continuar | No avanza: "la fecha de constitución no coincide con la del RFC" | [ ] |
| 13.6 | Corrige la fecha a `20/03/2018` · Continuar | Pasa a **2 Constitución y registro**; arriba se ve la razón social y el RFC | [ ] |
| 13.7 | Lugar de constitución: Nacional, México, Ciudad de México, Cuauhtémoc. Lo demás vacío · Continuar | Pasa a **3 Domicilio y contacto** (la sección es opcional) | [ ] |
| 13.8 | CP `06600`, colonia, calle `REFORMA`, número `10`; teléfono MX `5512345678` · Continuar | Pasa a **4 Cuenta origen** | [ ] |
| 13.9 | Banco de México, CLABE `012180009999888877`, MXN · **Terminar y validar en listas negras** | Regresa al paso 2 con el mensaje verde y la tarjeta de la PM (SIN COINCIDENCIA). No se pide la cuenta en tabla | [ ] |
| 13.10 | **Ver detalle**, luego **Editar** | El detalle muestra domicilio, teléfono y cuenta. Editar abre la pantalla 1 con los datos; "Regresar a la operación sin cambios" vuelve con la tarjeta igual | [ ] |
| 13.11 | Captura el resto (actividad, origen, representante, vehículo) sin BC · Continuar | No avanza: la naturaleza 9 exige al menos un BC | [ ] |
| 13.12 | Agrega un BC · Continuar · Confirma | Llega a la confirmación y al comprobante con la PM nueva y su cuenta | [ ] |
| 13.13 | Nueva operación, PM **Nueva** con el RFC `BPA010101AA1` | No avanza de la pantalla 1: "Ya existe una persona moral con el RFC… Elígela como persona moral registrada" | [ ] |
| 13.14 | PM nueva con razón social `COINCIDENCIA SA DE CV` (RFC nuevo) hasta Terminar | No regresa al paso 2: "La persona moral tiene coincidencia en listas negras…" | [ ] |
| 13.15 | Nueva operación con instrumento **efectivo**, PM Nueva | Solo 3 subpasos; en la pantalla 3 el botón dice "Terminar y validar en listas negras" | [ ] |
| 13.16 | En la tarjeta, **Quitar** · Aceptar | Vuelve a "Registrada" con el combo; mensaje "Persona moral quitada de la operación" | [ ] |
| 13.17 | Teclea `20032018` en la fecha de constitución (PM-1), la de inscripción (PM-2) y la de nacimiento del representante (paso 2) | Se ve `20/03/2018` mientras escribes; una fecha incompleta se borra al salir del campo | [ ] |
| 13.18 | PM-1 con RFC `TRB180320AB1` y fecha `21/03/2018` (no coincide) · Continuar | Además del aviso, la fecha de constitución queda en rojo y con el cursor. Lo mismo con cualquier error que regrese el servidor en PM-1 a PM-4 | [ ] |

BD (folio de 13.12):
```sql
select cod_pm, razon_social, rfc, origen_alta, status_pld, nivel_riesgo from pm_datos_generales where rfc = 'TNA180320XY2';
-- TRANSPORTES NORTE AV SA DE CV · AV · 2 · 1.00
select cod_banco, num_cuenta, divisa_cuenta from pm_datos_bancarios where cod_pm = '<COD_PM>';
select cod_cliente, cta_origen_num, rep_nombre, tiene_bc from av_operacion where folio = '<FOLIO>';
-- cod_cliente = <COD_PM> · 012180009999888877
```

La PM se da de alta en el expediente al pulsar **Continuar** en el paso 2, no al terminar sus pantallas. Si cancelas antes, no queda registrada.

Observaciones de la prueba (2026-12-15, sección 13 pasó completa con el folio 901261215E8FFU4; las dos primeras se corrigieron el 2026-12-16, ver 13.17 y 13.18):
- 13.5: el error "fecha de constitución no coincide con el RFC" (validación del servidor) no marca en rojo el campo. Lo mismo pasa con los demás errores que regresa el servidor en las pantallas PM-1 a PM-4: hay que marcar el campo que falló.
- 13.11: la fecha de nacimiento del representante (paso 2) no aplica el formato dd/mm/aaaa al teclear (queda `15091980`). Tampoco la fecha de constitución (PM-1) ni la de inscripción (PM-2). Falta la máscara `data-inputmask-alias="dd/mm/yyyy"` y `.inputmask()` en BlindajePMValidation.js y BlindajePMNueva.js, como en Mantenimiento PM.
- 13.3: Nacionalidad no se marca en rojo porque viene precargada con México. No es error.

Si dejas vacío el lugar de constitución, la PM califica 0 y no Bajo. Es el comportamiento actual, anotado para Cumplimiento (duda C11).

En la BD local quedó la PM de la prueba por script **TRANSPORTES PRUEBA AV** (`PM00326348001`, RFC `TPA150610AB1`). Aparece como registrada en el combo.

## 14. Fase 3b-2: permiso para dar de alta una PM nueva (DB-0014, 2026-12-16)

Regla (D2, opción A): si la empresa tiene acceso a la opción **77** en `empresa_modulos_servicios`, solo los perfiles con la 77 pueden capturar una PM nueva. Si no la tiene, basta con la 76. La 77 es un permiso y no aparece en el menú.

Antes de cada caso corre el seed indicado, sal de la App y vuelve a entrar. En cada caso, inicia una operación PM con transferencia y llega al paso 2.

| # | Seed | Esperado en el paso 2 | ✔ |
|---|---|---|---|
| 14.1 | `./docker/seed/19_seed_permiso_alta_pm_av.sh` (EM003 exige la 77 y el perfil 27 la tiene) | Se ven **Registrada** y **Nueva**; Nueva abre la captura. El menú lateral no muestra "Alta de PM desde AV" | [ ] |
| 14.2 | `./docker/seed/19_seed_permiso_alta_pm_av.sh --sin-permiso` (EM003 exige la 77 y el perfil 27 no la tiene) | No aparecen las opciones: solo el combo de PM registradas | [ ] |
| 14.3 | Mismo seed que 14.2; abre a mano `http://localhost:4002/actividades-vulnerables-pm/pm/identificacion` | Regresa al paso 2 con "Tu perfil no tiene permiso para dar de alta una persona moral nueva…" | [ ] |
| 14.4 | `./docker/seed/19_seed_permiso_alta_pm_av.sh --rollback` (EM003 no exige la 77) | Se ven **Registrada** y **Nueva**, como antes de DB-0014 | [ ] |

Al terminar, deja el seed sin opciones (14.1).

---

## 15. Observaciones del 18-dic: BC sin domicilio ni contacto (2026-12-21)

Sin cambios de BD. PM: **TRANSPORTES NORTE AV** (`TNA180320XY2`). BC ficticio: **LAURA PRUEBA SOTO**, 20/05/1992, RFC `PUSL920520AB1`, CURP `PUSL920520MDFRTR01`, femenino, México, Cartilla del servicio militar nacional `A1234567`.

| # | Pasos | Esperado | ✔ |
|---|---|---|---|
| 15.1 | Paso 2: BC "Sí" → **Agregar**. En Identificación, pulsa **Regresar a la operación sin cambios** | Botón visible. Vuelve al paso 2 sin BC y con lo ya capturado | [ ] |
| 15.2 | Agregar BC, identificación de Laura → Buscar cliente. En Datos adicionales, pulsa Regresar | Vuelve al paso 2 sin BC | [ ] |
| 15.3 | Agregar BC otra vez, llega a Datos adicionales. RFC `PUSL920521AB1`, domicilio vacío → Continuar | "Las fechas no coinciden: fecha de nacimiento 20/05/1992, RFC 21/05/92, CURP 20/05/92." RFC en rojo | [ ] |
| 15.4 | Corrige el RFC y captura solo la calle → Continuar | Pide CP, estado, municipio, colonia y número exterior | [ ] |
| 15.5 | **Limpiar domicilio** → Continuar | Pasa a Contacto sin pedir domicilio | [ ] |
| 15.6 | Contacto: solo lada `55` → Continuar | "La lada y el teléfono deben sumar 10 dígitos." | [ ] |
| 15.7 | Borra la lada, todo vacío → Continuar | Vuelve al paso 2 con el BC en la lista, SIN COINCIDENCIA. Ver detalle: Domicilio y Contacto "No capturado" | [ ] |
| 15.8 | **Editar** el BC, llega a Contacto, captura un teléfono y pulsa Regresar | El BC sigue en la lista con Contacto "No capturado" | [ ] |
| 15.9 | Figuras jurídicas `0`, resto de datos → Continuar | Confirmación: Domicilio y Contacto del BC "No capturado" | [ ] |
| 15.10 | Declaración y confirmar | Comprobante: Domicilio y Contacto del BC "No capturado" | [ ] |
| 15.11 | BD: `av_operacion_bc` del folio | Un renglón; domicilio, lada, teléfono y email en NULL | [ ] |

---

## Lo que esta prueba no cubre en local

- **Listas negras de la PM:** EM003 no tiene activa la regla 5 de listas, así que la razón social no se valida en listas en local (los BC sí, con `LISTAS_SIMULADAS`).
- **Regla 80 (límite 500,000 MXN):** en EM003 está en el momento 5, que es de PF. En PM las reglas se aplican en el momento 4, así que una operación PM de 850,000 MXN **pasa**. Si Negocio espera que el límite aplique también a PM, hay que configurarlo para ese momento (o decidir el momento de las reglas PM: duda C2).
- **Cuenta origen:** pendiente de confirmar con Negocio (duda N11).

## Resultado

| Sección | Pasó | Falló | Observaciones |
|---|---|---|---|
| 1 Menú | | | |
| 2 Paso 1 | | | |
| 3 PM y cuenta | | | |
| 4 BC | | | |
| 5 Seguridad y vehículo | | | |
| 6 Confirmación | | | |
| 7 Comprobante y consulta | | | |
| 8 BD | | | |
| 9 Excepciones | | | |
| 10 PF | | | |
| 11 Riesgo PM | | | |
| 12 Fase 3a | | | |
| 13 Fase 3b | | | |
| 14 Permiso alta PM | | | |
| 15 BC sin domicilio ni contacto | | | |

Probó: ____________________ · Fecha: ____________
