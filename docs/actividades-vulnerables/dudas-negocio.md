# Dudas pendientes con Negocio y Cumplimiento: Actividades Vulnerables (Blindaje)

- **Autor:** Osiris Quiroz
- **Creado:** 2026-11-27
- **Uso:** lista única de lo que falta que nos respondan. Al llevarla a una reunión, se anotan aquí las respuestas. Después, cada respuesta se pasa como decisión fechada a la sección 9 de [`alcance.md`](alcance.md) y la duda se mueve a "Resueltas".

Estados: **Abierta**: nadie ha respondido. **Simulado**: avanzamos con un valor inventado que hay que confirmar. **Por validar**: el documento oficial parece responderla; solo hay que confirmar.

## Para Negocio

| # | Tema | Duda | Qué hicimos mientras | Estado |
|---|------|------|----------------------|--------|
| N1 | Forma de pago | El documento no trae los valores vigentes **hasta el 31/05/2027**. ¿Cuál es la lista real? | Se simularon 3: 1 Contado, 2 Parcialidades, 3 Crédito. Desde el 01/06/2027 aplican los 5 del documento. | Simulado |
| N2 | Monto e IVA | ¿El monto capturado es **antes de IVA** (total = monto × 1.16) o ya **incluye IVA**? | Mockups: total = monto + IVA. | Abierta |
| N3 | Divisa | Si se elige una moneda distinta de MXN, ¿cómo se convierte a pesos? Hoy solo existe el tipo de cambio dólar → peso por empresa. ¿Se permite solo USD, o hace falta un tipo de cambio por moneda? | Combo con todas las monedas y MXN preseleccionado. | Abierta |
| N4 | Pago de un tercero | "¿El pago lo realizó un tercero?" aparece **dos veces** en el diseño. ¿El segundo es otro dato? Y si es "Sí", ¿qué datos del tercero se piden? | Un solo campo Sí/No. | Abierta |
| N5 | Vehículo | ¿Todos los campos del vehículo son siempre obligatorios? En especial el n.º de REPUVE y las placas cuando el vehículo es nuevo. | Todos obligatorios. | Abierta |
| N6 | Cliente | Si el cliente ya existe, ¿se busca y se precargan sus datos, como en Remesas? ¿Y lo mismo para el beneficiario controlador? ¿El BC debe darse de alta como cliente? | Cliente: igual que Remesas. BC (2026-12-04): "Buscar cliente" precarga sus datos si ya es cliente, **sin darlo de alta**; se guarda solo en `av_operacion_bc`. | Simulado |
| N7 | Identificación | ¿Se ocultan la expedición, el país de emisión y las 3 casillas de declaración del partial actual, o se conservan? | Se conservan. | Abierta |
| N8 | Actividad | ¿El combo de actividad muestra las 17 fracciones o solo las asignadas a la empresa? | Las 17, con IX preseleccionada. | Abierta |
| N9 | Confirmación | El documento (pág. 36) conserva el mensaje actual; nosotros proponemos la **v2** (resumen + modal corto). ¿Se aprueba? | Mockups con la v2. | Abierta |
| N10 | Comprobante | ¿Qué lleva el comprobante final (fase 9) y en qué formato se entrega? | Sin definir. | Abierta |
| N11 | Cuenta origen PM | El documento (pág. 85) pide en AV PM la **cuenta origen** de la persona moral, igual que el envío de remesa PM. ¿Aplica a blindaje, donde ya se pide la forma de pago? ¿Es obligatoria si la PM paga en efectivo? | Se pide, como el documento, elegida de las cuentas registradas de la PM. | Abierta |

## Para Cumplimiento

| # | Tema | Duda | Qué hicimos mientras | Estado |
|---|------|------|----------------------|--------|
| C1 | Umbrales | ¿Cuáles son los umbrales de identificación y de aviso en UMA para blindaje (reforma LFPIORPI 2025)? ¿Se compara el monto capturado o el total con IVA? | Tablas `cat_av_uma` y `cat_av_umbral` en el plan; sin valores. | Abierta |
| C2 | Reglas PLD | ¿AV usa los mismos momentos de validación que el envío de remesas (cotización, identificación, envío) o momentos propios para configurar reglas distintas? | Se mapearon a los de envío. | Abierta |
| C3 | Listas negras | Si el **beneficiario controlador** aparece en listas, ¿qué se bloquea? No es cliente, así que el bloqueo de cliente no aplica tal cual. | Sin definir. | Abierta |
| C4 | Origen de recursos | ¿AV usa los mismos valores de origen de recursos que el envío de remesas, o necesita un catálogo propio? | Se usan los de envío. | Abierta |
| C5 | Perfiles | ¿El oficial de cumplimiento administra todo lo de PLD (reglas, umbrales, listas, catálogos de riesgo, alertas, avisos) y el administrador solo usuarios y configuración técnica? | Propuesta, sin confirmar. | Abierta |
| C7 | Operación retenida | Cuando una regla PLD detiene una operación AV, la operación se conserva con status F y su bloqueo 08 en `remesas_out_bloqueadas` (decidido 2026-12-05). ¿Cómo la revisa y libera Cumplimiento? ¿Al liberarla se confirma sola o el cajero la retoma? ¿Debe verse en la consulta de operaciones? | Hoy no hay pantalla para liberarla y la consulta solo muestra operaciones confirmadas o canceladas. | Abierta |
| C8 | Reglas que aplican | Las reglas PLD de envío son de remesas (límite en USD, beneficiarios distintos, municipios, país destino). ¿Cuáles aplican a AV? El SP evalúa todas las activas de la empresa en cada momento, sin distinguir AV de remesa. La regla 43 compara `importe_origen` en la divisa de la operación: en una operación en USD compararía dólares contra un límite en MXN. | Probado solo con la regla 43 en MXN (seed local 12). | Abierta |
| C6 | Riesgos nuevos | Los valores que entran nuevos en un catálogo (por ejemplo "5 Permuta" el 01/06/2027) quedan "Por configurar". ¿Quién los configura y con qué plazo antes de la fecha? | Decidido que lo existente se copia solo (P4). | Abierta |

## Por validar (el documento oficial parece responderlas)

| # | Duda original | Lo que dice el documento | Estado |
|---|---------------|--------------------------|--------|
| V1 | ¿Flujos PF y PM separados o un solo flujo? | PF y PM son aplicaciones separadas; no hay combo de tipo de persona. | Por validar |
| V2 | ¿Qué es el campo "Tipo de operación"? | En Blindaje equivale al tipo de bien: 901 vehículo, 902 inmueble. | Por validar |
| V3 | ¿Qué datos se piden si el bien es un inmueble? | Tipo de inmueble, CP (SEPOMEX), parte del inmueble y nivel de blindaje (pág. 26). | Por validar |
| V4 | ¿Qué datos se piden al cliente PM? | Portal PM con su propio flujo de cotización y confirmación. | Por validar |

## Resueltas

| # | Duda | Respuesta | Fecha |
|---|------|-----------|-------|
| P2 | Tipo de operación fr. VIII: pág. 31 o pág. 51 | Pág. 51 (801–803 sin cambio; entra 804 el 01/06/2027) | 2026-11-27 |
| P3 | "9 No aplica" en nivel de blindaje | Solo en Vehículos marítimos y aéreos; en Blindaje no sale | 2026-11-27 |
| P4 | Riesgos al entrar una versión nueva de catálogo | Se copia el nivel cuando la clave es la misma; lo nuevo queda "Por configurar" (ver C6) | 2026-11-27 |
