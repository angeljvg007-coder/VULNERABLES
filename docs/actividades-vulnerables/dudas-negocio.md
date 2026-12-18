# Dudas pendientes con Negocio y Cumplimiento: Actividades Vulnerables (Blindaje)

- **Autor:** Osiris Quiroz
- **Creado:** 2026-11-27
- **Uso:** lista única de lo que falta que nos respondan. Al llevarla a una reunión, se anotan aquí las respuestas. Después, cada respuesta se pasa como decisión fechada a la sección 9 de [`alcance.md`](alcance.md) y la duda se mueve a "Resueltas".

Estados: **Abierta**: nadie ha respondido. **Simulado**: avanzamos con un valor inventado que hay que confirmar. **Por validar**: el documento oficial parece responderla; solo hay que confirmar.

## Para Negocio

| # | Tema | Duda | Qué hicimos mientras | Estado |
|---|------|------|----------------------|--------|
| N1 | Forma de pago | El documento no trae los valores vigentes **hasta el 31/05/2027**. ¿Cuál es la lista real? | Se simularon 3: 1 Contado, 2 Parcialidades, 3 Crédito. Desde el 01/06/2027 aplican los 5 del documento. | Simulado |
| N2 | Monto e IVA | ¿El monto capturado es **antes de IVA** (total = monto × 1.16) o ya **incluye IVA**? | Mockups: total = monto + IVA. Contra los umbrales se compara el **total con IVA** (2026-12-10, ver C1). | Simulado |
| N6 | Cliente | Si el cliente ya existe, ¿se busca y se precargan sus datos, como en Remesas? ¿Y lo mismo para el beneficiario controlador? ¿El BC debe darse de alta como cliente? | Cliente: igual que Remesas. BC (2026-12-04): "Buscar cliente" precarga sus datos si ya es cliente, **sin darlo de alta**; se guarda solo en `av_operacion_bc`. 2026-12-15: si no es cliente, precarga su captura más reciente como BC de una operación registrada. | Simulado |
| N11 | Cuenta origen PM | El documento (pág. 85) pide en AV PM la **cuenta origen** de la persona moral, igual que el envío de remesa PM. ¿Aplica a blindaje, donde ya se pide la forma de pago? ¿Es obligatoria si la PM paga en efectivo? | Se pide, como el documento, elegida de las cuentas registradas de la PM. | Abierta |

## Para Cumplimiento

| # | Tema | Duda | Qué hicimos mientras | Estado |
|---|------|------|----------------------|--------|
| C1 | Umbrales | ¿Cuáles son los umbrales de identificación y de aviso en UMA para blindaje (reforma LFPIORPI 2025)? ¿Se compara el monto capturado o el total con IVA? | 2026-12-10: se simulan los valores del texto de la ley previo a la reforma: **identificación desde 2,410 UMA y aviso desde 4,815 UMA**. Se compara el **total con IVA**. Si se rebasa el umbral de aviso, la operación **no se detiene**: se registra, queda marcada como avisable y se alerta a Cumplimiento. Hay que confirmar si la reforma 2025 cambió los valores; el documento oficial (págs. 61-62) no los trae. | Simulado |
| C11 | Riesgo de la PM dada de alta desde AV (nueva, 2026-12-15) | La calificación de la PM (`usp_getRiesgo_clientePM`) promedia los campos de la matriz de cliente PM de la empresa, y **un campo sin dato califica 0**. El alta desde AV (fase 3b) solo exige los datos del SAT; el lugar de constitución es opcional, no se registra apoderado y no se captura perfil transaccional. Por eso esa PM puede quedar **por debajo de su riesgo real**. Ejemplo: la matriz local de EM003 (actividad, país, estado y municipio de constitución, nacionalidad del apoderado), sin lugar de constitución, da 0.4, que redondea a 0, y 0 no es ningún nivel de la plantilla. ¿Se exigen en AV los campos que califica la matriz de cada empresa, Cumplimiento completa el expediente y recalifica, o se acepta así? Además, si la empresa no tiene cargados los catálogos de riesgo PM, el SP falla con "Division by 0" (lo mismo pasa en Mantenimiento PM). | Se deja como está: la PM se registra y se califica con lo capturado. Si la calificación falla, la PM queda registrada sin nivel y el cajero ve un aviso para Cumplimiento. En local, el seed 18 carga los catálogos de riesgo PM de EM003 en nivel 1. | Pendiente |

## Por validar (el documento oficial parece responderlas)

_Ninguna por ahora (V1–V4 confirmadas el 2026-12-11)._

## Resueltas

| # | Duda | Respuesta | Fecha |
|---|------|-----------|-------|
| P2 | Tipo de operación fr. VIII: pág. 31 o pág. 51 | Pág. 51 (801–803 sin cambio; entra 804 el 01/06/2027) | 2026-11-27 |
| P3 | "9 No aplica" en nivel de blindaje | Solo en Vehículos marítimos y aéreos; en Blindaje no sale | 2026-11-27. **Ajustada 2026-12-17:** en la VIII sale en los tres tipos (terrestre, marítimo, aéreo); ver vehiculos-viii-vs-sistema.md Q2 |
| P4 | Riesgos al entrar una versión nueva de catálogo | Se copia el nivel cuando la clave es la misma; lo nuevo queda "Por configurar" (ver C6) | 2026-11-27 |
| C2 | ¿AV usa los momentos de validación del envío de remesas o momentos propios? | Momentos propios para AV, con su catálogo de reglas aparte (ver C8 para cuáles) | 2026-12-10 |
| C8 | ¿Qué reglas PLD aplican a AV? | Se quedan: listas negras, listas internas, cliente de alto riesgo y país de nacimiento de alto riesgo (PF y PM), y nacionalidad de alto riesgo (PF). Fuera: límites por contrato, acumulados mensuales, número de operaciones, dispersión (municipios, estados, beneficiarios, países) y país origen/destino. Nuevas: umbral de identificación, umbral de aviso, límite de efectivo (art. 32, 3,210 UMA, simulado) y pago por un tercero como alerta (simulado, depende de N4). | 2026-12-10 |
| C3 | Si el beneficiario controlador aparece en listas, ¿qué se bloquea? | Se **retiene la operación** y se guarda la alerta con los datos del BC y el resultado de listas; Cumplimiento la revisa en la bandeja de retenidas (C7). El cliente no se bloquea y el cajero ya no puede quitar al BC para seguir. | 2026-12-10 |
| C7 | ¿Cómo revisa y libera Cumplimiento una operación AV retenida? | En la pantalla existente **PLD → Bloqueos de envíos**, distinguiendo AV por tipo de servicio. Al liberarla, **el cajero la retoma** desde la consulta de AV ("Liberada, por confirmar") y confirma con el cliente. Si Cumplimiento la rechaza, queda cancelada. La consulta de AV muestra también las retenidas. | 2026-12-10 |
| C5 | ¿Quién administra lo de PLD en AV? | El **oficial de cumplimiento** administra todo lo de PLD (reglas, umbrales, listas, catálogos de riesgo, revisión de retenidas, avisos); el **administrador** solo usuarios y configuración técnica. Falta contrastarlo con los perfiles existentes al aplicarlo. | 2026-12-10 |
| C4 | ¿AV usa los valores de origen de recursos del envío de remesas o un catálogo propio? | Los de remesas (es un dato del cliente y ya tiene su matriz de riesgo). Si el aviso al SAT de blindaje pide un catálogo oficial, se agrega con vigencias al hacer el aviso. | 2026-12-10 |
| C6 | ¿Quién configura el riesgo de los valores nuevos de un catálogo y con qué plazo? | El **oficial de cumplimiento**, antes de la fecha de entrada. El sistema le avisa **30 días antes** de los valores "Por configurar". Si llega la fecha sin configurar, se califican con **riesgo alto** hasta que se configuren. | 2026-12-10 |
| C9 | Acumulado para el aviso: ¿qué operaciones se suman y en qué periodo? (nueva, 2026-12-10) | Solo operaciones AV confirmadas del mismo cliente en la misma actividad, sin remesas; últimos **6 meses** móviles desde la operación nueva; total con IVA. La operación con la que la suma rebasa el umbral de aviso se marca avisable, sin detenerse. Confirmar el periodo contra el texto vigente de la ley. | 2026-12-11 |
| C10 | En AV PM las reglas corren todas juntas al elegir la PM y nada al confirmar. ¿Deben correr por momento? (nueva, 2026-12-11) | Sí: AV PM usa los mismos tres momentos propios de AV que PF (C2). Umbrales, acumulado y efectivo corren al **confirmar** (PF y PM); listas negras, listas internas y riesgo de la persona al **identificar**. El envío de remesa PM no cambia. | 2026-12-11 |
| N3 | Divisa: ¿qué monedas se permiten y cómo se convierten? | Solo **MXN y USD**; USD se convierte con el tipo de cambio de la empresa (`tc_empresa`). Otra moneda requeriría su tipo de cambio y se habilitaría después. | 2026-12-11 |
| N4 | "¿El pago lo realizó un tercero?" aparece dos veces; si es "Sí", ¿qué se pide? | Un solo campo Sí/No (el segundo es duplicado del diseño). Si es "Sí": tipo de persona, nombre o razón social, apellidos, fecha de nacimiento o constitución y RFC del tercero; se valida en listas negras (con coincidencia se retiene la operación, como C3) y activa la alerta de pago por un tercero (C8), que no detiene. El tercero no se da de alta como cliente; se guarda con la operación. | 2026-12-11 |
| N5 | ¿Todos los campos del vehículo son obligatorios, incluidos REPUVE y placas en vehículo nuevo? | **Todos obligatorios**, también placas y REPUVE en vehículos nuevos (como ya está). | 2026-12-11 |
| N7 | ¿Se ocultan la expedición, el país de emisión y las 3 casillas de declaración del partial de identificación? | Se **conservan** expedición, vencimiento y país de emisión. Las 3 casillas son las preguntas de seguridad del pago de remesa y AV ya no las muestra; no hay texto que ajustar. | 2026-12-11 |
| N8 | ¿El combo de actividad muestra las 17 fracciones o solo las asignadas a la empresa? | **Solo las asignadas a la empresa** (cambio sobre la primera respuesta "las 17", mismo día). Si tiene una sola, se preselecciona y se bloquea. Requiere tabla empresa-actividad (script en `DB/` con rollback), pantalla de configuración (sección en el catálogo de empresas), filtrar el combo y revalidar al confirmar; las empresas que ya entran a AV quedan con la fracción IX. | 2026-12-11 |
| N9 | ¿Se aprueba la confirmación v2 (resumen + modal corto) en lugar del mensaje del documento (pág. 36)? | Sí, **v2**, como ya está: resumen, casilla de declaración del cajero y modal "¿Registrar la operación?". | 2026-12-11 |
| N10 | ¿Qué lleva el comprobante final y en qué formato? | El contenido actual (folio, cliente o PM, BC, operación, vehículo, firmas) más los **datos del tercero** si pagó un tercero (N4). **Sin nada de PLD** (alertas, avisable, listas): no se le avisa al cliente. Formato: impresión del navegador (permite guardar como PDF); PDF del sistema o correo, solo si Negocio lo pide. | 2026-12-11 |
| V1 | ¿Flujos PF y PM separados o un solo flujo? | Confirmado: PF y PM son aplicaciones separadas; no hay combo de tipo de persona. | 2026-12-11 |
| V2 | ¿Qué es el campo "Tipo de operación"? | Confirmado: En Blindaje equivale al tipo de bien: 901 vehículo, 902 inmueble. | 2026-12-11 |
| V3 | ¿Qué datos se piden si el bien es un inmueble? | Confirmado: Tipo de inmueble, CP (SEPOMEX), parte del inmueble y nivel de blindaje (pág. 26). | 2026-12-11 |
| V4 | ¿Qué datos se piden al cliente PM? | Confirmado: Portal PM con su propio flujo de cotización y confirmación. | 2026-12-11 |
