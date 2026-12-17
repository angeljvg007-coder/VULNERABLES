# BD local: catálogos y datos de prueba

Guía rápida de cómo se llenó la BD local de Docker (`compliance-mysql`, BD `compliancedb`, puerto host **3307**)
a partir del dump `ComplianceItech.sql`, que trae **solo estructura** (todas las tablas vacías).

> **Regla:** a Producción solo se le hacen **consultas** (mysqldump de solo lectura). Toda escritura es en el
> contenedor local. No se crean SPs, funciones ni vistas nuevas; los datos se dan de alta con los SPs existentes.

Todos los comandos se ejecutan **desde la raíz del repo** (`sistema-pagos-remesas/`).
En esta máquina se usa `DOCKER_CONTEXT=default` (los scripts ya lo incluyen) y no hay `mysql`/`mysqldump`
instalados: los scripts usan los del contenedor.

## Orden de ejecución

| Paso | Script | Qué hace | Toca Prod |
|---|---|---|---|
| 0 | `mysql/initdb/01-definer-user.sql` | Crea el usuario `doadmin` (DEFINER de vistas/SPs). Corre solo al crear el volumen; si falta, vistas y SPs fallan con **error 1449** | No |
| 1 | `00_export_catalogos_prod.sh <grupo>` | Exporta un grupo de catálogos de Prod a `../db/catalogos/<grupo>/<tabla>.sql` | **Solo lectura** |
| 2 | `01_cargar_catalogos_local.sh <grupo>` | Carga ese grupo en la BD local | No |
| 3 | `02_cargar_sepomex.js` | Llena la geografía SEPOMEX desde el Excel | No |
| 4 | `03_seed_empresas_prueba.sh` | Crea 2 empresas, 4 agentes, 4 sucursales y 10 usuarios de prueba | No |
| 5 | `04_seed_empresa_hidrocar.sh` | Crea EM003 PRUEBAS HIDROCAR (sin agentes ni sucursales) con 2 usuarios | No |
| 6 | `05_seed_actividad_hidrocar.sh` | Carga las 167 actividades económicas de EM003 | No |
| 7 | `06_seed_agente_hidrocar.sh` | Crea el agente HIDROCAR-A y su sucursal en EM003, con 3 usuarios, y le asigna los recibos P/RP/CE | No |
| 8 | `07_seed_envio_usuarios.sh` | Habilita el envío en el agente A de EM001/EM002/EM003 y crea un usuario CAJERO de envío por empresa | No |
| 9 | `08_seed_config_envio.sh` | Países del transmisor, divisas por agente, comisiones de envío y recibo E en EM001–EM003 | No |
| 10 | `09_seed_catalogos_empresa.sh` | Catálogos base por empresa (PF): identificaciones, parentesco, propósitos, origen, países, etc. en EM001–EM003 | No |
| 11 | `10_seed_plantilla_empresa.sh` | Asigna la plantilla de riesgo 1 (3 niveles) a EM001–EM003 | No |
| 12 | `11_seed_modulo_actividades_vulnerables.sh` | Requiere `DB/0006_av_menu_opciones.sql` (opciones 74 registrar y 75 consulta). Habilita *Actividades Vulnerables* solo en EM003 HIDROCAR vía `empresa_modulos_servicios`; perfil 27 *CAJERO ACTIVIDADES VULNERABLES* (cajero sin Envío/Pago) asignado a `hidrocar.aga.envio`, con las opciones 74 y 75 | No |
| 13 | `12_seed_regla_pld_av.sh` | Activa en EM003 la regla PLD 43 (monto en MXN, límite 500,000, con bloqueo) para probar que una operación de Actividades Vulnerables queda retenida. `--rollback` la quita junto con los bloqueos de operaciones AV | No |
| 14 | `13_seed_matriz_riesgo_av.sh` | Matriz de riesgo de prueba de EM003 para operaciones AV (`tipo_servicio` 'AV': divisa, identificación, estado y actividad, 25 % cada uno) y niveles de prueba en sus catálogos de riesgo (MXN 1, USD 2, identificaciones 1, estados 2, actividades 3). Una operación AV en MXN califica 2 (Medio). No se aplica si esos catálogos ya tienen niveles distintos de 0. `--rollback` quita la matriz y regresa los niveles a 0 | No |
| 15 | `14_export_empresas_pruebas_prod.sh` | Exporta de Prod las empresas cuyo nombre o alias dice PRUEBA, con agentes, sucursales, empleados, usuarios y su configuración, más un resumen de usuarios en CSV para Excel | **Solo lectura** |
| 16 | `15_cargar_empresas_pruebas_local.sh` | Carga esa exportación en local si no choca con empresas, alias ni usuarios locales. `--rollback` borra solo lo que cargó | No |
| 17 | `16_seed_persona_moral_av.sh` | Persona moral de prueba en EM003 para Actividades Vulnerables PM: **BLINDAJES PRUEBA AV** (RFC `BPA010101AA1`) con dos cuentas origen (BBVA MEXICO en MXN y BANORTE en USD), dada de alta con `usp_gestiona_pm_datos_generales` y `usp_gestiona_pm_datos_bancarios_v3`. La validación PLD y la calificación se simulan (`status_pld` 2, `nivel_riesgo` 1.00) para que salga en la lista de PM de las operaciones. Sin accionistas ni propietario real. Requiere `DB/0007_av_menu_opcion_pm.sql` y el seed 11: da al perfil 27 (`hidrocar.aga.envio`) Operaciones PM (60) y *Actividades Vulnerables* PM (76), y pone EM003 en `operaPersonaMoral = 'S'` (sin eso el menú oculta todo lo PM). `--rollback` lo quita todo, si la PM aún no tiene operaciones | No |
| 18 | `17_seed_matriz_riesgo_av_pm.sh` | Requiere `DB/0009_av_tipo_servicio_pm.sql`. Matriz de riesgo de prueba para las operaciones AV PM de EM003: matriz de envíos PM (`cat_empresa_campos_riesgo`, `ENV`: agente, divisa destino, tipo de servicio, empresa cliente, 25 % c/u) y catálogos de riesgo PM de divisas (MXN 1, USD 2) y tipos de servicio (AV 3). Una operación AV PM en MXN califica 1.50 → 2. `--rollback` los quita | No |
| 19 | `18_seed_catalogos_riesgo_cliente_pm.sh` | Catálogos de riesgo del **cliente** PM de EM003 (`riesgos_cat_paises_/estados_/municipios_/actividad_empresa`, `tipo_servicio` 'PM'), los mismos INSERT que "Cargar catálogo base" de Riesgos PM, todo en nivel 1. Sin ellos `usp_getRiesgo_clientePM` falla con "Division by 0" al calificar la PM que se da de alta desde AV (fase 3b). No se aplica si EM003 ya tiene alguno. `--rollback` los quita | No |
| 20 | `19_seed_permiso_alta_pm_av.sh` | Requiere `DB/0014_av_permiso_alta_pm.sql`. Permiso 77 "Alta de PM desde AV" en EM003: sin opciones, EM003 lo exige y el perfil 27 (`hidrocar.aga.envio`) lo tiene; `--sin-permiso`, EM003 lo exige y el perfil 27 no lo tiene; `--rollback`, EM003 no lo exige (basta la 76) | No |
| 21 | `20_seed_catalogos_actividad_av_em003.sh` | Requiere `DB/0016_av_catalogos_actividad_pf_pm.sql` y el seed 18. Limpia la mezcla de catálogos de actividad en EM003: en la matriz de riesgo del cliente PM quita las ocupaciones de PF y agrega los 136 giros UIF (nivel 1), y cambia el giro de las 3 PM de prueba a uno del catálogo UIF de PM. `--rollback` lo regresa como estaba (correrlo antes del rollback de DB-0016) | No |

Los pasos 1 y 2 se alternan grupo por grupo. El paso 3 es independiente (puede ir antes o después).

### 0. Usuario DEFINER (si las vistas fallan con error 1449)
```bash
env DOCKER_CONTEXT=default docker exec -i compliance-mysql mysql -uroot -proot_local_2026 compliancedb < docker/mysql/initdb/01-definer-user.sql
```

### 1–2. Catálogos de Producción, por grupos
```bash
./docker/seed/00_export_catalogos_prod.sh --lista
PROD_HOST=<host> PROD_USER=<usuario> ./docker/seed/00_export_catalogos_prod.sh usuarios
./docker/seed/01_cargar_catalogos_local.sh usuarios
```
- `PROD_HOST` / `PROD_USER` son **variables de entorno** (van antes del comando); el único parámetro es el grupo.
  Se pueden `export`ar una vez por sesión. El **password se pide** al iniciar y no se guarda.
- Opcionales: `PROD_PORT` (25060), `PROD_DB` (compliancedb), `PAUSA` (30 s entre tablas),
  `LIMITE_FILAS` (200000; tablas más grandes se omiten salvo `FORZAR=1`), `OUT_DIR`.
- Cuidado con Prod: una tabla por conexión, `--single-transaction --quick` (no bloquea), pausa entre tablas.
- Re-ejecutar un grupo no vuelve a bajar las tablas ya exportadas (borrar el `.sql` para repetirla).
- El mensaje `ok (1 INSERT)` cuenta **sentencias**, no filas: mysqldump agrupa muchas filas en un solo
  `INSERT`, que se escribe en el archivo local (nunca se ejecuta en Prod).
- La carga local usa `INSERT IGNORE` y `FOREIGN_KEY_CHECKS=0` por sesión: se puede repetir sin duplicar.

Grupos (orden sugerido): `usuarios`, `geografia`, `parametros`, `divisas_bancos`, `clientes`, `operacion`,
`externos`, `estatus`, `pld_riesgo`, `buzon_reportes`, `persona_moral`.

| Grupo | Tablas |
|---|---|
| usuarios | cat_paises, cat_perfiles, cat_modulos, seg_modulos, seg_perfil_modulos, cat_tipo_empleado, tipo_empleado_perfiles |
| geografia | cat_countries, cat_estados_internacional, cat_municipios_cnbv, cat_entidades_nacimiento_curp |
| parametros | parametros_sistema |
| divisas_bancos | cat_divisas, cat_divisas_externo, cat_denominaciones, cat_bancos, catalogo_bancos, cat_entidades_financieras, bancos_empresa_pais, bancos_empresa_pais_bines, sucursales_bancarias |
| clientes | cat_actividad_economica, cat_actividad_sucursal, cat_canal_vinculacion, cat_categorias, cat_destino_recursos, cat_genero, cat_identificaciones, cat_intencion_fondos, cat_numero_empleados, cat_origen_recursos, cat_origen_recursos_rsk, cat_parentesco, cat_parentesco_relacion, cat_preguntas_perfil, cat_propositos, cat_tipo_persona, cat_tipo_accionista |
| operacion | cat_motivos_cancelacion, cat_tipo_plataforma, cat_tipo_recibo, cat_tipo_reverso_pago, cat_tipo_servicio, cat_tipo_servicio_pm, cat_interface_remesador |
| externos | cat_externo_* (ciudades, estado, identificacion, ocupacion, origen_recursos, parentesco, proposito, tipo_reverso_pago, tipo_servicio) |
| estatus | cat_status_remesas, cat_status_pld, cat_status_confirmacion, cat_status_buzon, cat_estatus_oe |
| pld_riesgo | cat_reglas_pld, cat_tipo_regla_pld, cat_momentovalidacion, cat_tipo_lista_interna, cat_tipo_operacion_pld, cat_campos_riesgo, cat_campos_requeridos, cat_campos_requeridos_PM_persona, cat_campos_validacion_api, cat_periodos_perfil_transaccional, cat_periodos_validacion_perfil, niveles_monto, plantilla_nivel_riesgo, plantilla_niveles, riesgos_cat_producto_servicio, proveedores_listas |
| buzon_reportes | cat_tipo_documentos_buzon, cat_carga_tipo_documento, reportreg_cat_*, reportreg_organo_supervisor, dashboard_rango, dashboard_rangos_consulta |
| persona_moral | pm_cat_montos_esperados, pm_cat_operaciones_esperadas, pm_cat_origen_patrimonio, pm_secciones_persona, mg_cat_errores |

**Estado (2026-10-11):** los 11 grupos exportados y cargados; 92 tablas con conteo archivo = local.

### 3. SEPOMEX
```bash
node docker/seed/02_cargar_sepomex.js [ruta/CPdescarga.xls]
```
- Origen: `../SEPOMEX/CPdescargaxls/CPdescarga.xls` (una hoja por estado + hoja "Nota"; columnas descritas en
  `../SEPOMEX/Descrip.pdf`). Lee el `.xls` con el paquete `xlsx` que ya está en `node_modules`.
- Genera `../db/sepomex.sql` (fuera del repo: la licencia de Correos de México prohíbe distribuirlo) y lo carga.
- Re-ejecutable (`INSERT ... ON DUPLICATE KEY UPDATE`), en una transacción, ~15 s.

| Tabla | Columnas Excel | Filas |
|---|---|---|
| cat_tipoasentamiento_spmx | c_tipo_asenta, d_tipo_asenta | 24 |
| cat_estados_spmx | c_estado, d_estado (+ cod_pais `MEX`) | 32 |
| cat_municipios_spmx | c_estado, c_mnpio, D_mnpio | 2,478 |
| cat_asentamientos_spmx | c_estado, c_mnpio, id_asenta_cpcons, d_asenta, c_tipo_asenta, d_ciudad, d_codigo | 159,340 |

- Estados, municipios y asentamientos se guardan **como Producción: MAYÚSCULAS, sin acentos, conservando la Ñ**
  (`CIUDAD DE MEXICO`, `CUAUHTEMOC`, `PEÑON BLANCO`). Ciudad y tipo de asentamiento quedan como vienen.
- Claves INEGI (`'09'`, `'015'`), compatibles con `cat_municipios_cnbv` (`concat(cod_estado, cod_municipio)`).
- `cod_iso` / `cod_iso_dos` de estados quedan NULL (no vienen en el Excel; no se usan en código ni SPs).

### 4. Empresas de prueba
```bash
./docker/seed/03_seed_empresas_prueba.sh              # crear
./docker/seed/03_seed_empresas_prueba.sh --rollback   # borrar solo EM001/EM002
```
Usa `usp_inserta_empresa`, `usp_inserta_agente_relacionado`, `usp_inserta_agente_sucursales`,
`usp_inserta_empleado` y `usp_gestiona_usuario`. Antes valida catálogos, SEPOMEX y `doadmin`, y que no existan ya.

| Empresa | Alias de login | Agente / sucursal |
|---|---|---|
| EM001 EMPRESA DE PRUEBAS UNO | `PRUEBAS1` | AG0001 UNO-A (CDMX) suc. 1 · AG0002 UNO-B (Guadalajara) suc. 2 |
| EM002 EMPRESA DE PRUEBAS DOS | `PRUEBAS2` | AG0001 DOS-A (Monterrey) suc. 1 · AG0002 DOS-B (CDMX) suc. 2 |

| Usuario (N = 1 ó 2) | Perfil | Ubicación |
|---|---|---|
| `pruebasN.admin` | 1 ADMINISTRADOR PLATAFORMA | Empleado del transmisor (TR), sin agente ni sucursal |
| `pruebasN.aga.cajadm`, `pruebasN.agb.cajadm` | 4 CAJERO ADMINISTRADOR | Sucursal del agente A / B |
| `pruebasN.aga.admsuc`, `pruebasN.agb.admsuc` | 3 ADMINISTRADOR DE SUCURSAL | Sucursal del agente A / B |

- **Passwords:** sección `-- Usuarios` de `03_empresas_prueba.sql` (texto plano, como los valida el sistema).
- En el login, el campo *Empresa* es el alias (`PRUEBAS1` / `PRUEBAS2`).
- Datos ficticios: RFC inventados, correos `@pruebas.test`, domicilios con códigos SEPOMEX reales con clave CNBV.
- Verificado con `usp_valida_usuario`: los 10 usuarios regresan empresa, alias y perfil correctos, todo activo.

### 5. Empresa PRUEBAS HIDROCAR
```bash
./docker/seed/04_seed_empresa_hidrocar.sh              # crear
./docker/seed/04_seed_empresa_hidrocar.sh --rollback   # borrar solo EM003
```
EM003 `PRUEBAS HIDROCAR`, alias de login `HIDROCAR`, **sin agentes ni sucursales**. Ambos usuarios son
empleados del transmisor (TR) sin sucursal:

| Usuario | Perfil |
|---|---|
| `hidrocar.admin` | 1 ADMINISTRADOR PLATAFORMA |
| `hidrocar.cajero` | 5 CAJERO |

Passwords en la sección `-- Usuarios` de `04_empresa_hidrocar.sql`. Verificado con `usp_valida_usuario`.

### 6. Actividades económicas de HIDROCAR
```bash
./docker/seed/05_seed_actividad_hidrocar.sh              # cargar
./docker/seed/05_seed_actividad_hidrocar.sh --rollback   # quitar
```
- Requiere `DB/0016_av_catalogos_actividad_pf_pm.sql`: las 167 claves son el catálogo UIF de actividad económica de PF
  (`ACTIVIDAD_ECONOMICA_PF`, embebido en el instructivo de Blindaje) y DB-0016 las da de alta con `ambito = 'AV'`.
- Este seed solo las liga a EM003 en `actividad_empresa` (su matriz de riesgo PF) con `id_nivel = 0`.
- Hasta el 2026-12-16 las daba de alta él mismo en `cat_actividad_economica` (global) y se mezclaban con el catálogo de
  remesas en todas las pantallas sin filtro. Ver `docs/actividades-vulnerables/catalogo-actividad-pf-pm.md`.
- **Visibles para todas las empresas** donde se lee el catálogo global sin filtro: `Cat_actividad_economica()`
  (`catalogosBD.js`), `vw_cat_actividad_economica` (reportes regulatorios), "Cargar catálogo base" de riesgos y SPs
  (reglas PLD 29, reporte regulatorio, alta por API).
- El rollback borra del catálogo global solo las claves que ya no use ninguna empresa.

### 7. Agente y sucursal de HIDROCAR
```bash
./docker/seed/06_seed_agente_hidrocar.sh              # crear
./docker/seed/06_seed_agente_hidrocar.sh --rollback   # borrar solo el agente HIDROCARA (EM003 se conserva)
```
Agente AG0001 `AGENTE PRUEBAS HIDROCAR-A` (alias HIDROCARA, CDMX) con sucursal 1 `SUCURSAL PRUEBAS HIDROCAR-A`
(actividad 03). Usuarios `hidrocar.aga.cajero` (perfil 5), `hidrocar.aga.cajadm` (4) y `hidrocar.aga.admsuc` (3).
`hidrocar.cajero` (TR) se conserva pero no tiene sucursal. Lista completa de usuarios y passwords: `USUARIOS_PRUEBA.md`.

### 8. Permiso de envío y usuarios de envío
```bash
./docker/seed/07_seed_envio_usuarios.sh              # crear
./docker/seed/07_seed_envio_usuarios.sh --rollback   # borrar usuarios *.aga.envio y regresar EnvioRemesa = 0
```
- El menú (`src/lib/config_gral.js`) oculta *Envío de Remesa* / *Pago de Remesa* según `agentes_permisos` del
  **agente** del usuario, aunque el perfil tenga la opción. Perfiles con Envío y Pago: 0, 4, 5, 11, 12 (10 y 13 solo Envío).
- Con `usp_gestiona_agentePermisos(emp, agente, 1, 1)` se habilita envío+pago en PRUEBAS1A, PRUEBAS2A y HIDROCARA.
  Los agentes B de EM001/EM002 siguen solo con pago.
- Usuarios nuevos (perfil 5 CAJERO, sucursal 1 del agente A): `pruebas1.aga.envio`, `pruebas2.aga.envio`,
  `hidrocar.aga.envio`. Passwords en `07_envio_usuarios.sql` y `USUARIOS_PRUEBA.md`. Verificado con `usp_valida_usuario`
  y `vw_perfil_modulos`.

### 9. Configuración de envío (recibo E, comisiones, divisas)
```bash
./docker/seed/08_seed_config_envio.sh              # crear
./docker/seed/08_seed_config_envio.sh --rollback   # quitar
```
| Qué | Cómo | Para qué |
|---|---|---|
| `remesadores_paises` E/P = `MEX` (transmisor EM00N) | `usp_gestiona_remesadoresPaises` | El transmisor aparece en el combo (`vw_transmisores_permitidos_envio`) |
| `pais_divisa_by_corresponsal` MEX / MXN→MXN por agente | `usp_registra_divisa` | `/ajx/paises-agente` regresa MEXICO |
| `empresa_comisiones_envio` fijas + IVA 16 %: 0.01–1,000 → $50; 1,000.01–5,000 → $80; >5,000 → $120 (`canal_pago` VENTANILLA) | `INSERT` (no hay SP) | `usp_calcula_comision` (cotización local LC) |
| Recibo **E** provisional "ENVIO DE DINERO MINIMO" en las 5 sucursales | `usp_add_plantillaRecibo` + `usp_asigna_recibo_sucursal` | `usp_recibo_existe` y recibo final |

Verificado en la App (2026-11-07) con `pruebas1.aga.envio`: entra a *Envío de Remesa*, cotiza $500 a SUCURSAL PRUEBAS UNO-B
(comisión $50 + IVA $8 = $558) y pasa al paso 2. **No se pudo terminar el envío:** el combo de identificación sale
vacío porque `identificaciones_empresa` (y el resto de catálogos de riesgo por empresa: parentesco, propósitos,
origen de recursos, `plantilla_empresa`, etc.) está vacío para EM001–EM003. Se llenan desde *Riesgos → Configuración de Catálogos*
(botones "Cargar…" de `routes/riesgos.js`). Resuelto en los pasos 10 y 11.

### 10. Catálogos base por empresa (Persona Física)
```bash
./docker/seed/09_seed_catalogos_empresa.sh              # crear
./docker/seed/09_seed_catalogos_empresa.sh --rollback   # quitar
```
- Mismos `INSERT` que los botones "Cargar catálogo base" de *Riesgos → Catálogos* (`/riesgos/catalogos/Carga*` en
  `routes/riesgos.js`), todo con nivel de riesgo 0 y activo: `paises_`, `estados_`, `municipios_`, `tipo_persona_`,
  `canal_vinculacion_`, `actividad_`, `divisas_`, `parentesco_`, `identificaciones_`, `propositos_` y `origen_recursos_empresa`.
- `actividad_empresa` solo para EM001/EM002, sin las 167 claves de Hidrocar (EM003 conserva las suyas del paso 6, y el
  rollback no las toca).
- Con esto `/ajx/identificaciones` (`cat_identificaciones_by_envio`) regresa los 15 tipos en el paso 2 del envío.
- No incluye las tablas `riesgos_cat_*_empresa` (Persona Moral, `routes/riesgos-pm.js`).

### 11. Plantilla de niveles de riesgo
```bash
./docker/seed/10_seed_plantilla_empresa.sh              # asignar
./docker/seed/10_seed_plantilla_empresa.sh --rollback   # quitar
```
- `plantilla_nivel_riesgo` (4 plantillas) y `plantilla_niveles` (14 niveles) ya llegan con los catálogos de Prod; son
  idénticas a los CSV `plantilla_nivel_riesgo.csv` / `plantilla_niveles.csv` que se recibieron (comparado 2026-11-09).
- Asigna la plantilla 1 "Plantilla 3 Niveles de Riesgo" (Bajo 0.01–1.50, Medio 1.51–2.50, Alto 2.51–3.00) a EM001–EM003
  con `usp_gestiona_plantillaEmpresa`, el mismo SP de *Riesgos → Catálogos* (`/ajx_rgo/reg_nivel`).
- Cambiar después de plantilla desde la App **reinicia a 0** los niveles de todos los catálogos de la empresa y borra
  `rangos_empresa`, `operaciones_empresa` y `alertamientos_empresa` (lo hace el SP).

### 15–16. Empresas de pruebas de Producción (usuarios con su árbol)
```bash
PROD_HOST=<host> PROD_USER=<usuario> ./docker/seed/14_export_empresas_pruebas_prod.sh   # solo lectura en Prod
./docker/seed/15_cargar_empresas_pruebas_local.sh                                      # carga en local
./docker/seed/15_cargar_empresas_pruebas_local.sh --rollback                           # borra solo lo cargado aquí
```
- Exporta las empresas de Prod cuyo **nombre o alias contiene `PRUEBA`** (`PATRON=...` para otro texto, o
  `EMPRESAS=EM010,EM011` para una lista exacta). Muestra la lista y pide confirmación antes de exportar.
- Tablas, solo filas de esas empresas: `empresas`, `empresa_remesadores`, `empresa_modulos_servicios`, `modulos_empresa`,
  `plantilla_empresa`, `agentes_relacionados`, `agentes_permisos`, `agentes_paises`, `agentes_sucursales`,
  `agente_recibos`, `sucursal_recibos`, `empleados`, `notificacion_correo_empleado`, `usuarios`, `pm_usuarios_prospecto`.
  No trae clientes, remesas, bitácoras ni credenciales de servicios externos.
- Salida en `../db/pruebas_prod/` (fuera del repo, permisos 600: el dump trae los **passwords** de los usuarios) y
  `resumen_usuarios.csv` para Excel, **sin** passwords.
- La carga no hace nada si el `idEmpresa`, el alias o algún **usuario** ya existe en local en otra empresa.
  `usp_valida_usuario` busca solo por usuario + password (no por alias), así que un usuario repetido entraría a la
  empresa equivocada. Las empresas locales EM001–EM003 (seeds 03–13) tienen sus propios códigos y usuarios.
- Probado 2026-12-06 contra la BD local como origen: exporta, detecta choques de idEmpresa/usuario, carga una copia
  renombrada (login correcto con `usp_valida_usuario`) y el rollback la deja en 0 filas.

## Notas y hallazgos

- **Convención de Prod:** textos en MAYÚSCULAS sin acentos, pero con Ñ (`CULTIVO DE PIÑA`).
- **Catálogos por empresa:** `cat_bancos` y `cat_externo_*` traen `cod_empresa` de Prod (EM018–EM025); las
  empresas de prueba EM001/EM002 no los ven a menos que se les asignen.
- **23 municipios recientes sin clave CNBV** (San Quintín, Bacalar, Villa de Pozos, Eldorado…): una sucursal ahí
  no sale en reportes CNBV. Para pruebas usar otros municipios.
- `parametros_sistema` contiene el **token real de la API de Banxico**: los `.sql` de `../db/` no se comparten ni versionan.
- `sucursales_bancarias` está vacía en Prod.
- Login (`src/lib/passport.js`): desde `DB/0015` usa `usp_login_usuario` (o `usp_login_usuario_prospecto` si el
  usuario empieza con `PRUS`), que busca el usuario **en todas las empresas** y regresa el hash; la App compara el
  password con bcrypt y, si el usuario existe en varias empresas, se queda con la del alias tecleado. Perfiles ≠ 0
  deben teclear el alias de su empresa. Los `usp_valida_usuario*` anteriores ya no se usan.
- **Passwords con hash (DB-0015):** la BD solo guarda hashes bcrypt. Los seeds 03, 04, 06 y 07 crean usuarios
  pasando el password en claro a `usp_gestiona_usuario`; con `DB/0015` aplicado el SP los rechaza (código `04`).
  Corre esos seeds **antes** de `DB/0015` y, después de aplicarlo, `node scripts/migrar-passwords-bcrypt.js --aplicar`
  (también después de `15_cargar_empresas_pruebas_local.sh`, que copia passwords en claro de Prod). Con `DB/0015` ya
  aplicado, crea los usuarios nuevos desde *Mantenimiento → Empleados*. Los passwords de `USUARIOS_PRUEBA.md` siguen
  siendo los mismos: solo cambia cómo se guardan.
- `usp_inserta_empleado` detecta duplicados por nombre + apellido paterno + fecha de nacimiento (ignora el materno).
- `sql_mode` estricto: pasar `NULL` (no `''`) a parámetros enteros como `cod_sucursal`.
- Empleado del transmisor = tipo `TR00000` (sin agente/sucursal); de agente = `AG00000`.

## Pendiente para probar envíos y pagos
**Hecho (2026-11-03):** tipo de cambio 18.60 MXN/USD para EM001, EM002 y EM003 con
`call usp_gestiona_tc('EM00N', 18.60, 1, 'EM00N')` (usuario 1 = admin de cada empresa); se cambia en `/misc/capturatc`.
**Hecho (2026-11-03):** recibo de **pago (P)** provisional "PAGO DE REMESA LOTURIKO" (Prod EM003/3, completo; en Prod
está etiquetado E pero usa variables de pago) dado de alta en EM001, EM002 y EM003 con `usp_add_plantillaRecibo` y
asignado a las sucursales 1 y 2 de EM001/EM002 con `usp_asigna_recibo_sucursal`. SQL en `../db/recibos/06_recibo_pago_loturiko.sql`
(fuera del repo: HTML de Prod). EM003 se asignó después a su sucursal 1 (paso 7).
**Hecho (2026-11-03):** recibos provisionales **RP** "REVERSO DE PAGO LOTURIKO" (LOTURIKO con título "REVERSO DE PAGO" y
"MONTO REVERSADO") y **CE** "CANCELACION DE ENVIO MINIMO" (HTML propio con variables de envío; la App no envía
motivo ni observaciones) en EM001–EM003, asignados a las sucursales de EM001/EM002. SQL en
`../db/recibos/07_recibos_rp_ce_provisionales.sql`. CP no se usa en Persona Física.
**Hecho (2026-11-04):** el recibo **P** se reemplazó (misma plantilla, acción `edit`) por "PAGO DE REMESA ENVICON", la plantilla
completa de Prod EM022 de `PLANTILLA_RECIBOS.csv` (usa también `transmisor` y `nombre_agencia_creacion`). SQL en
`../db/recibos/08_recibo_pago_em022.sql`. Ese CSV solo trae plantillas P (EM006, EM022, EM024): sigue sin haber recibo **E**.
El Excel de plantillas de Prod venía truncado (~248 caracteres): bajar `plantilla_recibos` completa con el grupo
`recibos` de `00_export_catalogos_prod.sh` (solo referencia, no se carga con `01`).

**Hecho (2026-11-07):** permiso de envío en el agente A de cada empresa (paso 8); comisiones, divisas, países del transmisor y
recibo E (paso 9).

Pendiente: catálogos de riesgo por empresa (identificaciones, parentesco, propósitos, origen de recursos…), países del agente (`usp_gestiona_agentePaises`, solo informativo)
y reglas PLD de EM002/EM003 (`usp_cargaReglas_preconfiguradas`). Antes de levantar la app, confirmar que el `.env` apunta a la
BD local (puerto 3307), nunca a Producción.
