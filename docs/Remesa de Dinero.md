# Remesa de Dinero

Nov 12, 2026 · @Osiris

## Contexto y alcance

El envío de remesa de Persona Física (PF) con el proveedor local `LC` se hace en 4 pasos web y termina en un solo SP de alta: `usp_genera_remesa_app` (71 parámetros), que inserta en `remesas_out`. Las validaciones PLD corren antes, sobre una **preoperación** (`status = 'F'`) que `usp_genera_preoperacion_app` escribe en la misma tabla con el folio de operación como `cve_cobro`.

- **Alcance:** flujo PF de `src/routes/remesas-envio.js` (`/remesas/new` → `/new-busqueda` → `/new-confirmacion` → `/new-recibo` → `/comprobante-envio`). La contraparte PM (`routes/remesas-pm/remesas-envio.js`) no se revisó.
- **Fuente:** código del repo y definiciones de rutinas y vistas en la BD local `compliancedb` (Docker, solo lectura). Producción puede diferir.
- **Fuera de alcance:** caja (`aplicaCaja = 0`, desactivada en código), proveedores externos (solo `LC` está registrado).

## Diagrama de secuencia

&#91;embedded content: envío de remesa PF · 5 pasos, 6 participantes\]

Las reglas PLD corren dos veces sobre la preoperación (`status F`, pasos 3 y 4); solo si ambas devuelven `00` se llama a `usp_genera_remesa_app`. Un rechazo regresa al mismo paso con el mensaje de la regla. Las líneas punteadas son respuestas.

## SPs y funciones que participan

En el envío participan 13 SPs llamados desde Node, 34 rutinas anidadas en BD y 6 funciones JS clave. Las listas están en orden de aparición.

### Llamados directamente desde Node

| Paso | Rutina | Llamada desde | Qué hace |
| --- | --- | --- | --- |
| 1 | `usp_recibo_existe` | `catalogosBD.recibo_existe_by_sucursal` | Valida que la sucursal tenga recibo de envío (`E`) configurado |
| 1 | `usp_get_paises_envio_by_empresa` | `/ajx/paises-agente` | Países destino permitidos (excluye GAFI/RFP según parámetros) |
| 1 | `usp_calcula_comision` | `/ajx/comision-envio` → `LocalHandler.Cotizar_envio` | Comisión fija o porcentual por rango + IVA (`parametros_sistema.IVA`) |
| 2 | `usp_validacion_reglasPLD_OUT_V2` | `reglas_pld_in.aplicacion_reglas_pld_out` (momento 6) | Reglas PLD de operación; en este momento aún no existe preoperación |
| 3 | `usp_busquedaCliente` | `/remesas/new-confirmacion` | Busca o da de alta al remitente y su identificación; responde `OK`, `00` (homónimos) o `99` |
| 3, 4 | `usp_genera_preoperacion_app` | `LocalHandler.Registrar_preoperacion` | Inserta `remesas_out` con `status='F'` y `cve_cobro = folio_operacion` |
| 3, 4 | `usp_reglaPLD_5_OUT` | `aplicacion_reglas_pld_out` (regla 5, tipo `E`) | Estado del cliente en `clientes_bloqueados`: `00` liberado, `01` retenido, `02` validar listas |
| 3, 4 | `usp_obtener_credenciales_listasNegras` | `Listas.validaListasNegras` | Credenciales del proveedor de listas negras de la empresa |
| 3, 4 | `usp_bloquea_cliente_pld` | `reglas_pld_in.bloqueo_cliente` | Bloquea al cliente si hay coincidencia en listas |
| 3, 4 | `usp_guarda_movimiento_cliente` | `bitacoras.Registra_MovimientoCliente` | Bitácora de consulta de cumplimiento |
| 3, 4 | `usp_validacion_reglasPLD_OUT_V2` | `aplicacion_reglas_pld_out` (momentos 4 y 5) | Evalúa las reglas tipo `I` sobre la preoperación |
| 4 | **`usp_genera_remesa_app`** | `LocalHandler.Enviar_remesa` | **Alta de la transacción** (`status='R'`) |
| 5 | `usp_recibo_by_sucursal` | `catalogosBD.recibo_by_sucursal` | Plantilla Handlebars del recibo |
| 5 | `usp_getReciboEnvio` | `/remesas/comprobante-envio` | Datos del recibo y control de impresiones |

### Anidadas en BD

| Rutina | Llamada por | Qué hace |
| --- | --- | --- |
| `fn_getdate` | casi todas | Fecha/hora de la empresa |
| `usp_inserta_beneficiario_remitente` | `usp_genera_remesa_app` | Alta del beneficiario en `clientes_beneficiarios` si no existe |
| `usp_actualizaCliente` | `usp_genera_remesa_app` | Actualiza domicilio, teléfono, nacionalidad, actividad y género del cliente |
| `fn_generar_clave_cobro_donde` | `usp_genera_remesa_app` | Clave de cobro con prefijo de `empresa_datosadicionales` |
| `usp_guarda_movimiento_remesa_out` | `usp_genera_remesa_app`, `usp_validacion_reglasPLD_OUT_V2` | Bitácora de la remesa (creación, recibo, calificación, reglas) |
| `usp_inserta_remesa_pago` | `usp_genera_remesa_app` | Solo si `LC` + PF + servicio `02` + destino `MEX`: crea el registro de pago en `remesas_in` |
| `usp_califica_remesa_out` | `usp_genera_remesa_app` | Calificación de riesgo de la operación |
| `usp_cliente_registra_perfil_factor` | `usp_califica_remesa_out` | Perfil transaccional del cliente |
| `usp_asigna_perfil_factor_a_remesa_out` | `usp_califica_remesa_out` | Copia el factor de perfil a la remesa |
| `fn_getFactorPerfilByCliente` | `usp_asigna_perfil_factor_a_remesa_out` | Factor de perfil vigente |
| `fn_getImporteUSD` | `usp_califica_remesa_out` | Convierte a USD con `tc_empresa` |
| `usp_calificaRiesgo` | `usp_califica_remesa_out` | Matriz de riesgo por campo |
| `usp_inserta_calificacion_por_campo` | `usp_calificaRiesgo` | Detalle de calificación |
| `usp_guarda_movimiento_remesa` | `usp_calificaRiesgo` | Bitácora |
| `usp_asignaCalificacion_cliente` | `usp_califica_remesa_out` | Calificación acumulada del cliente |
| `usp_reglaPLD_6/7/9/14/23/31/33/34/35/36/37/41/42/43_OUT_PF`, `usp_reglaPLD_44_IN` | `usp_validacion_reglasPLD_OUT_V2` | Una por regla activa; devuelven `pCode` `00`/`01`/`02` |
| `usp_log_tiempo_sp_v2` | cada `usp_reglaPLD_*` | Tiempo de ejecución por regla |
| `usp_bloquea_remesa_out` | `usp_validacion_reglasPLD_OUT_V2` | Bloquea la preoperación (`status_bloqueo` `08` o `17`) |
| `usp_inserta_compliance_lista_interna_out_trx` | `usp_validacion_reglasPLD_OUT_V2` | Solo regla 36: coincidencia con lista interna |

### Funciones JS clave

| Función | Archivo | Papel |
| --- | --- | --- |
| `generarFolio_operacion` | `lib/catalogosFunctions.js` | Folio de operación: 2 dígitos de empresa + 8 del timestamp + 4 aleatorios |
| `RemesaService.cotizacion / generar_preoperacion / generar_remesa / consultar_datos_adicionales` | `lib/Apis/proveedores/Send.service.js` | Envoltorio de ruta hacia el proveedor |
| `ejecuta_accion_proveedor` | `lib/Apis/proveedores/proveedoresHandler.js` | Despacha la acción al handler (`LC`) |
| `Registrar_preoperacion`, `Enviar_remesa`, `Cotizar_envio`, `campos_adicionales` | `lib/Apis/proveedores/local/LocalHandler.js` | Arman el arreglo de 71 valores y llaman al SP |
| `aplicacion_reglas_pld_out` | `lib/reglas_pld_in.js` | Reglas tipo `E` (regla 5 + listas) y luego `usp_validacion_reglasPLD_OUT_V2` |
| `validaListasNegras` | `lib/Apis/Listas.js` | Consulta externa de listas (qesq, sipread, aclist, fimpe) |

## Tablas que participan

El envío escribe en 22 tablas y lee unas 60 tablas y vistas. La tabla central es `remesas_out` (93 columnas, PK `cod_empresa + cod_transmisor + cod_corresponsal + cve_cobro`, sin llaves foráneas). L = lectura, E = escritura.

### Operación y cliente (escritura)

| Tabla                                                 | Uso                                                   | Escrita por                                                                                                                | Columnas clave                                                                                                                  |
| ----------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `remesas_out`                                         | Preoperación (`F`) y operación (`R`)                  | `usp_genera_preoperacion_app`, `usp_genera_remesa_app`, `usp_califica_remesa_out`, `usp_asigna_perfil_factor_a_remesa_out` | `cve_cobro`, `status`, `status_confirmacion='20'`, `importe_origen`, `importe_destino`, `cod_remitenteAsociado`, `calificacion` |
| `remesas_in`                                          | Registro de pago cuando el destino es nacional `LC`   | `usp_inserta_remesa_pago`                                                                                                  | misma clave que `remesas_out`                                                                                                   |
| `recibos_envios`                                      | Datos impresos del recibo, contador de impresiones    | `usp_genera_remesa_app`, `usp_getReciboEnvio`                                                                              | `clave_envio`, `no_impresiones`, `tipo_recibo='E'`                                                                              |
| `clientes`                                            | Remitente: alta, domicilio, email, RFC, CURP, bloqueo | `usp_busquedaCliente`, `usp_actualizaCliente`, `usp_genera_remesa_app`, `usp_bloquea_cliente_pld`                          | `cod_cliente`, `status`, `bloqueado`                                                                                            |
| `cliente_identificacion`                              | Identificaciones del remitente                        | `usp_busquedaCliente`                                                                                                      | `cod_identificacion`, `num_identificacion`, vigencia                                                                            |
| `clientes_beneficiarios`                              | Beneficiarios por remitente                           | `usp_inserta_beneficiario_remitente`                                                                                       | `cod_cliente`, nombre, parentesco                                                                                               |
| `clientes_calificacion`                               | Calificación acumulada del cliente                    | `usp_asignaCalificacion_cliente`                                                                                           |                                                                                                                                 |
| `clientes_perfil_factor`                              | Perfil transaccional del cliente                      | `usp_cliente_registra_perfil_factor`                                                                                       |                                                                                                                                 |
| `remesas_out_calificacion`, `remesas_in_calificacion` | Detalle de la matriz de riesgo                        | `usp_calificaRiesgo`, `usp_inserta_calificacion_por_campo`                                                                 |                                                                                                                                 |
| `estadistico_total_remesas_envio_by_cliente`          | Total enviado por cliente (se borra y recalcula)      | `usp_genera_remesa_app`                                                                                                    |                                                                                                                                 |
| `estadistico_beneficiarios_by_remitente`              | Beneficiarios por remitente (se borra y recalcula)    | `usp_genera_remesa_app`                                                                                                    |                                                                                                                                 |

### PLD y bitácoras (escritura)

| Tabla | Uso | Escrita por |
| --- | --- | --- |
| `remesas_out_bloqueadas` | Bloqueo de la operación por regla | `usp_bloquea_remesa_out` |
| `clientes_bloqueados` | Bloqueo del cliente por listas negras | `usp_bloquea_cliente_pld` |
| `remesas_out_compliance` | Coincidencia con lista interna (regla 36) | `usp_inserta_compliance_lista_interna_out_trx` |
| `tmp_reglas_out` | Resultado temporal de reglas (se borra al final) | `usp_validacion_reglasPLD_OUT_V2` |
| `DebugLogs` | Traza "bloquea orden" | `usp_validacion_reglasPLD_OUT_V2` |
| `bitacora_movimientos_remesas_out`, `bitacora_movimientos_remesas`, `bitacora_movimientos_cliente` | Bitácoras | `usp_guarda_movimiento_*` |
| `log_tiempo_sp` | Tiempo por regla | `usp_log_tiempo_sp_v2` |
| `bitacora_consulta_envios` | Folio → clave de cobro (solo proveedor externo) | `bd.actualiza_folio_envio` (SQL en Node) |

También escriben las bitácoras de coincidencias de `bitacoras.Registra_CoincidenciaCompliance` y de `Listas.js` al consultar listas externas; no se revisaron a detalle.

### Configuración y catálogos (solo lectura)

| Grupo | Tablas / vistas | Para qué |
| --- | --- | --- |
| Empresa y red | `empresas`, `empresa_remesadores`, `vw_transmisores_permitidos_envio` (`remesadores_paises`), `agentes_relacionados`, `agentes_sucursales`, `empresa_datosadicionales`, `prefijos_folio`, `parametros_empresa`, `parametros_by_empresa`, `parametros_sistema` | Transmisor, corresponsal, sucursal destino, prefijo de clave, IVA |
| Importes | `tc_empresa`, `empresa_comisiones_envio`, `empresa_comisiones_traslado`, `pais_divisa_by_corresponsal`, `cat_divisas` | Tipo de cambio, comisión, comisión trasladada, países y divisas por corresponsal |
| Reglas PLD | `vw_empresas_reglas_pld` (`empresas_reglas_pld` + `cat_reglas_pld`), `vw_reglaspld`, `empresas_reglaspld_parametros`, `cat_momentovalidacion`, `metricas_envio_mensual`, `metricas_envio_detalle_estado_municipio`, `lista_interna_pld`, `cat_tipo_lista_interna`, `paises_empresa_gafi`, `paises_empresa_rfp` | Reglas activas, umbrales, acumulados, listas |
| Riesgo | `plantilla_empresa`, `plantilla_niveles`, `niveles_monto`, `rangos_empresa`, `divisas_empresa`, `paises_empresa`, `estados_empresa`, `municipios_empresa`, `edades_empresa`, `operaciones_empresa`, `productos_empresa`, `propositos_empresa`, `pep_empresa`, `alertamientos_empresa`, `identificaciones_empresa`, `parentesco_empresa`, `actividad_empresa`, perfil transaccional (`empresas_perfil_transaccional_inicial*`, `operaciones_empresa_perfil_transaccional`, `rangos_empresa_perfil_transaccional`) | Matriz de riesgo por campo |
| Catálogos del formulario | `cat_paises`, `cat_estados_spmx`, `cat_asentamientos_spmx`, `cat_genero`, `cat_identificaciones`, `vw_identificaciones_empresa`, `vw_parentesco_empresa`, `vw_origen_recursos_empresa`, `cat_actividad_economica`, `cat_intencion_fondos` | Combos y validación de domicilio |
| Recibo | `plantilla_recibos`, `sucursal_recibos`, `remesador_recibos` | Plantilla del comprobante |

## Valores mínimos del SP de alta (`usp_genera_remesa_app`)

`usp_genera_remesa_app` recibe siempre 71 parámetros posicionales, pero solo 21 necesitan un valor real; el resto acepta `''` o `NULL`. Además, las consultas internas de configuración deben encontrar fila, porque el SP tiene `EXIT HANDLER FOR SQLWARNING`: un `SELECT … INTO` sin resultado (aviso 1329) hace `ROLLBACK` de todo. `usp_genera_preoperacion_app` tiene la misma firma y las mismas reglas, salvo que exige `pcve_cobro` y no escribe recibo ni calificación.

### Parámetros que necesitan valor

| # | Parámetro | Tipo | Mínimo aceptado | Por qué |
| --- | --- | --- | --- | --- |
| 1 | `pcod_empresa` | varchar(5) | Empresa existente | PK y todas las búsquedas |
| 2 | `pcodCliente` | varchar(15) | Cliente existente en `clientes` | Se actualiza el cliente, se califica y se recalculan estadísticos |
| 3 | `pcod_transmisor` | varchar(5) | Código de `empresa_remesadores` | PK |
| 4 | `pcod_corresponsal` | varchar(6) | Agente en `agentes_relacionados` | PK; de él sale `tipo_servicio` (PF) y el nombre de agencia del recibo |
| 5 | `ppais_origen` | varchar(3) | `'MEX'` | NOT NULL (Node lo fija) |
| 6 | `pdivisa_origen` | varchar(3) | `'MXN'` | NOT NULL (Node lo fija) |
| 7 | `pimporte_origen` | decimal(13,2) | > 0 | NOT NULL; base de reglas y calificación |
| 8 | `ptc` | decimal(13,4) | `1` | NOT NULL |
| 9 | `ppais_destino` | varchar(3) | Código de país | NOT NULL; `'MEX'` + `LC` + PF + servicio `02` crea `remesas_in` |
| 10 | `pdivisa_destino` | varchar(3) | `'MXN'` | NOT NULL |
| 11 | `pimporte_destino` | decimal(13,2) | > 0 | NOT NULL; se divide entre `tc_empresa.tc` |
| 12 | `pcod_sucursal` | varchar(10) | Sucursal **destino** del corresponsal | Debe existir en `agentes_sucursales` (nombre de sucursal destino del recibo) |
| 13 | `pnombre_remitente` | varchar(50) | Texto | NOT NULL |
| 31 | `ptipoId_remitente` | int | Id en `vw_identificaciones_empresa` | `SELECT … INTO` del nombre de la identificación |
| 38 | `pnombre_beneficiario` | varchar(150) | `''` | NOT NULL en `remesas_out` y `recibos_envios` (no puede ser `NULL`) |
| 44 | `pid_usuario` | int | Id de usuario | Bitácoras y `cod_empleado_creacion` |
| 48 | `pImporteCobrado` | decimal(15,4) | `0` | NOT NULL en `recibos_envios` |
| 49 | `pIva` | decimal(13,2) | `0` | NOT NULL en `recibos_envios` |
| 51 | `pNombreUsuario` | varchar(150) | Texto | `recibos_envios.nombre_cajero` NOT NULL |
| 52 | `pNombreAgenciaCreacion` | varchar(150) | Texto | `recibos_envios.nombre_agencia_creacion` NOT NULL |
| 53 | `pNombreSucursalCreacion` | varchar(150) | Texto | `recibos_envios.sucursal_creacion` NOT NULL |

### Parámetros con valor por omisión o condicionados

| # | Parámetro | Si va vacío |
| --- | --- | --- |
| 17 | `ppais_domicilio_remitente` | Con `'MEX'`, los parámetros 18 `pcod_estado`, 19 `pcod_municipio`, 20 `pcod_asentamiento` y 22 `pcp` deben existir juntos en `cat_asentamientos_spmx`; con otro valor se usa el texto libre de 23–25 |
| 56 | `pTipobeneficiario` | Cualquier valor distinto de `'PM'` se trata como PF |
| 63 | `ptipoServicio` | `''` → `'02'`; en PF se sobrescribe con `agentes_relacionados.tipo_servicio`; en PM se fuerza `'03'` |
| 64 | `pcve_cobro` | `''` → el SP genera la clave (prefijo de `empresa_datosadicionales`, de `prefijos_folio` o `cod_empresa` + día del año + 7 aleatorios). Si se envía, se usa tal cual y no puede repetirse (PK) |
| 66 | `pcod_proveedor` | Solo `'LC'` activa el alta en `remesas_in` |

Todos los demás (14–16, 18–30, 32–37, 39–43, 45–47, 50, 54–55, 57–62, 65, 67–71) aceptan `''` o `NULL`, con dos cuidados del `sql_mode` estricto (`STRICT_TRANS_TABLES`): los `int` (35, 36, 41, 43, 45, 50) van como `NULL` o número, nunca `''`; las fechas (16, 33, 34) van como `NULL` o `'AAAA-MM-DD'`. Las longitudes de varchar se validan (por ejemplo, `pcuenta_beneficiario` 18, `pGenero` 1).

### Configuración que debe existir antes de llamar

- `tc_empresa`: una fila de la empresa con `tc > 0` (lo leen el alta, la calificación y `usp_inserta_remesa_pago`).
- `agentes_relacionados` (empresa, corresponsal) y `agentes_sucursales` (empresa, corresponsal, sucursal destino).
- `vw_identificaciones_empresa` con el `ptipoId_remitente` enviado.
- `plantilla_empresa`: plantilla de riesgo de la empresa.
- `niveles_monto` con un rango (`nivel_grupo = 1`) que cubra el importe en USD.
- `empresa_datosadicionales` de la empresa, cuando `pcve_cobro = ''` y transmisor = empresa.

### Respuesta

- Éxito: una fila `code = 'OK'`, `msg`, `claveCobro`.
- Error SQL o aviso: el handler hace `SHOW ERRORS`/`SHOW WARNINGS` y `ROLLBACK`. Esa fila trae `Level`, `Code`, `Message`, así que `LocalHandler.Enviar_remesa` (que lee `code` y `msg`) responde `"Itech - undefined"` y se pierde la causa.

### Ejemplo de llamada mínima

```sql
CALL usp_genera_remesa_app(
  'EM018','1001','EM018','AG001',      -- 1-4 empresa, cliente, transmisor, corresponsal
  'MEX','MXN',1000.00,1,                -- 5-8 origen, importe, tc
  'MEX','MXN',1000.00,'1',              -- 9-12 destino, importe, sucursal destino
  'JUAN','PEREZ','LOPEZ','1980-01-01',  -- 13-16 remitente
  '', '', '', '', '', '', '', '', '', '', '', '', -- 17-28 domicilio (no MEX: texto libre)
  '', '',                               -- 29-30 nacionalidad, país nacimiento
  1,'X123',NULL,NULL,NULL,NULL,'',      -- 31-37 identificación
  '', '', '', NULL,'',NULL,             -- 38-43 beneficiario, propósito, actividad, parentesco
  7,NULL,'','',                         -- 44-47 usuario, num. operaciones, lada, teléfono
  1000.00,0,NULL,                       -- 48-50 cobrado, IVA, sucursal creación
  'CAJERO','AGENCIA','SUCURSAL',0,      -- 51-54 nombres del recibo, comisión
  '', 'PF','', '', '', '', '', '',      -- 55-62 género, tipo benef., razón social, cuenta, banco, rfc, curp, email
  '', '', '', 'LC', '', '', '', '', ''  -- 63-71 servicio, cve_cobro, folio, proveedor, destino, subtipo, data1, data2
);
```

Los códigos del ejemplo son ilustrativos: deben existir en la configuración de la empresa.

## Observaciones para reutilizarlo en otras operaciones

El motor PLD reutilizable es la pareja `usp_genera_preoperacion_app` + `aplicacion_reglas_pld_out`: escribe la operación en `remesas_out` con `status = 'F'` y evalúa las reglas sobre esa fila. Para una operación que no es remesa, la ruta mínima es: folio → preoperación → reglas (momento 5) → alta. Antes conviene considerar estos hallazgos:

1. **La preoperación no se borra.** Después del alta quedan dos filas en `remesas_out`: la `F` (clave = folio) y la `R` (clave nueva, porque `Enviar_remesa` manda `pcve_cobro = ''`). Los bloqueos de reglas (`remesas_out_bloqueadas`) quedan ligados al folio, no a la clave final. Solo la ruta de proveedor externo enlaza folio y clave (`bitacora_consulta_envios`).
2. **`usp_validacion_reglasPLD_OUT_V2` ignora `pIdMomento`.** Evalúa todas las reglas tipo `I` activas en cada llamada (momentos 4 y 5 repiten lo mismo).
3. **En el momento 6 (cotización) no se evalúa ninguna regla tipo `I`.** Aún no existe la preoperación; el `SELECT … INTO` sin fila dispara el `CONTINUE HANDLER FOR NOT FOUND`, que marca `done = TRUE` y el ciclo termina sin evaluar.
4. **Regla 5 en JS:** el `case '01'` (cliente retenido) no tiene `break` y cae en `'02'`, que vuelve a consultar listas y sobrescribe `code`. El `default` usa `res`, que no existe en esa función.
5. **Estado compartido:** `aplicacion_reglas_pld_out` guarda `code`, `msg`, `accion`, `importe_envio` y `nacionalidad` en el módulo (`this` / `fn_pld`). Dos peticiones simultáneas pueden mezclar resultados.
6. **Solo la regla 5 es tipo `E` en JS;** las demás viven en BD, en el `CASE` del SP V2. Una regla nueva para otra operación implica un `usp_reglaPLD_N_OUT_PF` y un `WHEN` en ese SP.
7. **El mensaje de error del alta se pierde** (`"Itech - undefined"`), porque el handler devuelve `Code`/`Message` y Node lee `code`/`msg`.
8. **Sucursal destino obligatoria:** con la opción BUZÓN, `/new-busqueda` deja `cod_sucursal_destino = ''`. Si no hay fila en `agentes_sucursales` con esa clave, el alta haría `ROLLBACK`. No se probó.
9. **Nombres de remesa en el modelo:** `remesas_out` exige transmisor, corresponsal, país y divisa destino y beneficiario. Una operación distinta tendrá que mapear sus datos a esas columnas (o usar `data_1`/`data_2`), y las reglas que leen destino o beneficiario (31, 41, 42, 44) pueden no aplicar.

Pendiente de confirmar: que el `sql_mode` y las definiciones de producción coincidan con la BD local.
