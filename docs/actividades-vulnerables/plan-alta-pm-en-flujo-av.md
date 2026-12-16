# Plan: datos SAT de la Persona Moral y alta de la PM dentro del flujo AV

Fecha: 2026-12-13. Autor: Osiris Quiroz.

Fuente que manda: Anexo 9 de la Resolución de formatos oficiales (DOF 24-sep-2026), resumido en [`formato-oficial-anexo9-datos-persona.md`](formato-oficial-anexo9-datos-persona.md).

Objetivo:
1. Guardar en la PM (`pm_datos_generales` y relacionadas) los datos que pide el formato y que hoy no existen.
2. En la operación AV de PM, poder **agregar** la PM en el mismo flujo, igual que se agrega un beneficiario controlador (BC), en lugar de solo elegirla de la lista.

Estado (2026-12-15): **fases 1 y 2 implementadas** en la BD local y en la App, sin commitear. Fase 1: DB-0010 (catálogos), DB-0011 y DB-0012, y Mantenimiento PM (sección 4.1); probada por el usuario. Fase 2: DB-0013 y el campo de figuras jurídicas en PF y PM (paso de datos, confirmación y comprobante); las columnas `rep_*` quedan vacías hasta la fase 3. Fase 3 dividida en tres partes:
- **3a (implementada 2026-12-15, pendiente de prueba del usuario):** en PM registradas, representante que realiza la operación (precarga del apoderado, validación PF del aviso, listas negras, copia en `rep_*`), cuenta origen solo con cheque o transferencia (claves 5, 6, 8, 9, 10; D3) y BC obligatorio si la naturaleza es 9 o no está capturada. A las PM sin datos SAT se les avisa que los completen en Mantenimiento (no se bloquea).
- **3b (implementada 2026-12-15, pendiente de prueba del usuario; guion sección 13):** en el paso 2 la PM puede ser **Registrada** (combo) o **Nueva**. La nueva se captura en pantallas cortas con subpasos, como el BC (`/pm/*` en `routes/actividades-vulnerables-pm.js`, validación en `lib/operacionAVPM.js`, vistas `blindaje-pm-nueva-*.hbs` y partial `av-pm-pasos`):
  - PM-1 Identificación: datos del SAT, obligatorios.
  - PM-2 Constitución y registro: opcional, lo completa Cumplimiento.
  - PM-3 Domicilio y contacto.
  - PM-4 Cuenta origen: solo con cheque o transferencia.

  Al terminar, la razón social se valida en listas negras y la PM queda en sesión, con tarjeta de Ver detalle, Editar y Quitar. Se da de alta solo al continuar con el paso 2 completo:
  1. `usp_gestiona_pm_datos_generales` con `origen_alta = 'AV'`.
  2. `usp_gestiona_pm_datos_bancarios_v3`.
  3. Reglas PLD de cliente PM; si alguna cae, se avisa a Cumplimiento y la operación no sigue.
  4. `usp_getRiesgo_clientePM`.

  El representante solo se guarda en la operación (`rep_*`), no como apoderado. Un reintento usa `U` sobre la misma PM.
  - **Hallazgo de calificación:** la calificación promedia los campos de la matriz de cliente PM de la empresa, y un campo sin dato cuenta 0. La matriz de EM003 usa actividad, país, estado y municipio de constitución, y nacionalidad del apoderado. Una PM de AV sin lugar de constitución califica 0.4, redondea a 0 y queda sin nivel de la plantilla. Si Cumplimiento usa campos del perfil transaccional o del apoderado, la PM de AV siempre califica por debajo de lo real. 2026-12-15: se deja como está y queda anotado para Cumplimiento como duda **C11** en [`dudas-negocio.md`](dudas-negocio.md).
  - **3b-2 (implementada 2026-12-16, pendiente de prueba del usuario; guion sección 14):** DB-0014 agrega el permiso 77 "Alta de PM desde AV". Es una entrada de `seg_modulos` sin página e hija de la 76, así que no sale en el menú. Por empresa se reusa `empresa_modulos_servicios` (D2, opción A): si la empresa tiene acceso a la 77, solo los perfiles con la 77 capturan una PM nueva; si no, basta la 76. `config_gral.Puede_alta_pm_av` lo revisa en el paso 2 (sin permiso no salen Registrada/Nueva), en las rutas `/pm/*` y al continuar. Seed local 19 para los tres casos. Sin pantalla: se configura por script ([`DB/README.md`](../../DB/README.md#configuración-por-cliente-sin-pantalla)); la pantalla de administración de permisos queda como deuda técnica DT-001 ([`docs/deuda-tecnica.md`](../deuda-tecnica.md)).
- **3c:** documentos a Google Drive desde 2,410 UMA (D1), con el módulo AV en `cat_modulos`. **Siguiente** (2026-12-16): dónde nos quedamos y prompt para continuar en [`continuar-fase-3c.md`](continuar-fase-3c.md).

Diferencias con lo propuesto abajo, decididas al implementar:
- `razon_social` se amplió a **150**, no a 254: el nombre de la PM se copia a `remesas_out.nombre_remitente` (150) y a variables de 150 en `usp_calificaRiesgo_pm`, `usp_validacion_reglasPLD_OUT_PM` y `usp_inserta_transaccion_relevante_rep_reg`; con el modo estricto, una razón social más larga haría fallar el envío PM, la operación AV y esos SPs. El formato acepta 1-254, así que 150 cumple. Ir a 254 necesita ampliar también esos campos.
- El RFC de 12 se exige solo a la PM **mexicana** (nacionalidad MEX o vacía); la extranjera conserva su ID fiscal.
- En Mantenimiento, naturaleza jurídica, tipo de PM, clave de país del teléfono y nacionalidad son obligatorios al guardar (también al editar una PM existente).
- Las claves de los catálogos se guardan sin ceros a la izquierda, como en DB-0003; el XML las rellena.
- Se mantiene el `'EM003'` fijo del `cod_pm` (cambiarlo alteraría el formato de códigos); `fec_insert` ya no se sobrescribe.

---

## 1. Lo que hay hoy

- **El alta de PM** se hace en Mantenimiento → Persona Moral (`catalogos-persona-moral.js`) con `usp_gestiona_pm_datos_generales`. Después se llenan las secciones (apoderado, accionistas, perfil, cuentas, etc.). La PM queda lista para operar solo cuando alguien pulsa dos botones, en este orden:
  1. **Reglas PLD** (`usp_validacion_reglaPLD_CTE_PM_API`), que llena `status_pld`.
  2. **Calificar** (`usp_getRiesgo_clientePM`), que **exige `status_pld = 2`** y llena `nivel_riesgo`.
- **AV PM** (`actividades-vulnerables-pm.js`, pantalla `blindaje-pm-datos`) solo deja elegir la PM. `operacionAV.personaMoral()` rechaza la PM si está inactiva, si no tiene `nivel_riesgo` o si está bloqueada. También pide una cuenta activa de `vw_pm_datos_bancarios`.
- **El patrón a copiar es el del BC:** `POST /bc/iniciar` → pantallas 9.1-9.3 → listas negras → `req.session.avBCs`. En la pantalla principal se muestra como tarjeta con Ver, Editar y Quitar.
- **En AV de PF** el cliente ya se da de alta dentro del flujo (`usp_busquedaCliente`, `usp_actualizaCliente`). Lo que se propone es lo mismo para PM.

## 2. Datos que faltan (formato contra BD)

| Dato del formato | Hoy | Cambio |
|---|---|---|
| Naturaleza jurídica (1 díg., catálogo) | No existe | Columna nueva en `pm_datos_generales` |
| Tipo de persona moral (2 díg., catálogo) | No existe | Columna nueva |
| Otro tipo de PM (5-100) | No existe | Columna nueva; obligatoria solo si el tipo es "Otro" |
| Clave de país del teléfono (2 letras) | No existe en PM | Columna nueva |
| Razón social de hasta 254 caracteres | `razon_social varchar(100)` | Ampliar a 254 |
| Giro mercantil (7 dígitos) | `cod_actividad`, que ya usa `cat_actividad_economica` con claves SAT de 7 dígitos | Sin cambio en BD; en AV se vuelve obligatorio |
| Representante que hace la operación (nombre, apellidos, fecha nac., RFC 13, CURP 18) | `pm_datos_apoderado_legal`, **uno por PM** (PK `cod_empresa, cod_pm`) | Copia en la operación (ver 3.3), porque el que opera puede no ser el apoderado registrado |
| BC: total de figuras jurídicas antes del BC | No existe | Columna nueva en `av_operacion_bc` |
| Fideicomiso | No existe | **Fuera de alcance**, salvo que negocio decida otra cosa |

**Los catálogos no vienen en el PDF.** Los de naturaleza jurídica y tipo de PM se publican con el instructivo en el portal SPPLD del SAT (art. 9) y hay que conseguirlos antes de cargar los valores.

## 3. Cambios en BD (carpeta `DB/`, siguientes números)

### DB-0010: catálogos SAT de PM
- Insertar en `cat_av_catalogo` los catálogos `NATURALEZA_JURIDICA` y `TIPO_PERSONA_MORAL`. Insertar sus valores en `cat_av_catalogo_item` con vigencia, igual que DB-0003.
- Rollback: borrar esos dos catálogos y sus valores.
- **Depende** de tener el catálogo oficial del SAT.

### DB-0011: columnas nuevas en `pm_datos_generales`
- Columnas nuevas, todas `NULL` para no romper las PM que ya existen, cada una con `COMMENT 'DB-0011 …'`:
  - `naturaleza_juridica_item_id INT NULL`
  - `tipo_pm_item_id INT NULL`
  - `otro_tipo_pm VARCHAR(100) NULL`
  - `telefono_clave_pais CHAR(2) NULL`
  - `origen_alta VARCHAR(10) NULL`: `'MANT'` o `'AV'`, para que Cumplimiento sepa qué PM se dieron de alta desde AV con expediente mínimo.
- `razon_social` pasa de `VARCHAR(100)` a `VARCHAR(254)`.
- **Revisar** las 5 vistas que leen la tabla (`vw_pm_datos_generales`, `vw_riesgos_cliente_pm`, `vw_clientes_bloqueados_pm`, `vw_listado_beneficiarios_by_pm`, `vw_pm_prospectos`) y los parámetros de 100 caracteres de los SPs que reciben la razón social.
- Rollback: quitar las columnas y regresar a 100. Si ya hay razones sociales más largas, el rollback las corta; se avisa en su cabecera.

### DB-0012: `usp_gestiona_pm_datos_generales` con los parámetros nuevos
- **Nuevos parámetros:** naturaleza, tipo, otro tipo, clave de país del teléfono y origen de alta. `prazon_social` pasa a 254.
- **Nuevas validaciones dentro del SP:**
  - el RFC debe tener 12 caracteres;
  - "otro tipo" es obligatorio cuando el tipo es "Otro";
  - el RFC no debe estar duplicado también en la actualización (hoy solo se revisa en el alta).
- Se conserva la cabecera del SP con la línea de historial y la huella `-- DB-0012`.
- **Rollback:** la definición anterior completa del SP.
- **Al mismo tiempo** hay que cambiar a quien lo llama hoy, `addgeneralesProcess`, porque cambia el número de parámetros.
- **Opcional en el mismo script:** que la actualización deje de sobrescribir `fec_insert`, y quitar el `'EM003'` fijo del `cod_pm`. Son defectos que se encontraron en el análisis del alta.

### DB-0013: representante y figuras jurídicas en la operación AV
- **En `av_operacion`**, copia de quien hizo la operación:
  - `rep_nombre`, `rep_apaterno`, `rep_amaterno`, `rep_fec_nacimiento`, `rep_rfc`, `rep_curp`, `rep_resultado_listas`.
  - Son `NULL` en PF.
  - Se guarda una copia porque el aviso reporta a quien operó ese día, aunque después cambie el apoderado del expediente.
- **En `av_operacion_bc`:** `total_fig_juridicas SMALLINT NULL`. El formato lo pide por cada BC, para PF y para PM.
- **Rollback:** quitar las columnas.

> Alternativa a DB-0013: crear una tabla `av_operacion_representante (cod_empresa, folio, …)`. Recomiendo las columnas porque hay un solo representante por operación y así las consultas de `operacionAV.obtener()` quedan igual.

## 4. Cambios en la App

### 4.1 Mantenimiento de PM (lo que ya existe)
- **`add-persona-moral.hbs`:** agregar los combos de naturaleza jurídica y tipo de PM (con valores vigentes vía `catalogosAV.vigentes`), el campo "otro tipo" (visible solo si aplica), la clave de país junto al teléfono, y razón social `maxlength=254`.
- **`addgeneralesProcess` y `GET /edit`:** leer y validar los campos nuevos y pasarlos al SP nuevo.
- **`catalogosBD.Get_pm_datos_generales` / `vw_pm_datos_generales`:** regresar las columnas nuevas.
- **Validación en cliente** (`FormsValidations`): RFC de 12, teléfono de 10-12 dígitos.
- La pantalla de campos obligatorios (`/pld/config-campos-obl-PM`) podría dar de alta los campos nuevos para que la configure cada empresa. Es opcional.

### 4.2 AV PM: "Agregar persona moral" en el flujo (mismo patrón que BC)

**Pantalla `blindaje-pm-datos`:**
- La sección "Persona moral" ofrece dos opciones: **Registrada** (el combo de hoy) o **Nueva**.
- "Nueva" muestra el botón **Agregar persona moral**.
- Al terminar la captura, la PM aparece como tarjeta con Ver detalle, Editar y Quitar, igual que el BC. A diferencia del BC, solo puede haber una.

**Rutas nuevas** en `actividades-vulnerables-pm.js`, con la captura en `req.session.avPMCaptura`, como `avBCCaptura`:

| Ruta | Pantalla | Contenido |
|---|---|---|
| `POST /pm/iniciar` | — | Guarda la pantalla tal como va (`avPaso3`) y abre la captura, nueva o para editar |
| `GET/POST /pm/generales` | PM-1 | Razón social, RFC, fecha de constitución, nacionalidad, giro (`cat_actividad_economica`), naturaleza jurídica, tipo de PM, otro tipo y nombre comercial (si no se captura, se usa la razón social) |
| `GET/POST /pm/domicilio` | PM-2 | Domicilio nacional o extranjero (se reutiliza el partial de domicilio de AV), teléfono con clave de país y correo opcional |
| `GET/POST /pm/representante` | PM-3 | Nombre, apellidos, fecha de nacimiento, RFC, CURP e identificación. Se reutilizan las vistas 9.1-9.3 del BC con otro título |
| `GET/POST /pm/cuenta` | PM-4 | Cuenta origen: banco, número, divisa y país. Solo si se mantiene la regla de que la operación PM lleva cuenta (ver decisión D3) |
| `GET /pm/regresar`, `POST /pm/quitar` | — | Igual que en BC |

**Al cerrar la captura (después de PM-3 o PM-4)** se revisan listas negras con `listas.validaListasNegras` dos veces:
- la PM, con `tipo_persona: "PM"`, `nombrePM` y `rfcPM`;
- el representante, como PF.

Si hay coincidencia, o si no se pudo validar, no se continúa (misma regla C3 que el BC).

**Representante cuando la PM es "Registrada":** la pantalla muestra el apoderado del expediente ya precargado, y el usuario puede confirmarlo o capturar a otra persona. El formato lo pide en todas las operaciones PM, sea la PM nueva o registrada.

**PM registrada a la que le faltan datos SAT** (por ejemplo, sin naturaleza o tipo, como todas las PM de hoy): al elegirla, el flujo pide **solo los campos faltantes**. Al continuar los guarda con `U` en el expediente. Sin esto, ninguna PM actual podría generar un aviso válido.

**En `POST /new-datos`**, solo cuando la PM es nueva y antes de `registrarPreoperacion`:
1. `usp_gestiona_pm_datos_generales('I', …, origen_alta = 'AV')` da de alta la PM y regresa el `cod_pm`. Si el RFC ya existe, se muestra el mensaje y se sugiere elegirla como "Registrada".
2. `usp_gestiona_pm_datos_apoderado_legal` guarda al representante como apoderado.
3. `usp_gestiona_pm_datos_bancarios_v3` guarda la cuenta (si aplica D3).
4. `usp_validacion_reglaPLD_CTE_PM_API` corre las reglas PLD del cliente PM. Si bloquea, la PM queda en `clientes_bloqueados_pm`, se manda el aviso a Cumplimiento y el flujo termina, igual que el botón de Mantenimiento.
5. `usp_getRiesgo_clientePM` califica la PM y llena `nivel_riesgo`. Si el SP regresa algo distinto de `00`, no se continúa.
6. Se sigue el flujo de hoy: `personaMoral()` (que ya pasa), preoperación, reglas PLD de operación (momento 4) y `guardarDetallePreoperacion`.

Además:
- **Si el usuario regresa y vuelve a continuar,** se usa el `cod_pm` guardado en sesión y el SP se llama con `U`, para no duplicar la PM.
- **Estos SPs no corren en una sola transacción** (cada uno hace su propio commit). Si algo falla a la mitad, la PM queda registrada con lo que alcanzó a guardarse, igual que pasa hoy con el cliente PF que se crea en el flujo. Por eso existe `origen_alta = 'AV'`.

**`operacionAV.js`:**
- `validarDatosPM()` acepta una PM de sesión (nueva) además de `cboPM`.
- Funciones nuevas: `validarPMGenerales`, `validarPMContacto` y `armarPM` (equivalente a `armarBC`).
- `guardarDetallePreoperacion` y `confirmar` guardan las columnas `rep_*` (DB-0013).
- `escribeDetallePreoperacion` guarda `total_fig_juridicas` de cada BC.

**BC:** se agrega a la pantalla 9.2 (o 9.1) el campo "¿Cuántas figuras jurídicas hay antes del BC?", numérico y obligatorio, en PF y en PM.

**Confirmación y comprobante** (`blindaje-pm-confirmacion`, `blindaje-comprobante`, `operacionAV.obtener`): mostrar la naturaleza, el tipo, el representante y las figuras jurídicas.

**Remesas PM no cambia:** el combo de envío de remesa PM sigue igual. Solo ve los campos nuevos a través de Mantenimiento.

## 5. Decisiones pendientes (negocio)

Respuestas del usuario (2026-12-14):
- **D3:** la cuenta origen se pide **solo cuando se paga con cuenta** (instrumento transferencia o cheque), en PM nueva y en PM registrada.
- **D4:** el representante **puede ser otra persona**; se precarga el apoderado del expediente y se guarda la copia `rep_*` en la operación.
- **D1 (aprobada 2026-12-14):** la PM se da de alta desde AV con los datos SAT (`origen_alta = 'AV'`); escritura, folio, objeto social y perfil los completa Cumplimiento después. Desde **2,410 UMA** (umbral de identificación) se suben al repositorio de Google Drive la **identificación de quien opera** y un **documento de la PM** (cuál, lo define Cumplimiento). Los documentos se ligan al cliente, no solo a la operación. Sustento: [`instructivo-sat-blindaje-vs-sistema.md`](instructivo-sat-blindaje-vs-sistema.md), sección 8.
- **Dónde se guardan los documentos (2026-12-14):** los clientes de Producción ya usan el repositorio de Google Drive (`ctrl-upload-document`, `document-manager.js`: el archivo sube desde memoria al Drive de cada empresa y la BD guarda las ligas en `documentos_drivehistorico`). AV lo reutiliza: nada se guarda en el disco del Droplet y no hace falta volumen. Faltan un módulo AV en `cat_modulos` (script DB) y que cada empresa configure su carpeta en `modulos_empresa`. Los tipos de documento ya existen (16 identificación, 9 constancia de situación fiscal, 1 acta constitutiva, 3 poderes, 29 declaración de beneficiario).
- **Cambio a DB-0013 (fase 2):** según el instructivo, `total_fig_juridicas` es un dato por aviso, así que va en `av_operacion`, no en `av_operacion_bc`.
- **D2 (aprobada 2026-12-14):** se crea una opción de menú nueva "Alta de PM desde AV" (patrón de DB-0006/0007) y **cada empresa configura** si la exige o si basta con la opción 76 (registrar operación AV PM). Sin el permiso, el usuario solo puede elegir PM registradas.
- **D5 (decidida 2026-12-14):** los fideicomisos quedan **fuera de esta fase**; el alcance sigue siendo PF y PM.

| # | Pregunta | Recomendación |
|---|---|---|
| D1 | ¿Desde AV se puede dar de alta una PM solo con los datos SAT, sin escritura, folio mercantil, objeto social ni perfil transaccional? `usp_getRiesgo_clientePM` califica igual (usa *left join*), pero con menos información. | Sí, con `origen_alta = 'AV'` y un reporte para que Cumplimiento complete el expediente |
| D2 | ¿Cualquier usuario de la sucursal puede dar de alta una PM desde AV, o solo un perfil con permiso? | Una opción de menú o permiso aparte, con el patrón de DB-0006/0007 |
| D3 | ¿La PM nueva tiene que capturar cuenta origen? Hoy la operación PM la exige. | Pedirla solo cuando el instrumento o la forma de pago es transferencia o cheque |
| D4 | ¿El representante que opera debe ser el apoderado registrado, o puede ser otra persona? | Puede ser otra persona; se guarda la copia en la operación |
| D5 | ¿Fideicomisos? | Fuera de esta fase |

## 6. Orden sugerido

1. Conseguir los catálogos SAT y aplicar DB-0010.
2. DB-0011, DB-0012 y el cambio en Mantenimiento PM (4.1). Probar alta y edición.
3. DB-0013 y el campo de figuras jurídicas en BC.
4. Alta de PM en el flujo AV (4.2), completar datos faltantes de PM registradas y representante.
5. Guion de prueba PM actualizado: PM nueva limpia, PM nueva con RFC duplicado, PM nueva en listas, PM bloqueada por reglas, PM registrada sin datos SAT.
