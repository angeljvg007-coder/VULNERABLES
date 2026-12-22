# Observaciones del 18-dic-2026 (Blindaje y Vehículos, PF y PM) contra el instructivo del SAT

- **Autor:** Osiris Quiroz
- **Fecha:** 2026-12-21
- **Estado:** hechos los cuatro cambios que no esperan respuesta (sección 6); falta la prueba manual en la App. Sin cambios de BD. La columna "Sistema hoy" describe el sistema **antes** de esos cambios.

Fuentes (en `../Información/`, fuera del repo):
- `OBSERVACIONES_BLINDAJE_VEHICULOS_18DIC26.pptx`: 24 láminas; la 1 es la portada, y la 23 y la 24 están vacías.
- `instructivo_bli.xlsx`: aviso de Blindaje (IX) vigente hasta el 31/05/2027.
- `instructivo_bli2.xlsx`: aviso de Blindaje desde el 01/06/2027.
- `VIII-VEHICULOS/MATRIZ_VEHICULOS_OCT26.xlsx`: instructivo del aviso de Vehículos (VIII).

El instructivo define qué se **reporta en el aviso**. No cubre lo que se pide por el expediente, el riesgo o el diseño de la pantalla. Es un insumo para el desarrollo, no una interpretación legal. Las dudas N y C están en [`dudas-negocio.md`](dudas-negocio.md).

## 1. No coinciden con el instructivo

| Lám. | Observación | Qué dice el instructivo | Sistema hoy | Duda |
|---|---|---|---|---|
| 4 | Si se captura RFC no se pone CURP y viceversa | Fecha de nacimiento, RFC y CURP: al menos uno, y se pueden dar los tres (VC35114R3, VC35115R1, VC35116R1). La misma lámina cita esa regla y pide registrar ambos si el cliente los da | Exige RFC y CURP | C18 |
| 6 | Giro mercantil de la PM no obligatorio y con el catálogo de actividad económica | `<giro_mercantil>` es obligatorio en PM y usa el catálogo de giro mercantil (VC35125R2). Actividad económica es de la PF (VC35118R2). Sin relación de negocios se reporta "No Aplica" | Obligatorio, con el catálogo de giro (DB-0016) | C19 |
| 10 | VIN opcional si hay REPUVE o placas (captura de Blindaje) | El texto citado es de **Vehículos** (VC371414R1 de la matriz VIII). En Blindaje, el VIN es obligatorio si el año es mayor a 1990; REPUVE y placas, si se conocen (VC371414R1 a VC371416R1 de `bli`) | VIN siempre; REPUVE y placas solo en usados | N12 |
| 16 | Fecha de nacimiento, RFC y CURP del representante, todos obligatorios | Al menos uno (VC351264R3, VC351265R1, VC351266R1). Pedir los tres es más estricto y frenaría a un extranjero sin RFC ni CURP | Al menos uno, coherentes entre sí | C18 |

## 2. Coinciden

| Lám. | Observación | Qué dice el instructivo | Sistema hoy |
|---|---|---|---|
| 3 | "¿El pago lo realizó un tercero?" a partir de junio | No está en `bli` ni en la matriz VIII; entra con `bli2`. En Blindaje, **forma de pago** también es solo de `bli2`; en Vehículos ya aplica | Pide ambos siempre |
| 4 | RFC y CURP opcionales en PF | Basta la fecha de nacimiento, que ya se captura | Exige ambos |
| 5 | Naturaleza jurídica, tipo de PM y otro tipo a partir de junio | Entran con `bli2`. La lámina dice "hasta el 1 de junio 2027"; se entiende "a partir de" (N17) | Los pide siempre |
| 8 | BC: solo país de nacimiento y nacionalidad obligatorios | Nacionalidad opcional; el país de nacimiento y el domicilio del BC no se reportan. Basta uno de fecha, RFC o CURP | Exige todo |
| 9, 19 | Contacto del BC no obligatorio (la 19 solo menciona el correo) | El teléfono y el correo del BC no se reportan | Exige lada, teléfono y correo |
| 11 | Correo de la PF no obligatorio | Opcional | Lo exige |
| 13 | RFC con longitud y formato | PM 12, PF 13, con homoclave | Ya se valida al continuar |
| 21, 22 | Vehículos: al menos uno de VIN, REPUVE o placas (el título "Beneficiario controlador" es un error de la lámina) | Igual (VC371414R1 a VC371416R1 de la matriz VIII) | Más estricto por decisión Q4: VIN siempre; REPUVE y placas salvo la casilla "aún no tiene placas ni REPUVE" |

## 3. Coinciden en parte

| Lám. | Observación | Qué dice el instructivo | Sistema hoy | Duda |
|---|---|---|---|---|
| 7 | En PM, siempre "Sí" en beneficiario controlador | `bli`: BC opcional. `bli2`: obligatorio, salvo naturaleza jurídica distinta de 9 | Aplica ya la regla de `bli2` | C20 |
| 14 | Teléfono de la PM a 10 posiciones | De 10 a 12 dígitos | De 10 a 12 para cualquier país | N18 |
| 17 | Identificación del BC: todos los campos obligatorios | Nombre y apellidos obligatorios (`XXXX` si no tiene uno). El tipo y número de identificación no se reportan | Todos obligatorios menos el apellido materno | C18 |

## 4. No dependen del instructivo

| Lám. | Observación | Comentario | Duda |
|---|---|---|---|
| 2 | Umbrales sin impuestos; aviso con impuestos; monto más ISAN | La lámina transcribe un texto del Reglamento (sin citar el artículo). **Contradice** lo simulado en C1, N2 y Q6, que comparan el total con IVA. La regla de umbrales aún no está programada. El ISAN no existe en el sistema | C21, N19 |
| 6 | Origen de los recursos no obligatorio | No se reporta, pero es un factor de la matriz de riesgo (PF y PM) | C19 |
| 12 | Mostrar listas PEP y "LPV" sin coincidencia | Hoy se muestra un solo resultado de listas negras | C22 |
| 15 | Eliminar la cuenta origen de la PM | No se reporta, pero la pide el documento de Negocio (pág. 85) | N11 |
| 20 | Validar al BC en listas y mostrar el resultado | El paso existe. En el servidor de revisión las listas están **simuladas**, así que todos salen "sin coincidencia" | N13 |
| 13, 16, 17, 19 | Secciones más grandes y con color | Diseño | |
| 17 | Regresar a la pantalla anterior en lugar de cancelar | Ya existe el enlace "Regresar a la operación sin cambios", poco visible | |
| 18 | Solo la captura de una CURP rechazada | El rechazo es correcto: la segunda letra debe ser vocal o X, y era H | |

## 5. Faltante que las observaciones no señalan

El instructivo exige que la fecha de nacimiento, el RFC y la CURP sean coherentes entre sí (VC35114R4, VC35115R2, VC35116R2). El sistema lo valida en el representante, pero **no en el cliente PF ni en el BC**. La lámina 4 muestra el caso: fecha de nacimiento 09/01/1990 con un RFC de 790703. Ya estaba anotado como A4 en [`instructivo-sat-blindaje-vs-sistema.md`](instructivo-sat-blindaje-vs-sistema.md).

## 6. Cambios posibles

**Hechos el 2026-12-21** (los respalda el instructivo; valen para PF y PM):
1. **Correo opcional** en PF y BC; si se captura, debe ser válido. Si se deja vacío, el cliente conserva el que ya tenía en su expediente.
2. **Domicilio y teléfono del BC opcionales.** Si se captura algún dato del domicilio, hay que completarlo; si se captura lada o teléfono, deben sumar 10 dígitos. Sin datos, se muestra "No capturado" en el detalle, la confirmación y el comprobante, y se guarda NULL en `av_operacion_bc`.
3. **Fecha de nacimiento, RFC y CURP deben coincidir** en PF y BC, como ya ocurría en el representante. El mensaje dice la fecha de cada dato: "Las fechas no coinciden: fecha de nacimiento 09/01/1990, RFC 03/07/79, CURP 09/01/90." No se comparan las 4 letras iniciales ni el sexo (decisión del 2026-12-21). Un RFC genérico (`XAXX010101000`, `XEXX010101000`) no pasa esta validación.
4. **Diseño:** títulos de sección más grandes y con fondo verde en la captura de AV, y botón "Regresar a la operación sin cambios" en las pantallas del BC y de la PM nueva. "Cancelar operación" se conserva.

Probado con un script contra la BD local (solo lectura) y con las pantallas dibujadas con datos ficticios. Falta probar en la App el recorrido completo, incluido el guardado.

**Después de la respuesta:** RFC y CURP (C18), giro y origen de recursos (C19), BC en PM (C20), umbrales (C21), listas (C22), REPUVE y placas en Blindaje (N12), cuenta origen (N11), campos por fecha (N17), teléfono (N18) e ISAN (N19).
