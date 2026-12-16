# Formato oficial del aviso de Blindaje (Anexo 9): datos obligatorios por tipo de persona

Fuente: `Información/compilado_formatosofic_24sep26.pdf`. Es la Resolución de la UIF con los formatos oficiales de avisos de Actividades Vulnerables (DOF 30-ago-2013), compilada con la reforma del 24-sep-2026. Blindaje es el art. 17, fracc. IX, de la LFPIORPI, que corresponde al **Anexo 9**.

Revisado el 2026-12-13. Es un insumo para el desarrollo, no una interpretación legal.

## Vigencia de la reforma 2026

- Desde el **1-jun-2027**, todos los avisos se envían con los formatos nuevos, aunque la operación sea anterior.
- Los modificatorios de avisos viejos se aceptan con el formato viejo hasta el **30-jun-2027**. Desde el 1-jul-2027 el formato viejo desaparece.
- Los avisos de los arts. 26 Bis, 26 Bis 1, 26 Bis 2 y 27 de las Reglas tienen otra regla (5.º transitorio): la resolución entra en vigor el 1-dic-2026 y esos avisos usan los formatos nuevos desde el 1-jun-2027.
- Los **catálogos** (naturaleza jurídica, tipo de PM, actividad económica, instrumento monetario, etc.) y el instructivo **no vienen en el PDF**. Se publican en el portal SPPLD del SAT (art. 9). Hay que descargarlos.

## Cómo leer "Obligatorio"

El formato marca casi todo como Obligatorio. Cuando hay alternativas (persona física / moral / fideicomiso, domicilio nacional / extranjero), solo se llena una rama, y dentro de ella todos sus campos son obligatorios, salvo los marcados como Opcional.

## 3.5 Persona objeto del aviso (el cliente)

### Persona física

| Campo | XML | Regla |
|---|---|---|
| Nombre(s) | `nombre` | 1-200 |
| Primer apellido | `apellido_paterno` | 1-200 |
| Segundo apellido | `apellido_materno` | 1-200, obligatorio |
| Fecha de nacimiento | `fecha_nacimiento` | AAAAMMDD |
| RFC | `rfc` | 13, con homoclave |
| CURP | `curp` | 18 |
| País de nacionalidad | `pais_nacionalidad` | 2 letras (ISO) |
| Actividad económica u ocupación | `actividad_economica` | 7 dígitos, catálogo SAT |

### Persona moral

| Campo | XML | Regla |
|---|---|---|
| Denominación o razón social | `denominacion_razon` | 1-254 |
| Fecha de constitución | `fecha_constitucion` | AAAAMMDD |
| RFC | `rfc` | 12 |
| País de nacionalidad | `pais_nacionalidad` | 2 letras |
| Giro mercantil u objeto social | `giro_mercantil` | 7 dígitos, catálogo SAT |
| **Representante o apoderado** (quien hace la operación a nombre de la PM) | `representante_apoderado` | nombre, apellido paterno, apellido materno, fecha de nacimiento, RFC 13, CURP 18 |
| **Naturaleza jurídica** | `naturaleza_juridica` | 1 dígito, catálogo |
| **Tipo de persona moral** | `tipo_pesona_moral` (así está escrito en el formato) | 2 dígitos, catálogo |
| **Otro tipo de persona moral** | `otro_pm` | 5-100, se entiende que solo cuando el tipo es "otro" |

### Fideicomiso

| Campo | XML | Regla |
|---|---|---|
| Razón social del fiduciario | `denominacion_razon` | 1-254 |
| RFC del fideicomiso | `rfc` | 12 |
| Número o identificador del fideicomiso | `identificador_fideicomiso` | 1-40 |
| Apoderado o delegado fiduciario | `apoderado_delegado` | nombre, apellidos, fecha de nacimiento, RFC 13, CURP 18 |

### Domicilio (para cualquier tipo de persona)

- **Nacional:** colonia (1-50), calle (1-100), número exterior (1-56), número interior (opcional) y CP (5). No pide estado ni municipio.
- **Extranjero:** país (2), estado o provincia, ciudad, colonia, calle, número exterior, número interior (opcional) y CP (4-12).

### Contacto

- Clave de país del teléfono (2 letras) y número (10-12 dígitos, con clave de región). Ambos obligatorios.
- Correo electrónico: opcional.

## 3.6 Beneficiario controlador

- El formato **solo admite persona física** (`bc_persona_fisica`): nombre, apellido paterno, apellido materno, fecha de nacimiento, RFC 13 y CURP 18, todos obligatorios. La nacionalidad es opcional.
- **`total_fig_juridicas`** es obligatorio: cuántas figuras jurídicas hay antes del beneficiario controlador (1-4 dígitos). Es clave para PM, porque el BC está detrás de la sociedad (y de las sociedades socias, si las hay).

## 3.7 Operación (blindaje)

- Fecha de la operación, CP de la sucursal y tipo de operación.
- **Vehículo:** marca, modelo, año, VIN (17), REPUVE (8), placas (1-12, **obligatorias**), estado del vehículo y nivel de blindaje.
- **Inmueble:** tipo de inmueble, CP de la ubicación, parte blindada y nivel de blindaje.
- **Liquidación:** fecha de pago, instrumento monetario, moneda, monto (14 enteros y 2 decimales), forma de pago y si pagó un tercero (SI/NO).
- **3.8:** aviso por acumulación (SI/NO).
- **Nivel del aviso:** referencia, modificatorio (folio y descripción), prioridad y alertas (tipo y descripción de 15-3000 caracteres).

## Contra lo que ya guarda el sistema (BD local, 2026-12-13)

| Dato del formato | Dónde está hoy | Estado |
|---|---|---|
| PF: nombre, apellidos, fecha nac., RFC, CURP, nacionalidad, actividad | `clientes` (`rfc`, `curp`, `fecha_nacimiento`, `nacionalidad`, `actividadEconomica`) | Existe. Falta confirmar que la actividad use el catálogo SAT de 7 dígitos y que el RFC y la CURP se exijan |
| PM: razón social, fecha constitución, RFC, nacionalidad, giro | `pm_datos_generales` (`razon_social`, `fecha_constitucion`, `rfc`, `cod_nacionalidad`, `cod_actividad`) | Existe. Falta mapear `cod_actividad` al catálogo SAT |
| PM: naturaleza jurídica, tipo de PM, otro tipo | — | **Falta.** Hay una columna `tipo` (tipo de constitución) que habría que revisar si se puede mapear |
| PM: representante que hace la operación | `pm_datos_apoderado_legal` (nombre, apellidos, `fecha_nacimiento`, `rfc`, `curp`) | Existe en el expediente. **Falta** registrar en `av_operacion` cuál apoderado hizo cada operación |
| Fideicomiso | — | **No existe** en el sistema |
| Domicilio nacional y extranjero | `clientes` / `pm_datos_generales` | Existe |
| Clave de país del teléfono | `clientes.lada`; en PM solo hay `telefono` | **Falta** en PM. Revisar si `lada` es la clave de país |
| BC persona física | `av_operacion_bc` | Existe |
| BC: total de figuras jurídicas | — | **Falta** en `av_operacion_bc` (o en `av_operacion`) |
| Operación de vehículo e inmueble, liquidación, pago por tercero | `av_operacion` (`veh_*`, `inm_*`, `instrumento_item_id`, `forma_pago_item_id`, `pago_tercero`, `nivel_blindaje_item_id`) | Existe. Las placas deben ser obligatorias |
| Aviso por acumulación, prioridad, alertas | — | Es del armado del aviso (XML), no de la captura. Queda pendiente para la fase del aviso |

## Dudas para negocio

1. ¿Cómo se reporta a alguien sin segundo apellido, o a un extranjero sin RFC o CURP, si el formato los marca como obligatorios? Lo dirá el instructivo del SAT.
2. ¿Se atenderán fideicomisos? El alcance actual dice PF y PM.
3. En PM, ¿el "representante que realiza la operación" siempre es un apoderado registrado en el expediente, o se puede capturar al operar?
