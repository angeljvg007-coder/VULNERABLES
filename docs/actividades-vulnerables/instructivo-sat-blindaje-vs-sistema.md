# Instructivo SAT del aviso de Blindaje contra el sistema (alta de PF y PM)

Fecha: 2026-12-14. Autor: Osiris Quiroz.

Fuentes (en `../Información/`):
- `instructivo_bli.xlsx`: formato del aviso XML **vigente hasta el 31/05/2027**.
- `instructivo_bli2.xlsx`: formato **nuevo, desde el 01/06/2027** (reforma; ver `formato-oficial-anexo9-datos-persona.md`).
- `Servicio Blindaje - Obligaciones.pdf`: obligaciones del SAT para la fracción IX (resumidas en `CLAUDE.md`).

Es un insumo para el desarrollo, no una interpretación legal. Las reglas R1..Rn son las del instructivo.

## 1. Qué cambia entre los dos formatos

| Tema | Hasta 31/05/2027 (`bli`) | Desde 01/06/2027 (`bli2`) |
|---|---|---|
| Personas por aviso | Una o varias `persona_aviso` | **Solo una** |
| Persona moral | Sin naturaleza ni tipo | **Naturaleza jurídica, tipo de PM y "otro tipo"** |
| Beneficiario controlador | Opcional; PF, PM o fideicomiso | **Solo PF** (`bc_persona_fisica`, varios); obligatorio en PM salvo naturaleza distinta de 9; `total_fig_juridicas` **una vez por aviso** |
| Liquidación | Fecha, instrumento, moneda, monto | Además **forma de pago** y **pago por tercero** (SI/NO) |
| Aviso por acumulación | No existe | `acumulacion` SI/NO |
| Alertas | Descripción 1-3000 | Descripción 15-3000; prioridades 1-5 (5 = 24 horas tentativa, sin operaciones) |
| Informe artículo 27 Bis | Campo `exento` | Desaparece |

Las reglas de los datos de la persona (nombre, apellidos, RFC, CURP, domicilio, teléfono) son **iguales** en los dos formatos.

## 2. Persona física (cliente, representante de PM y BC)

| Dato | Regla del instructivo | Sistema hoy (AV PF, `operacionAV.js`) | Conclusión |
|---|---|---|---|
| Nombre | 1-200 | `nombre_cliente` 50 | Cumple |
| Primer apellido | 1-200; si no tiene, `XXXX` | Obligatorio | Permitir vacío y reportar `XXXX`; nunca los dos vacíos |
| Segundo apellido | 1-200; si no tiene, `XXXX` | Opcional | Cumple; el XML pone `XXXX` si está vacío |
| Fecha de nacimiento | AAAAMMDD, edad ≤ 130 | Se captura | Cumple |
| RFC (13, con homoclave) | **Al menos uno** de fecha de nacimiento, RFC o CURP; coherentes con la fecha | **RFC y CURP obligatorios** (`validaAdicionalesDomicilio`) | El sistema es más estricto: un **extranjero sin RFC ni CURP no puede operar**. Proponer: obligatorios para nacionalidad mexicana; para extranjeros, opcionales. Validar que la fecha del RFC y de la CURP coincida con la de nacimiento (hoy no se valida) |
| CURP (18) | Igual que RFC; patrón con H/M | Obligatoria, regex correcta | Ver fila anterior |
| Nacionalidad | Clave de 2 letras, catálogo de país UIF | `cod_pais` de 3 letras | Cumple; el XML usa `cat_paises.cod_iso2`. Falta confirmar que el catálogo UIF de país coincide con ISO |
| Actividad económica | 7 dígitos, catálogo UIF; "No aplica" sin relación de negocios | `cat_actividad_economica` (1,414 claves, existe `1000000 NO APLICA`) | Confirmar que es el catálogo UIF. **Hay una clave de 6 dígitos (`112128`)**: el XML la rellena a 7 o se corrige el catálogo |

## 3. Persona moral

| Dato | Regla | Sistema hoy | Conclusión |
|---|---|---|---|
| Razón social | 1-254 | 150 desde DB-0011 | Cumple para casi todos los casos (ver plan, decisión de 150) |
| Fecha de constitución | Obligatoria **solo si no hay RFC** | Obligatoria en Mantenimiento | Cumple (más estricto, razonable) |
| RFC (12) | Obligatorio **solo si no hay fecha de constitución** | 12 obligatorio en PM mexicana (DB-0012) | Cumple. La PM extranjera puede ir sin RFC porque lleva fecha de constitución |
| Nacionalidad | 2 letras | `cod_nacionalidad` (3), obligatoria | Cumple vía `cod_iso2` |
| Giro mercantil | 7 dígitos, catálogo UIF "giro mercantil, actividad u objeto social" | `cod_actividad` con el mismo catálogo que la PF | Confirmar si la UIF usa un solo catálogo para PF y PM |
| Representante o persona que opera | Mismas reglas que la PF (nombre, apellidos, fecha, RFC 13, CURP 18) | Solo el apoderado del expediente | Fase 3 (D4: puede ser otra persona; copia `rep_*` en la operación) |
| Naturaleza jurídica | 1 dígito, catálogo | DB-0010/0011 | Cumple |
| Tipo de PM | 2 dígitos, catálogo | DB-0010/0011 | Cumple; el XML rellena a 2 dígitos |
| Otro tipo | 5-100, si el tipo es 99 | DB-0012 lo valida | Cumple |

## 4. Domicilio y contacto (PF y PM)

| Dato | Regla | Sistema hoy | Conclusión |
|---|---|---|---|
| Nacional | Colonia, calle, número exterior, interior opcional, CP que exista en SEPOMEX. **No pide estado ni municipio** | Combos SEPOMEX (CP, colonia) | Cumple |
| Extranjero | País, estado, ciudad, colonia (`XXXX` si no hay), calle, número exterior (`SIN NUMERO` si no hay), CP 4-12 | Pide país, estado, ciudad, calle y número; colonia y CP opcionales | Pedir CP (4-12); permitir colonia y número vacíos y reportar `XXXX` / `SIN NUMERO` |
| Caracteres | Solo mayúsculas sin acentos, Ñ, dígitos y `, . : / -` | AV pasa el texto a mayúsculas pero conserva acentos | El armado del XML debe limpiar el texto (no hace falta cambiar la captura) |
| Teléfono | **Clave de país de 2 letras** + número de 10-12 dígitos | PF: `lada` (2-3 dígitos) + teléfono, **exactamente 10 dígitos en total**, sin clave de país. PM: clave de país desde DB-0011 | **Falta en PF**: clave de país y números de 11-12 dígitos (teléfonos extranjeros). Igual en el BC |
| Correo | Opcional (el instructivo dice 5-60 y también 10-100) | PF 50, PM 60 | Cumple |

## 5. Beneficiario controlador

- Formato nuevo: **solo persona física**, varios por aviso.
- **Obligatorio al menos uno si el cliente es PM**, salvo que su naturaleza jurídica **no** sea 9 "Ninguna de las anteriores" (embajadas, entidades públicas, sistema financiero o que coticen en bolsa). Hoy AV PM permite operar **sin BC** (`optBC = 0`): con el formato nuevo, eso solo vale para esas naturalezas.
- En PF: se reporta si se tiene la información. El PDF pide **preguntar** al cliente si conoce al dueño beneficiario y, si no tiene documentación, que lo **declare**. Conviene registrar esa respuesta (sí lo conoce / no lo conoce, declaración).
- `total_fig_juridicas` es **un dato por aviso**, hermano de los `bc_persona_fisica`, no uno por BC. **Cambia la fase 2:** la columna va en `av_operacion`, no en `av_operacion_bc` como decía el plan.
- Nombre, apellidos, fecha, RFC y CURP siguen las reglas de la PF (al menos uno de fecha, RFC o CURP). Nacionalidad opcional.

## 6. Operación y liquidación (para la fase del aviso, no del alta)

- **Una liquidación por cada pago**: hoy `av_operacion` guarda un solo instrumento, moneda y monto. Un servicio pagado en varias partes necesitaría una tabla de liquidaciones.
- La moneda va con la **clave numérica del catálogo UIF** (1-3 dígitos), no con `MXN`; falta un mapeo.
- Placas, REPUVE (8) y VIN (17) obligatorios, como ya está anotado.

## 7. Contra el PDF de obligaciones

- **Umbrales:** el PDF dice identificación **≥ 2,410 UMA**, aviso **≥ 3,210 UMA**, y acumulación de las operaciones de **≥ 2,410 UMA** que en **6 meses** sumen más de **4,815 UMA**. Lo simulado hoy (`dudas-negocio.md`, C1 y C9) es aviso desde **4,815** y una suma de todas las operaciones. **No coincide**: hay que corregir los umbrales simulados (3,210 para aviso) y la regla de acumulación (solo operaciones de 2,410 o más). `cat_av_umbral` sigue vacía, así que el cambio es de datos y de la regla, no de estructura.
- **Informe en ceros:** si en el mes no hubo operaciones avisables, se presenta un informe. El sistema no lo contempla.
- **Copia de la identificación:** el expediente exige copia de la documentación oficial. En AV no se sube ningún documento; Mantenimiento PM sí tiene carga de documentos.
- **Conservación 5 años:** no se debe permitir borrar operaciones AV ni expedientes antes de 5 años; las cancelaciones deben conservar el registro (ya ocurre con la preoperación, d6ed1b4).

## 8. Conclusión para D1 (alta de PM desde AV con expediente mínimo)

- El **aviso** no pide escritura, folio mercantil, objeto social ni perfil transaccional. Con los datos SAT de la sección 3, el representante, el domicilio, el teléfono y el BC (cuando aplica), una PM dada de alta desde AV **sí genera un aviso válido**.
- Pero el **expediente de identificación** (obligatorio desde 2,410 UMA) pide verificar la identidad con documentación oficial y **guardar copia**. Por eso el alta mínima solo es suficiente si se adjuntan los documentos.
- **Recomendación:** D1 = sí, con `origen_alta = 'AV'`, y **exigir la carga de documentos** (identificación del representante y documento de la PM) cuando la operación llegue a 2,410 UMA. Escritura, folio y perfil transaccional los completa Cumplimiento después, con el reporte de PM dadas de alta desde AV.

## 9. Cambios que salen de este análisis

| # | Cambio | Dónde | Cuándo |
|---|---|---|---|
| A1 | `total_fig_juridicas` en `av_operacion` (uno por aviso), no en `av_operacion_bc` | DB-0013 | Fase 2 |
| A2 | BC obligatorio en PM salvo naturaleza ≠ 9 | `operacionAV` (AV PM) | Fase 3 |
| A3 | Clave de país del teléfono y 10-12 dígitos en PF y BC | `clientes`, `av_operacion_bc`, validación AV PF | Fase nueva o junto con la 3 |
| A4 | RFC y CURP: obligatorios solo para mexicanos; validar coherencia con la fecha de nacimiento | `validaAdicionalesDomicilio` | Junto con A3 |
| A5 | Primer apellido opcional (se reporta `XXXX`), nunca los dos vacíos | Captura PF, representante y BC | Junto con A3 |
| A6 | Domicilio extranjero: CP obligatorio (4-12); colonia y número exterior opcionales | Partial de domicilio AV | Junto con A3 |
| A7 | Umbrales: aviso 3,210 UMA; acumulación solo de operaciones ≥ 2,410 en 6 meses > 4,815 | Reglas AV (C1, C9) | Confirmar con Cumplimiento |
| A8 | Carga de documentos de identificación en AV desde 2,410 UMA | AV PF y PM | Con D1 |
| A9 | Pregunta "¿conoce al dueño beneficiario?" y declaración | AV PF y PM | Con A2 |
| A10 | Liquidaciones múltiples, catálogo de moneda UIF, informe en ceros | Fase del aviso | Después |
