# Alcance: Actividades Vulnerables

- **Autor:** Osiris Quiroz
- **Creado:** 2026-11-20
- **Estado:** en definición

> Documento vivo. Lo que no esté decidido va a la sección 9 (Preguntas abiertas / decisiones).

### Punto de retoma (2026-12-04)

- Beneficiario controlador (BC) rehecho según el documento oficial (págs. 12 a 16): se captura en **pantallas propias** (9.1 identificación y "Buscar cliente", 9.2 datos adicionales y domicilio, 9.3 contacto) al marcar "Sí" en el paso 3, y se guarda en la tabla nueva `av_operacion_bc` (`DB/0005`). Decisiones en la sección 9 (filas del 2026-12-04); avance en el plan.

### Punto de retoma (2026-11-29)

- Revisión de mockups contra el proceso completo y pasos para implementar Blindaje de Autos PF: [`plan-implementacion-blindaje-autos.md`](plan-implementacion-blindaje-autos.md). D1 decidida: `remesas_out` + `av_operacion`. Flujo PF de autos implementado y probado en local (sin commit); ver "Avance" en el plan.

### Punto de retoma (2026-11-27)

- Llegó el documento oficial `VULNERABLES 25NOV2026.pdf`. El cruce y las decisiones están en la sección 9 (filas del 2026-11-27).
- Plan de vigencias y tablas: [`plan-vigencias-catalogos.md`](plan-vigencias-catalogos.md). Preguntas P1–P4 respondidas el 2026-11-27.
- **Dudas pendientes con Negocio y Cumplimiento:** [`dudas-negocio.md`](dudas-negocio.md). Es la lista única para retomarlas.
- Mockups de Blindaje PF, PM y catálogos: [`mockups-blindaje.html`](mockups-blindaje.html), publicados como artefacto privado (https://claude.ai/artifact/27RbwL1Uf5ZhYvEe2srpoy).
- `borrador-artefacto-negocio.html` queda **reemplazado** por los mockups (era anterior al documento oficial).

### Punto de retoma (2026-11-20)

- **Definido:** fases 1 a 8 del flujo de Blindaje para un vehículo (generales, operación, cliente, datos adicionales y domicilio, contacto y seguridad, beneficiario controlador, vehículo y confirmación) y la estrategia PLD progresiva (sección 5).
- **En revisión:** la maqueta v2 de la confirmación ([`maqueta-confirmacion.html`](maqueta-confirmacion.html)). Se va a revisar con el área de Negocio.
- **Artefacto para Negocio:** el borrador está en [`borrador-artefacto-negocio.html`](borrador-artefacto-negocio.html). **No se ha publicado.** El usuario pidió esperar porque falta agregar **la cotización**.
- **Siguiente:**
  0. Definir **la cotización** (falta en el flujo): en qué fase va y qué datos lleva. Después, actualizar el borrador y publicar el artefacto.
  1. Ajustar la confirmación según los comentarios.
  2. Definir la fase 9 (comprobante).
  3. Definir los datos del **tercero que pagó**.
  4. Definir la fase **7-b, inmueble blindado**.
  5. Definir la PM en la fase 3.
  6. Revisar las salidas (sección 7).
  7. Al final, decidir las tablas.
- **Pendientes con Negocio o cumplimiento:** ver la sección 9, filas con estado "Abierta" o "Pendiente de confirmar".

## 1. Objetivo y tipo de actividad vulnerable

**Objetivo:** registrar operaciones de actividades vulnerables, con validación PLD y nivel de riesgo, para que el sujeto obligado cumpla con la LFPIORPI. Las operaciones no se pagan como una remesa; solo se registran, se evalúan y se reportan.

**Usuario del sistema:** la misma empresa que realiza la actividad, es decir, el sujeto obligado. No es un despacho que dé servicio a terceros. Por ahora **cada empresa tiene una sola actividad vulnerable**.

**Actividad en esta fase:**

| Actividad | Referencia LFPIORPI (por confirmar) | Tipos de bien | Clientes |
|-----------|-------------------------------------|---------------|----------|
| Servicios de blindaje de autos o inmuebles | Art. 17, fracc. IX | Vehículos, Inmuebles | PF y PM, solo nacionales |

**Fuera de esta fase:** la compraventa o el desarrollo de inmuebles. "Inmuebles" se refiere solo al bien que se blinda.

### Principio de diseño: reusar lo de Remesas

Hay que aprovechar lo que ya existe para Remesas siempre que aplique. El flujo de AV es distinto porque el tipo de operación es otro, así que **la decisión sobre las tablas (reusar las de Remesas o crear nuevas) se toma al final**, cuando el flujo esté completo.

Primera lectura de lo que se podría reusar, según lo definido hasta ahora:

| Probablemente se reusa | Probablemente es nuevo | A decidir al final |
|------------------------|------------------------|--------------------|
| Partial de identificación del cliente, `usp_busquedaCliente`, tabla `clientes` | Catálogos: tipo de bien blindado, instrumento monetario AV, forma de pago | Tabla donde se guarda la operación AV (¿`remesas_out` u otra nueva?) |
| `cat_tipo_persona`, `cat_divisas` / `vw_divisas_empresa` | Datos del bien blindado (vehículo o inmueble) | Datos del tercero que pagó |
| Folio AV, listas negras (`Listas.js`), motor de reglas PLD (`reglas_pld_in.js`) | Aviso al SAT de blindaje | Reglas PLD y umbrales propios de AV |

## 2. Actores y perfiles

| Perfil | Qué hace |
|--------|----------|
| Vendedor (capturista) | Registra la operación: fases 1 y 2, cliente y datos del bien. |
| Oficial de cumplimiento | Revisa las operaciones con alertas, decide si se presenta aviso y administra la configuración PLD (propuesta en la sección 9). |
| Administrador de reportes | Consulta y genera reportes. |

## 3. Flujo paso a paso (Blindaje)

| # | Fase | Entrada | Validaciones | Salida | Estado resultante |
|---|------|---------|--------------|--------|-------------------|
| 1 | Datos generales | Folio (automático), actividad vulnerable, tipo de persona, tipo de bien blindado | Combos obligatorios | Datos generales en sesión | _por definir_ |
| 2 | Datos de la operación | Instrumento monetario, divisa, monto, forma de pago, ¿pagó un tercero? | Combos obligatorios, monto > 0 | Datos de la operación en sesión | _por definir_ |
| 3 | Información del cliente | Tipo y número de identificación, año de vencimiento, nombre(s), apellidos, fecha de nacimiento | Número de 10 a 13 posiciones, campos obligatorios; buscar el cliente con `usp_busquedaCliente` (por confirmar) | Cliente identificado o nuevo, guardado en sesión | _por definir_ |
| 4 | Datos adicionales del cliente y domicilio | País de nacimiento, nacionalidad, género, RFC, CURP, domicilio | Combos y formatos de RFC / CURP (por definir); CP contra SEPOMEX | Cliente completo, guardado en sesión | _por definir_ |
| 5 | Contacto y datos de seguridad | Lada, teléfono, email, actividad económica, origen de los recursos, ¿existe otro beneficiario controlador? | Formato de teléfono y email; combos obligatorios | Datos en sesión; si hay beneficiario controlador, se piden sus datos de PF (fase posterior) | _por definir_ |
| 6 | Datos del beneficiario controlador (solo si en la fase 5 se respondió "Sí") | Los mismos datos que el cliente (fases 3 a 5) | Las mismas validaciones que para el cliente | Beneficiario controlador en sesión; dónde se guarda está pendiente | _por definir_ |
| 7 | Datos del bien blindado: **vehículo** (cuando en la fase 1 el tipo de bien es "Vehículos") | Marca, modelo, año, VIN, n.º de inscripción en el REPUVE, placas (por confirmar), estado del vehículo, nivel de blindaje | Formato de año y VIN; combos obligatorios | Datos del vehículo en sesión | _por definir_ |
| 7-b | Datos del bien blindado: **inmueble** | _Por definir_ | | | |
| 8 | Confirmación de la transacción | Todo lo capturado en las fases 1 a 7 | El usuario revisa y confirma; se puede regresar a corregir una fase | Operación confirmada, lista para registrarse | _por definir_ |
| 9+ | _Por definir: datos del tercero que pagó, validación PLD, comprobante._ | | | | |

Diseño propuesto: imágenes de la fase 1 (folio, actividad, tipo de persona, tipo de bien) y de la fase 2 (instrumento, divisa, monto, forma de pago, tercero).

## 4. Datos por paso

### Fase 1: datos generales

| Campo | Control | Catálogo en BD | Situación |
|-------|---------|----------------|-----------|
| Folio de la operación | Texto (solo lectura) | `req.session.folio_operacion_av` (formato `901`+AAMMDD+6) | Ya existe |
| Actividad vulnerable | Combo seleccionable (no bloqueado) | `cat_actividades_vulnerables` (`id_actividades_vulnerable`, `descripcion`, `status`) | La tabla existe pero **está vacía**. Hay que cargar 17 registros y relacionarla con la empresa. |
| Tipo de persona | Combo | `cat_tipo_persona` (PF / PM) | Ya existe |
| Tipo de bien blindado | Combo | — | **No existe.** Hay que crear el catálogo (Vehículos, Inmuebles). |

### Fase 2: datos de la operación

| Campo | Control | Catálogo en BD | Situación |
|-------|---------|----------------|-----------|
| Instrumento monetario | Combo | `reportreg_cat_instrumento` existe, pero es otro catálogo: el de reportes regulatorios, con 10 claves (`00`–`09`). | **No sirve.** El catálogo de AV tiene 16 claves (1–16) y otros valores. Hay que crear uno nuevo. |
| Divisa de la operación | Combo | `cat_divisas` / `vw_divisas_empresa` (filtrado por empresa) | Ya existe |
| Monto de la operación | Numérico | — | Campo libre |
| Forma de pago | Combo | — | **No existe.** Hay que crear el catálogo (5 claves: Contado, Diferido o en parcialidades, Dación en pago, Préstamo o crédito, Permuta). Solo se guarda la clave; no se registran las parcialidades. |
| ¿El pago lo realizó un tercero? | Combo Sí / No | No requiere tabla | Valor fijo. Si es "Sí", los datos del tercero se capturan en una fase posterior (por definir). |

**Cambios del diseño del 2026-11-26:**
- La fase 1 muestra **Actividad vulnerable** y un campo nuevo, **Tipo de operación** (por definir; ver sección 9).
- Los campos de la fase 2 van bajo el título **"Datos de liquidación"**.
- La pantalla tiene los botones **Cancelar operación** y **Continuar**.
- **Divisa de la operación:** por ahora solo MXN. El combo se conserva para cuando se acepten dólares.

**Cotización:** es un panel lateral, "Datos de la operación", en la misma pantalla. Se actualiza conforme se captura.

| Dato | Origen |
|------|--------|
| Tipo de operación | Lo capturado en la fase 1 |
| Divisa de la operación | Lo capturado (por ahora MXN) |
| Monto de la operación | Lo capturado |
| Forma de pago | Lo capturado |
| Instrumento monetario | Lo capturado |
| % de comisión | **No va por ahora.** Se quita del panel. |
| IVA | 16 %, tomado de `parametros_sistema` (`parametro = 'IVA'`), igual que Remesas |
| Importe total (MXN) | Monto + IVA (por confirmar; ver sección 9) |

**IVA en el sistema (revisado el 2026-11-26):** hay **un solo IVA global**, `parametros_sistema.IVA = 16.00`. Lo usa la cotización de Remesas (`usp_get_cotizacion_by_pais`), que en Remesas solo lo aplica a la comisión. Las tablas de comisiones (`empresa_comisiones_envio*`) tienen una columna `iva_aplicado`, pero la cotización no la usa. **El sistema no maneja varias tasas** (por ejemplo, 8 % en la región fronteriza) por empresa ni por sucursal. Si en el futuro se necesitan, habría que agregar un parámetro de IVA por empresa o por sucursal.

**Tipo de cambio (revisado el 2026-11-26):** el sistema tiene dos mecanismos:

| Mecanismo | Tabla | Se captura en | Uso |
|-----------|-------|---------------|-----|
| **Tipo de cambio de la empresa** (USD → MXN) | `tc_empresa`, con historial en `historico_tc_empresa` | Menú de captura de TC (`/misc/capturatc`, `usp_gestiona_tc`) | Conversiones a USD de las reglas PLD (`fn_getImporteUSD`, `usp_reglaPLD_6/7/33…`), calificación de riesgo y generación de remesas |
| Tipo de cambio por corresponsal | `tipos_cambio_by_corresponsal` (diario, con spread) | Carga de divisas (`/misc/carga-divisas`) | Solo la cotización de envío de Remesas, por país y corresponsal |

**Decisión:** AV usa el **tipo de cambio de la empresa** (`tc_empresa`), que es el mismo que usan las reglas PLD. Mientras la divisa sea MXN no se aplica; queda listo para cuando se acepten dólares.

### Fase 3: información del cliente

Esta fase ya existe casi completa en el flujo AV actual: es el partial `views/partials/identificacionCte-ctr.hbs`, que usa la ruta `POST /actividades-vulnerables/new-confirmacion` y el SP `usp_busquedaCliente`.

**Sección: datos de la identificación**

| Campo | Control | Origen | Situación |
|-------|---------|--------|-----------|
| Tipo | Combo | Catálogo de identificaciones actual (`cboIdentificacion`) | Ya existe |
| Número de identificación | Texto, 10 a 13 posiciones | `txtNumeroIdentificacion` (maxlength 13) | Ya existe. Falta validar el mínimo de 10. |
| Año de vencimiento | Numérico, 4 dígitos | `txtAnioVigencia` | Ya existe. Según el tipo de identificación, el partial muestra fecha o año. |

**Sección: datos del cliente**

| Campo | Control | Origen | Situación |
|-------|---------|--------|-----------|
| Nombre(s) | Texto | `txtNombreCte` | Ya existe |
| Apellido paterno | Texto | `txtApaterno` | Ya existe |
| Apellido materno | Texto | `txtAmaterno` | Ya existe |
| Fecha de nacimiento | Fecha dd/mm/aaaa | `txtFechaNacimiento` | Ya existe |

**Diferencias con el partial actual:**
- El partial dice "Remitente"; en AV debe decir **"Cliente"**. Se puede pasar como parámetro: `tipoPersona="Cliente"`.
- El partial también tiene fecha o año de expedición, país de emisión y 3 casillas de declaración (`qtn1`–`qtn3`) que no están en el diseño propuesto (ver sección 9).

### Fase 4: datos adicionales del cliente y domicilio

Encabezado de solo lectura: nombre completo y fecha de nacimiento del cliente (en el flujo actual dice "Remitente"; debe decir "Cliente").

**Sección: datos adicionales**

| Campo | Control | Origen en el flujo actual | Situación |
|-------|---------|---------------------------|-----------|
| País de nacimiento | Combo | `cboPaisNacimiento` ← `cat_paises` | Ya existe |
| Nacionalidad | Combo | `cboNacionalidad` ← `cat_paises.gentilicio` | Ya existe |
| Género | Combo | `cboGenero` ← `catalogosBD.Cat_genero()` | Ya existe |
| RFC | Texto, **obligatorio**, se valida el formato (13 posiciones para PF) | La ruta lee `txtRFC` y la columna es `clientes.rfc`, pero la vista AV **no tiene el campo**. | Hay que agregar el input. |
| CURP | Texto, **obligatorio**, se valida el formato (18 posiciones) | La ruta lee `txtCURP` y la columna es `clientes.curp`, pero la vista AV **no tiene el campo**. | Hay que agregar el input. |

En el proyecto no hay un validador de formato para RFC ni para CURP: `public/js/curp.js` genera la CURP y `FormsValidations/curp-validation.js` la consulta. Hay que crear el validador (expresión regular), reusable en el cliente y en el servidor.

**Sección: datos del domicilio**: el partial `views/partials/domicilio.hbs` ya tiene todos los campos.

| Campo | Control | Origen | Situación |
|-------|---------|--------|-----------|
| Tipo: Nacional / Extranjero | Radio | `optTipoDom` | Ya existe |
| CP | Texto | `txtCP` (SEPOMEX) | Ya existe |
| País | Combo | `cboPais` | Ya existe |
| Estado | Combo (texto si es extranjero) | `cboEstado` / `txtEstado` | Ya existe |
| Municipio | Combo (texto si es extranjero) | `cboMunicipio` / `txtMunicipio` | Ya existe |
| Colonia | Combo (texto si es extranjero) | `cboColonia` / `txtColonia` | Ya existe |
| Ciudad | Texto | `txtCiudad` | Ya existe |
| Calle | Texto | `txtCalle` | Ya existe |
| Número exterior | Texto | `txtNumExt` | Ya existe |
| Número interior | Texto | `txtNumInt` | Ya existe |

Botón "Limpiar domicilio": ya existe.

**Diferencias con el flujo actual:** en `new-remesa-paso2.hbs` esta misma pantalla también trae teléfono, email, beneficiario, campos adicionales de envío y calculadora. Son cosas de remesa; en AV se quitan o se mueven (ver sección 9).

### Fase 5: contacto y datos de seguridad

**Sección: datos de contacto** (leyenda: "Para CDMX, Guadalajara y Monterrey la lada es de 2 dígitos.")

| Campo | Control | Origen en el flujo actual | Situación |
|-------|---------|---------------------------|-----------|
| Lada | Numérico, **obligatorio**, 2 o 3 dígitos | `txtLada`, hoy con minlength y maxlength de 3 | Ya existe. Hay que ajustarlo a 2 o 3 dígitos. |
| Teléfono | Numérico, **obligatorio**, 7 u 8 dígitos | `txtTelefono` | Ya existe. Lada + teléfono deben sumar exactamente 10 dígitos. |
| Email | Texto, **obligatorio**, se valida el formato | `txtEmail`, maxlength 50 | Ya existe |

**Sección: datos de seguridad**

| Campo | Control | Origen | Situación |
|-------|---------|--------|-----------|
| Actividad económica | Combo con búsqueda | `cboActividad` ← `actividad_empresa` + `cat_actividad_economica` (por empresa), en el partial `datos-adicionales-ctr.hbs` | Ya existe |
| Origen de los recursos | Combo | `cboOrigen` ← `vw_origen_recursos_empresa` con `tipo_producto = 'PE'` (envío), en el mismo partial | Ya existe. Hoy solo hay valores de tipo `PE` (salario, negocio propio, pensión, ahorro, donación, préstamo…). |
| ¿Existe otro beneficiario controlador diferente al cliente? | Combo Sí / No | No requiere tabla | **Nuevo.** Si es "Sí", se piden los datos de PF del beneficiario controlador en una fase posterior. |

**Diferencias con el partial actual:** `datos-adicionales-ctr.hbs` también trae "Parentesco con el beneficiario" y "Destino de los recursos". Son de remesa y no están en el diseño de AV, así que se ocultan.

### Fase 6: datos del beneficiario controlador

Solo aparece si en la fase 5 se respondió "Sí" a "¿Existe otro beneficiario controlador diferente al cliente?". Es una persona física.

**Campos:** los mismos que se piden al cliente, con las mismas reglas:
- Identificación: tipo, número de 10 a 13 posiciones, año de vencimiento (fase 3).
- Nombre(s), apellido paterno, apellido materno, fecha de nacimiento (fase 3).
- País de nacimiento, nacionalidad, género, RFC y CURP obligatorios con formato validado (fase 4).
- Domicilio Nacional / Extranjero completo (fase 4).
- Lada + teléfono de 10 dígitos y email, obligatorios (fase 5).
- **No** se piden los datos de seguridad (actividad económica ni origen de los recursos).

**Reglas:**
- Por ahora, un solo beneficiario controlador por operación.
- Se valida contra listas negras, igual que el cliente.
- Duda: si ya existe en `clientes`, ¿se busca y se precargan sus datos? (ver sección 9).

**Dónde se guarda:** decidido el 2026-12-04: en la tabla `av_operacion_bc` (`DB/0005`), con consecutivo para admitir varios por operación (PM); en PF se captura uno. Si los datos se precargaron de un cliente, se guarda `cod_cliente_origen`, pero el BC **no** se da de alta en `clientes`.

**Cómo se captura (2026-12-04, documento oficial págs. 12 a 16):** al marcar "Sí" en la fase 5 se guarda lo capturado del paso 3 y se abren tres pantallas propias: 9.1 identificación con "Buscar cliente" (solo precarga; si la persona está bloqueada o dada de baja, se detiene), 9.2 datos adicionales y domicilio (partial `domicilio.hbs`, SEPOMEX) y 9.3 contacto. Al terminar se valida en listas negras y se regresa al paso 3, donde "SI" muestra un "+" con el detalle y el botón Editar.

**Reuso:** los partials `identificacionCte-ctr.hbs` y `domicilio.hbs`, y los campos de la vista actual, sirven tal cual si el beneficiario controlador se captura **en su propia pantalla**. Si se capturara en la misma pantalla que el cliente, chocarían los `id` y `name` fijos de los partials (`txtNombreCte`, `txtCP`, etc.), y habría que parametrizarlos con un prefijo.

### Fase 7: datos de la operación, vehículo blindado

Aplica cuando en la fase 1 el tipo de bien blindado es "Vehículos". Los datos del inmueble se definen aparte.

| Campo | Control | Catálogo / validación | Situación |
|-------|---------|-----------------------|-----------|
| Marca / fabricante | **Texto libre** (por ahora) | Más adelante podría ser un combo alimentado por una API (en revisión) | Campo nuevo |
| Modelo | **Texto libre** (por ahora) | Igual que la marca | Campo nuevo |
| Año | Numérico, 4 dígitos | Rango razonable (por ejemplo, de 1950 al año actual + 1) | Campo nuevo |
| Número de identificación vehicular (VIN) | Alfanumérico | **Se valida el formato:** 17 caracteres, sin las letras I, O, Q (estándar ISO 3779) | Campo nuevo |
| N.º de inscripción en el Registro Público Vehicular | Alfanumérico | Formato por confirmar | Campo nuevo |
| Placas | Alfanumérico | Formato por confirmar | Campo nuevo; confirmado que se pide. |
| Estado del vehículo terrestre que se blinda | Combo | 1 Nuevo, 2 Usado | **No existe.** Hay que crear el catálogo. |
| Nivel de blindaje | Combo | 7 claves: 1 Nivel A, 2 Nivel B, 3 Nivel B Plus, 4 Nivel C, 5 Nivel C Plus, 6 Nivel D, 7 Nivel E | **No existe.** Hay que crear el catálogo. |

### Fase 8: confirmación de la transacción

**Lo que hace hoy Remesas:** un modal "Mensaje de Confirmación" (bootbox) con solo 4 datos: remitente, fecha de nacimiento, identificación y número de identificación, más los botones Cancelar y Aceptar. Para AV **se queda corto**: no muestra la operación, el bien blindado, el domicilio ni el beneficiario controlador.

**Propuesta v2.** La maqueta interactiva está en [`maqueta-confirmacion.html`](maqueta-confirmacion.html) y usa datos ficticios. La primera propuesta (una lista de bloques) no se aprobó; esta versión mejora qué se muestra y cómo se muestra.

De arriba hacia abajo:

1. **Barra de avance** con las fases 1 a 9. La fase actual va resaltada y desde las anteriores se puede regresar.
2. **Encabezado:** título, actividad, tipo de persona, usuario que capturó, sucursal, fecha y hora; a la derecha, el **folio** y el estado ("Pendiente de confirmar").
3. **Franja con lo esencial**, para ver la operación de un vistazo: **monto y divisa** en grande, instrumento monetario, forma de pago, tipo de bien y nivel de blindaje.
4. **Panel "Validaciones PLD realizadas durante la captura"**, en verde (OK) o ámbar (alerta). Muestra el resultado de listas del cliente y del beneficiario controlador, las alertas de umbral y si pagó un tercero. **Solo muestra** lo que ya se validó; no vuelve a consultar.
5. **Tarjetas por persona y por bien**, en dos columnas, cada una con **"Editar"** para regresar a su fase:
   - **Cliente:** nombre, fecha de nacimiento (con la edad), identificación en una línea (tipo · número · vencimiento), RFC, CURP, país de nacimiento / nacionalidad / género. Debajo, las subsecciones **Domicilio y contacto** (domicilio en una línea, con etiqueta Nacional / Extranjero) y **Datos de seguridad**.
   - **Beneficiario controlador:** los mismos datos, sin los de seguridad. Si se respondió "No", la tarjeta dice "No existe otro beneficiario controlador".
   - **Tercero que pagó:** solo si se respondió "Sí" (datos por definir).
   - **Bien blindado: vehículo** (ancho completo, 3 columnas): marca, modelo, año, VIN, REPUVE, placas, estado y nivel.
   - **Datos de la operación** (ancho completo): el detalle de las fases 1 y 2.
6. **Casilla de declaración** obligatoria: "Confirmo que revisé los datos contra la identificación original…". Sin marcarla, no se habilita el botón de confirmar.
7. **Botones:** "Cancelar operación" (partial `button-cancelar`), "Regresar" y **"Confirmar y registrar"**.
8. **Modal final corto:** folio, cliente, bien (marca, modelo y año), monto y divisa, y la advertencia "Una vez registrada no podrá modificarse".

**Reuso:** el estilo bootbox del modal y el partial `button-cancelar`. La pantalla de resumen es nueva.

### Cambios de BD previstos (scripts en `DB/`)

- Carga de `cat_actividades_vulnerables` (17 actividades del Art. 17).
- Relación empresa → actividad vulnerable (cada empresa, una sola).
- Nuevo catálogo de tipo de bien blindado.
- Nuevo catálogo de instrumento monetario AV (16 claves).
- Nuevo catálogo de forma de pago (5 claves).
- ~~Catálogo de marcas y modelos~~: por ahora se capturan como texto libre. Se revisará si sale de una API.
- Nuevo catálogo de estado del vehículo (2 claves: Nuevo, Usado).
- Nuevo catálogo de nivel de blindaje (7 claves).
- Tabla para guardar la operación AV: se define cuando el flujo esté completo.

Los nombres de las tablas y su convención se deciden en la sección 9. Los valores van en MAYÚSCULAS sin acentos, conservando la Ñ, como el resto de los catálogos de prod.

## 5. Reglas PLD

### Cómo lo hace hoy el envío de Remesa (revisado el 2026-11-20)

La validación es **progresiva**: se hace conforme se captura, no solo al final. La ruta es `routes/remesas-envio.js` y el motor es `fn_pld.aplicacion_reglas_pld_out(req, idMomento, cod_cliente)`, en `lib/reglas_pld_in.js`.

| Momento (`cat_momentovalidacion`) | Cuándo ocurre en Remesa | Qué hace |
|-----------------------------------|-------------------------|----------|
| 6 COTIZACIÓN | `POST /remesas/new-busqueda`, al cotizar | Reglas de la operación (monto, etc.) |
| 4 CARGA DE IDENTIFICACIÓN | `POST /remesas/new-confirmacion`, en cuanto se identifica o se da de alta al cliente | Si el cliente está bloqueado, se detiene. Corre las reglas del momento, incluida la **regla 5, coincidencia en listas negras** (IdRegla 32 en PF y 46 en PM), si la empresa la configuró en este momento. |
| 5 ENVÍO DE REMESA | `POST /remesas/new-recibo`, al final, antes de generar la remesa | Corre las reglas del momento (listas, si se configuró aquí) y `usp_validacion_reglasPLD_OUT_V2` (umbrales, acumulados, nacionalidad…). |

- **En qué momento se consulta listas lo decide cada empresa**, porque es configurable en `empresas_reglas_pld.idMomento`. En la BD local todas las reglas tienen `idMomento = 0`; hay que ver cómo están en prod.
- **Si hay coincidencia:** se bloquea al cliente (`bloqueo_cliente`, estado `08`), la operación **se detiene** (`accion = 1`) y aparece el mensaje "Cliente bloqueado, favor de comunicarse al área de cumplimiento". El oficial de cumplimiento lo revisa y puede liberarlo; un cliente liberado (`01`) ya no se vuelve a consultar.
- **Si falla la consulta a listas**, la operación no continúa.
- **El beneficiario de la remesa no se valida contra listas en el envío**; solo se valida al cliente.

### Cómo se aplica en AV

**Decisión:** igual que Remesa, la validación es progresiva, conforme se capturan los datos.

| Fase AV | Validación | Reuso |
|---------|------------|-------|
| 2 Datos de la operación | Reglas de la operación (equivale a COTIZACIÓN) | `aplicacion_reglas_pld_out` |
| 3 Cliente | Cliente bloqueado → se detiene; listas negras del cliente (equivale a CARGA DE IDENTIFICACIÓN) | `usp_busquedaCliente` + `aplicacion_reglas_pld_out` |
| 6 Beneficiario controlador | **Listas negras del BC** (decidido en la fase 6) | **Nuevo:** Remesa no valida a terceros. Se puede llamar directo a `Listas.validaListasNegras(parametrosBusqueda, …)`, que no requiere que la persona sea cliente. |
| 8 Confirmar y registrar | Reglas finales: umbrales de aviso y de identificación, acumulados (equivale a ENVÍO) | `usp_validacion_reglasPLD_OUT_V2` o un equivalente para AV (por definir) |

_Pendiente: los umbrales de identificación y de aviso (UMA) para blindaje, y si AV usa los momentos de envío (`cod_esquema = 'E'`) o momentos propios._

## 6. Folio y estados

_Pendiente: relación con el folio de operación AV (fase 1 ya implementada; HMAC pendiente, ver `docs/folio-operacion-av-hmac.md`)._

## 7. Salidas

_Pendiente: avisos al SAT (XML SPPLD), reportes, bitácora, expediente._

## 8. Fuera de alcance

- Compraventa o desarrollo de inmuebles (como actividad).
- Clientes extranjeros.
- Empresas con más de una actividad vulnerable.

## 9. Preguntas abiertas / decisiones

| Fecha | Tema | Pregunta / Decisión | Estado |
|-------|------|---------------------|--------|
| 2026-11-20 | Actividades | Decisión: fase 1 = solo **Servicios de blindaje** (de vehículos e inmuebles). | Decidido |
| 2026-11-20 | Clientes | Decisión: PF y PM, solo nacionales. | Decidido |
| 2026-11-20 | Usuario | Decisión: el usuario es el propio sujeto obligado; cada empresa tiene una sola actividad. | Decidido |
| 2026-11-20 | Perfiles | Decisión: vendedor, oficial de cumplimiento y administrador de reportes. | Decidido |
| 2026-11-20 | Perfiles | Propuesta: el **oficial de cumplimiento** administra todo lo de PLD (reglas, umbrales, listas, catálogos de riesgo, revisión de alertas, avisos). El administrador del sistema solo gestiona usuarios y configuración técnica. Revisar contra los perfiles que ya existen (`docs/analisis-usuarios-menus-parametrizacion.md`). | Resuelta 2026-12-10: aceptada |
| 2026-11-20 | Fase 1 | Decisión: el combo "Actividad vulnerable" se puede seleccionar (no va bloqueado). | Decidido |
| 2026-11-20 | Fase 1 | ¿El combo muestra las 17 actividades, o solo la(s) asignada(s) a la empresa? | Abierta |
| 2026-11-20 | Fase 2 | Decisión: si pagó un tercero, sus datos se capturan en una fase posterior; el usuario la definirá. | Decidido |
| 2026-11-20 | Fase 2 | Decisión: la forma de pago solo se elige en el combo; no se registran las parcialidades ni los pagos posteriores. | Decidido |
| 2026-11-20 | Flujo | Hay al menos 3 fases más después de la 2: la 3 ya está definida y faltan al menos 2. | Abierta |
| 2026-11-20 | Diseño | Decisión: reusar lo de Remesas donde aplique; la decisión sobre las tablas se toma al final. | Decidido |
| 2026-11-20 | Fase 6 | Decisión: el beneficiario controlador (PF) tiene los mismos datos que el cliente; dónde se guarda se decide al final. | Decidido |
| 2026-11-20 | Fase 6 | Decisión: se piden los datos de contacto; los de seguridad (actividad económica, origen de los recursos) no. | Decidido |
| 2026-11-20 | Fase 6 | Decisión: por ahora, un solo beneficiario controlador por operación. | Decidido |
| 2026-11-20 | Fase 6 | Duda: ¿se busca al beneficiario controlador en `clientes` y se precargan sus datos si ya existe, como con el cliente? | Abierta |
| 2026-11-20 | Fase 6 | Decisión: el beneficiario controlador también se valida contra listas negras. | Decidido |
| 2026-11-20 | Fase 7 | Decisión: por ahora, marca y modelo son texto libre. Se está revisando si pueden salir de una API. | Decidido (provisional) |
| 2026-11-20 | Fase 7 | Decisión: las placas sí se piden. | Decidido |
| 2026-11-20 | Fase 7 | Por confirmar: ¿todos los campos del vehículo son siempre obligatorios? En especial el n.º de REPUVE y las placas cuando el vehículo es nuevo. | Pendiente de confirmar |
| 2026-11-20 | Fase 7 | Decisión: se valida el formato del VIN (17 caracteres, sin I, O ni Q). | Decidido |
| 2026-11-20 | Fase 7-b | Datos que se piden cuando el bien blindado es un **inmueble**. | Abierta |
| 2026-11-20 | Fase 8 | La propuesta v1 (lista de bloques) no se aprobó. Propuesta v2 en `maqueta-confirmacion.html`: franja con lo esencial, panel de validaciones PLD, tarjetas con "Editar", casilla de declaración y modal corto. ¿Se aprueba? | Abierta |
| 2026-11-20 | PLD | Decisión: la validación PLD es progresiva, igual que en Remesa. Cliente en la fase 3, BC en la fase 6 y reglas finales al confirmar. Si hay coincidencia en listas, se bloquea y se detiene, como en Remesa. | Decidido |
| 2026-11-20 | PLD | ¿AV usa los momentos de validación de envío (`cod_esquema = 'E'`, momentos 4, 5 y 6) o se crean momentos propios? Con momentos propios, cumplimiento podría configurar reglas distintas para AV y para Remesa. | Resuelta 2026-12-10: momentos propios |
| 2026-11-20 | PLD | Si el BC tiene coincidencia en listas, ¿qué se bloquea? El BC no es cliente, así que `bloqueo_cliente` no aplica tal cual. | Resuelta 2026-12-10: se retiene la operación |
| 2026-11-20 | Fase 3 | Si el tipo de persona es **PM**, ¿qué datos se piden? (razón social, RFC, fecha de constitución, representante legal…) | Abierta |
| 2026-11-20 | Fase 3 | ¿Se busca al cliente en `clientes` y, si ya existe, se precargan sus datos, como hace hoy `usp_busquedaCliente`? | Abierta |
| 2026-11-20 | Fase 4 | Decisión: se conserva el radio Nacional / Extranjero del domicilio. La línea roja de la imagen no significa nada. | Decidido |
| 2026-11-20 | Fase 4 | Decisión: RFC y CURP son obligatorios. | Decidido |
| 2026-11-20 | Fase 4 | Decisión: se valida el formato del RFC (13 posiciones para PF, 12 para PM) y de la CURP (18), en el cliente (`FormsValidations`) y en el servidor. | Decidido |
| 2026-11-20 | Fase 5 | Decisión: se piden lada, teléfono y email. Los datos de beneficiario de remesa, parentesco y destino de los recursos se quitan. | Decidido |
| 2026-11-20 | Fase 5 | Decisión: "¿Existe otro beneficiario controlador?" (Sí / No). Si es "Sí", se piden sus datos de PF en una fase posterior. | Decidido |
| 2026-11-20 | Fase 5 | Decisión: lada de 2 o 3 dígitos, y lada + teléfono deben sumar **10 dígitos**. Teléfono y email son obligatorios. | Decidido |
| 2026-11-20 | Fase 5 | Decisión provisional: el origen de los recursos usa los mismos valores de envío (`tipo_producto = 'PE'`). Falta que cumplimiento confirme si AV necesita un catálogo propio. | Pendiente de confirmar |
| 2026-11-20 | Fase 3 | ¿Se ocultan la expedición, el país de emisión y las 3 casillas de declaración del partial actual, o se conservan? | Abierta |
| 2026-11-27 | Alcance | Llegó el documento oficial `VULNERABLES 25NOV2026.pdf` (105 págs.). Trae además Vehículos (fracc. VIII), Donativos (XIII), el catálogo de tipo de operación de las 16 actividades y cambios a la matriz de riesgos. Decisión: el plan de vigencias y los mockups cubren solo **Blindaje (vehículos e inmuebles) en PF y PM**. | Decidido |
| 2026-11-27 | Folio | Decisión: se mantiene el folio **aleatorio** ya implementado (`901` + AAMMDD + 6 caracteres), no el consecutivo del documento. Como el folio se genera antes de elegir la actividad, el prefijo `901` es fijo y no cambia a 902 para inmuebles. | Decidido |
| 2026-11-27 | Confirmación | Decisión: los mockups usan la **propuesta v2** (pantalla de resumen + modal corto), aunque el documento (pág. 36) conserva el mensaje actual. Hay que presentárselo así a Negocio. | Decidido |
| 2026-11-27 | Divisa | Decisión: el combo muestra el **catálogo completo** de monedas, con **MXN preseleccionado** siempre. (Reemplaza "solo MXN" del 2026-11-26.) | Decidido |
| 2026-11-27 | Divisa | Si se elige una moneda distinta de MXN, ¿cómo se convierte a pesos? Hoy el sistema solo tiene el tipo de cambio dólar → peso por empresa (`tc_empresa`). ¿Se permite solo USD, o hace falta un tipo de cambio por moneda? | Abierta |
| 2026-11-27 | Vigencias | Decisión: el catálogo que aplica lo decide la **fecha de registro** de la operación. Una operación registrada el 31/05/2027 usa el catálogo viejo y una del 01/06/2027 el nuevo. Plan en `plan-vigencias-catalogos.md`. | Decidido |
| 2026-11-27 | Forma de pago | P1: Negocio no ha definido los valores "vigente al 31/05/2027". Decisión: se **simulan** 3 (1 Contado, 2 Parcialidades, 3 Crédito), obligatorios, hasta el 31/05/2027; desde el 01/06/2027 aplican los 5 del documento. Falta la lista real de Negocio. | Simulado, pendiente de confirmar |
| 2026-11-27 | Tipo de operación VIII | P2: se toma la lista de la **pág. 51**: 801, 802 y 803 sin cambio; desde el 01/06/2027 entra la 804 "Comercialización o distribución de vehículos blindados". Se descarta la de la pág. 31. No afecta a blindaje. | Decidido |
| 2026-11-27 | Nivel de blindaje | P3: "9 No aplica" solo se muestra en Vehículos marítimos y aéreos (fr. VIII). En Blindaje el combo trae solo los 7 niveles A–E y es obligatorio. | Decidido |
| 2026-11-27 | Riesgos | P4: cuando entra una versión nueva de un catálogo, el nivel de riesgo se **copia solo** al registro nuevo si la clave es la misma (en el mismo script de carga). Los valores nuevos quedan "Por configurar". | Decidido |
| 2026-11-27 | Dudas | Las dudas abiertas con Negocio y Cumplimiento se juntan en `dudas-negocio.md`. | Decidido |
| 2026-11-27 | BD | Scripts `DB/0002` (tablas `cat_av_*` y vigencia en `cat_actividades_vulnerables`) y `DB/0003` (carga de actividades y catálogos de Blindaje), aplicados y probados solo en la BD local. Sin commit. | Hecho |
| 2026-11-29 | BD | D1: la operación AV se guarda como una fila en `remesas_out` (folio en `cve_cobro`) más una tabla nueva `av_operacion` con los datos propios (actividad, catálogos, vehículo, BC). Así las reglas PLD, riesgo, bloqueos y reportes que leen `remesas_out` ven las operaciones AV sin SPs nuevos. | Decidido |
| 2026-11-29 | BD | `DB/0004`: tabla `av_operacion`, aplicada y probada en local. | Hecho |
| 2026-11-29 | BD | `usp_genera_remesa_app` es propio de remesas: toma el tipo de servicio del corresponsal, da de alta un beneficiario de remesa, inserta el recibo y califica el riesgo. Decisión: el alta AV se hace **desde Node**, en una transacción (`remesas_out` + `av_operacion` + recibo), llamando solo a los SPs que aplican (actualizar cliente, movimientos, calificación). `usp_genera_remesa_app` no se toca. | Decidido |
| 2026-11-29 | Desarrollo | Flujo de Blindaje de Autos PF implementado y probado en local (pasos 1–4, comprobante, consulta, cancelar). `remesas_out`: corresponsal = agente del usuario, `tipo_servicio = 'AV'`. Detalle y pendientes en `plan-implementacion-blindaje-autos.md`. Sin commit. | Hecho |
| 2026-12-04 | Fase 6 | Revisión contra el documento oficial: el BC estaba implementado a medias (sin país de nacimiento, nacionalidad ni género, domicilio en texto libre y capturado dentro del paso 3). Decisión: se captura en **pantallas propias** (9.1 a 9.3) al marcar "Sí", como el documento; al terminar se regresa al paso 3 con el "+". | Decidido |
| 2026-12-04 | Fase 6 | "Buscar cliente" del BC: busca en `clientes` y **precarga** sus datos, **sin darlo de alta** (no se usa `usp_busquedaCliente`, que sí da de alta). Si la persona está bloqueada o dada de baja, se detiene la operación. El BC debe ser distinto al cliente. Queda como "Simulado" en N6. | Decidido |
| 2026-12-04 | BD | El BC se guarda en una **tabla propia** `av_operacion_bc` (folio + consecutivo) en lugar de columnas en `av_operacion`: el espacio no era el problema (las columnas en NULL casi no ocupan), sino que PM puede tener varios BC. `DB/0005` crea la tabla, mueve los datos y **quita** las columnas `bc_*` de `av_operacion`; `tiene_bc` se queda. Aplicado y probado en local (con rollback). | Hecho |
| 2026-11-26 | Fase 2 | Decisión: la **cotización** se muestra en la misma pantalla de la fase 2, junto al instrumento monetario, la divisa y el monto. | Decidido |
| 2026-11-26 | Fase 2 | Decisión: la cotización muestra tipo de operación, divisa, monto, forma de pago, instrumento, IVA (16 %) e importe total en MXN. La comisión no va por ahora. | Decidido |
| 2026-11-26 | Fase 2 | Decisión: por ahora la divisa es solo MXN; a futuro podrían aceptarse dólares. | Decidido |
| 2026-11-26 | Fase 2 | Decisión: el tipo de cambio es el de la empresa (`tc_empresa`), el mismo que usan las reglas PLD. El IVA sale de `parametros_sistema.IVA`, que es global; el sistema no maneja varias tasas. | Decidido |
| 2026-11-26 | Fase 2 | ¿El monto capturado es **antes de IVA** (total = monto × 1.16) o ya **incluye IVA**? ¿Qué monto se compara contra los umbrales PLD: el capturado o el total? | Abierta |
| 2026-11-26 | Fase 1 | **Tipo de operación** es un campo nuevo en el diseño. ¿Qué opciones tiene? ¿Dónde quedan el tipo de persona y el tipo de bien blindado, que ya no aparecen en esta pantalla? | Abierta |
| 2026-11-26 | Fase 2 | En el diseño, "¿El pago lo realizó un tercero?" aparece **dos veces**. ¿El segundo campo es otro dato? | Abierta |
| 2026-11-20 | Fase 2 | Para evaluar umbrales, ¿el monto se convierte a UMA? | Abierta |
| 2026-11-20 | BD | Nombres de las tablas nuevas (propuesta: prefijo `cat_av_`) y si los catálogos son globales o por empresa. | Abierta |
| 2026-11-20 | Normativa | Confirmar la fracción y los umbrales vigentes en UMA para blindaje (revisar la reforma LFPIORPI 2025). | Abierta |
| 2026-11-20 | Diseño | ¿Flujos PF y PM separados (`-pm`) o un solo flujo con selector de tipo de persona? | Decidido |
| 2026-12-06 | Diseño | Decisión: AV PM es una **opción propia bajo "Operaciones PM"** (menú 60), como el envío de remesa PM. Reusa lo común de AV (actividad, liquidación, vehículo, BC 9.1–9.3, confirmación, comprobante) y la consulta es una sola para PF y PM. Según el documento (págs. 85–92), la PM se elige de las ya registradas (`clientes_pm`), con su cuenta origen, y el BC se captura como PF con RFC y CURP. | Decidido |
| 2026-12-08 | Diseño | Decisión: AV PM pide la **cuenta origen** de la PM, como el documento (pág. 85): tabla con país, número de cuenta, banco y divisa, elegida de las cuentas del expediente (`vw_pm_datos_bancarios`, mismo endpoint `/ajx/get_datos_cliente_datos_bancarios` que el envío PM). Si aplica a blindaje queda como duda N11. | Decidido |
| 2026-12-08 | Fase 6 | Decisión: en AV PM se pueden capturar **varios beneficiarios controladores** por operación (una PM puede tener más de un dueño real), aunque el documento muestra una sola captura. Cada uno pasa por 9.1–9.3 y listas negras; se guardan en `av_operacion_bc` con su consecutivo (ya lo admite, sin cambio de BD). En PF sigue siendo uno. | Decidido |
| 2026-12-08 | Fase 6 | Decisión: los BC de una operación PM se muestran en una **lista** en la pantalla de la PM (nombre, RFC, resultado de listas) con **Ver detalle** y **Quitar**, y un botón **Agregar otro BC**; cada captura usa 9.1–9.3 y regresa a la lista ("Ver detalle de beneficiario controlador +", pág. 90). | Decidido |
| 2026-12-08 | Diseño | Decisión: después del paso 1 (actividad y cotización), AV PM tiene **una sola pantalla**, como el documento y el paso 3 de PF: PM (lista), cuenta origen, datos de seguridad (actividad y origen de recursos), lista de BC y vehículo. Lo capturado se guarda en sesión al ir a capturar un BC y se restaura al regresar. | Decidido |
| 2026-12-08 | BD | Decisión: la PM y su cuenta origen van en **columnas nuevas de `av_operacion`** (`DB/0008`): `tipo_persona` PF/PM, `cod_cliente` = `cod_pm` en PM, y copia de la cuenta elegida (banco, número, divisa, país). Una PM puede tener varias cuentas (`pm_datos_bancarios`); la operación usa una, como el envío PM (que solo guarda el número en `remesas_out.data_1`). Aplicado y probado en local con rollback. | Hecho |
| 2026-12-08 | Riesgo | Decisión: las operaciones AV PM se califican con la **matriz de envíos PM** que ya existe (Riesgos PM → Envíos, `usp_califica_remesa_out_pm`, que no separa por tipo de servicio), y AV se distingue con el campo "Tipo de servicio": `DB/0009` agrega `AV` a `cat_tipo_servicio_pm` para que cada empresa le dé su nivel en Riesgos PM → Tipos de servicio. Descartado: matriz propia de AV PM (campos nuevos y cambios a SPs que usa el envío de remesa PM). AV PM y remesa PM comparten matriz. | Decidido |
| 2026-12-10 | PLD | Decisión (C2): AV tiene **momentos de validación propios** (datos de la operación, identificación del cliente y confirmación) y su propio catálogo de reglas, separado del envío de remesas. Cumplimiento configura las reglas de AV aparte, en la misma pantalla de reglas. Requiere un script de BD con los momentos y las reglas de AV, y que las rutas de AV PF y PM llamen a esos momentos. Qué reglas entran se define en C8. | Decidido |
| 2026-12-10 | PLD | Decisión (C8): reglas de AV. **Se quedan** las de la persona: coincidencia en listas negras, persona bloqueada en listas internas, cliente de alto riesgo y país de nacimiento de alto riesgo (PF y PM), y nacionalidad de alto riesgo (PF). **Quedan fuera** las de remesa: límites por contrato USD/MXN, acumulado mensual y montos que suman en el mes, número de operaciones mensuales, envíos en varios municipios o estados, beneficiarios o países distintos, país origen/destino (alto riesgo, GAFI, RFP); en PM además acumulado por actividad económica y país destino. **Nuevas de AV:** umbral de identificación (2,410 UMA) y umbral de aviso (4,815 UMA, no detiene, marca como avisable), ver C1; límite de efectivo (art. 32, 3,210 UMA) y pago por un tercero como alerta, ambas simuladas (N4). Primero un script con los momentos y las reglas existentes; las nuevas en otro. | Decidido |
| 2026-12-10 | PLD | Decisión (C3): si un beneficiario controlador tiene coincidencia en listas negras, se **retiene la operación** (status F con bloqueo, como las reglas) y se guarda la alerta con los datos del BC y el resultado de listas para que Cumplimiento la revise en la bandeja de retenidas (C7). No se bloquea al cliente. El cajero ya no puede quitar al BC y continuar. Aplica a PF y PM. | Decidido |
| 2026-12-10 | PLD | Decisión (C7): las operaciones AV retenidas se revisan en la pantalla existente **PLD → Bloqueos de envíos** (`/pld/bloqueos-envios`), mostrando que son AV por el tipo de servicio; no se crea bandeja nueva. Al liberarla, **el cajero la retoma** desde la consulta de AV, donde aparece como "Liberada, por confirmar", y confirma con el cliente. Si Cumplimiento la rechaza, la operación queda cancelada. La consulta de AV muestra retenidas, liberadas por confirmar, confirmadas y canceladas. | Decidido |
| 2026-12-10 | Perfiles | Decisión (C5): el **oficial de cumplimiento** administra todo lo de PLD de AV (reglas, umbrales, listas, catálogos de riesgo, revisión y liberación de retenidas, avisos al SAT); el **administrador del sistema** solo usuarios y configuración técnica; el cajero solo opera. Al implementarlo se contrasta con los perfiles existentes (`docs/analisis-usuarios-menus-parametrizacion.md`). | Decidido |
| 2026-12-10 | Catálogos | Decisión (C4): AV usa el catálogo de **origen de recursos del envío de remesas**, con su matriz de riesgo. Si el aviso al SAT de blindaje pide un catálogo oficial, se agrega con vigencias como los demás catálogos AV. | Decidido |
| 2026-12-10 | Riesgos | Decisión (C6): los valores nuevos de un catálogo que quedan "Por configurar" (P4) los configura el **oficial de cumplimiento** antes de su fecha de entrada. El sistema le avisa **30 días antes**. Si llega la fecha sin configurar, el valor califica como **riesgo alto** hasta que se configure. | Decidido |
| 2026-12-11 | PLD | Decisión (C9): acumulado para el aviso. Se suman solo las operaciones AV **confirmadas** del mismo cliente en la misma actividad (sin remesas, aunque AV viva en `remesas_out`), en los **últimos 6 meses** móviles desde la operación nueva, con el total con IVA. La operación con la que la suma rebasa el umbral de aviso se marca avisable, sin detenerse (como C1). Confirmar el periodo de 6 meses contra el texto vigente de la LFPIORPI. | Decidido |
| 2026-12-11 | PLD | Decisión (C10): las reglas de AV PM corren **por momento**, con los mismos tres momentos propios de AV que PF (C2), en lugar de todas juntas al elegir la PM (como hace hoy `aplicacion_reglas_pld_out_pm`, que no filtra por momento). Umbrales, acumulado y límite de efectivo corren al **confirmar** en PF y PM; listas negras, listas internas y riesgo de la persona, al **identificar**. El envío de remesa PM no cambia. | Decidido |
| 2026-12-11 | Fase 2 | Decisión (N3): AV solo acepta **MXN y USD**. El combo de moneda muestra solo esas dos; USD se convierte a pesos con el tipo de cambio de la empresa (`tc_empresa`), el mismo de las reglas PLD. Otra moneda requeriría su propio tipo de cambio y se habilitaría después. | Decidido |
| 2026-12-11 | Fase 2 | Decisión (N4): "¿El pago lo realizó un tercero?" es **un solo campo** Sí/No. Si es "Sí" se capturan tipo de persona, nombre o razón social, apellidos, fecha de nacimiento o constitución y RFC del tercero, que se valida en listas negras (con coincidencia se retiene la operación, como C3). Activa la alerta de pago por un tercero (C8, ya no simulada), que no detiene. El tercero no se da de alta como cliente: se guarda con la operación (requiere columnas o tabla nueva, por definir en el script). | Decidido |
| 2026-12-11 | Fase 5 | Decisión (N5): todos los datos del vehículo son **obligatorios**, incluidos placas y n.º de REPUVE aunque el vehículo sea nuevo. Se queda como está implementado. | Decidido |
| 2026-12-11 | Fase 3 | Decisión (N7): la identificación del cliente en AV **conserva** expedición, vencimiento y país de emisión del partial compartido con Remesas (`identificacionCte-ctr`). Las 3 casillas son las preguntas de seguridad del pago de remesa (solo con `ShowPreguntas`, que AV no pasa), así que AV no las muestra y no hay texto que ajustar. | Decidido |
| 2026-12-11 | Fase 1 | Decisión (N8): el combo de actividad muestra **solo las actividades asignadas a la empresa** (primero se respondió "las 17" y se cambió el mismo día). Si tiene una sola, se preselecciona y se bloquea. Requiere: tabla empresa-actividad (script en `DB/` con rollback, que asigna la fracción IX a las empresas que ya tienen la opción 74), pantalla de configuración como sección del catálogo de empresas (la administra quien defina C5), filtrar el combo y revalidar al confirmar que la actividad siga asignada. | Decidido |
| 2026-12-11 | Fase 8 | Decisión (N9): la confirmación es la **v2**, como está implementada: resumen de la operación, casilla en la que el cajero declara que revisó los datos con el cliente y modal corto "¿Registrar la operación?". Se descarta el mensaje del documento (pág. 36). | Decidido |
| 2026-12-11 | Fase 9 | Decisión (N10): el comprobante conserva su contenido actual (folio y fechas, cliente o PM con cuenta origen, BC, operación con montos e IVA, vehículo, firmas) y agrega los **datos del tercero** cuando pagó un tercero (N4). **No muestra nada de PLD** (alertas, operación avisable, resultado de listas), para no alertar al cliente; eso solo se ve en pantallas de Cumplimiento. Formato: impresión del navegador, que permite guardar como PDF. PDF generado por el sistema o envío por correo, solo si Negocio lo pide. | Decidido |
| 2026-12-11 | Alcance | Confirmadas V1–V4 según el documento oficial: PF y PM son opciones separadas; "Tipo de operación" en blindaje es el tipo de bien (901 vehículo, 902 inmueble); el inmueble pide tipo de inmueble, CP SEPOMEX, parte del inmueble y nivel de blindaje (pág. 26, fase 2); la PM tiene su propio flujo de cotización y confirmación. | Decidido |
