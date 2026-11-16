# Inventario de catálogos y combos (`<select>`)

> **Alcance y método.** Inventario generado con **análisis estático del código** (rama `master`, 2026-10-28): se recorrieron todas las vistas `src/views/**/*.hbs`, se localizó cada `<select>` y se siguió su origen hasta la ruta que renderiza la vista, la función de `src/lib/` o la consulta *inline*, y —para los combos que se llenan desde el navegador— hasta el endpoint AJAX en `src/routes/`.
> Después se **verificó contra la BD local** (Docker `compliancedb`, solo lectura): que cada tabla, vista y SP exista, el número de filas, las tablas base de cada vista (`information_schema.view_table_usage`) y la lógica de los SP. Los conteos son de la BD **local**; en producción serán otros.

---

## Índice

1. [Cómo leer este documento](#1-cómo-leer-este-documento)
2. [Resumen](#2-resumen)
3. [Catálogos por origen de datos](#3-catálogos-por-origen-de-datos)
4. [Inventario por pantalla](#4-inventario-por-pantalla)
5. [Combos con opciones fijas en el HTML](#5-combos-con-opciones-fijas-en-el-html)
6. [Hallazgos](#6-hallazgos)
7. [Propuesta para documentar el sistema](#7-propuesta-para-documentar-el-sistema)

Anexo: [`inventario-combos.csv`](inventario-combos.csv) — una fila por combo y origen, para filtrar en Excel.

---

## 1. Cómo leer este documento

**Mecanismo de carga** (cómo llegan las opciones al combo):

| Mecanismo | Qué significa |
|---|---|
| **Servidor** | La ruta Express consulta la BD y pasa el arreglo a la vista; Handlebars arma las `<option>` con `{{#each}}`. |
| **AJAX** | La página llama un endpoint (`/ajx/...`) con jQuery y arma las `<option>` en el navegador. Casi siempre son combos en cascada (país → estado → municipio). |
| **Sesión** | El arreglo se consultó en una pantalla anterior y se guardó en `req.session` (p. ej. `PlantillaSeleccionada`). |
| **Proveedor** | Las opciones las define el *handler* del proveedor de remesas (`src/lib/Apis/proveedores/`). |
| **Código** | Se generan en JavaScript, sin BD. |
| **Estático** | Las `<option>` están escritas a mano en el `.hbs`. |

**Tipo de origen:** `Tabla`, `Vista` (`vw_*`) o `SP` (`call usp_*`). **Alcance:** `Global` = catálogo maestro igual para todas las empresas; `Por empresa` = filtra por `req.user.IdEmpresaCliente` (configuración o datos operativos de cada empresa).

**Web services:** ningún combo se llena directamente desde un servicio externo. Los servicios externos del sistema (listas negras/PEP en `src/lib/Apis/Listas.js`, `qesq.js`, `sipread.js`, `aclist.js`, `fimpe.js`) no alimentan combos. El único caso “externo” es el de [campos adicionales del proveedor](#proveedor-de-remesas).

```mermaid
flowchart LR
  subgraph Navegador
    V["Vista .hbs<br/>&lt;select&gt;"]
    J["JS jQuery<br/>public/js, &lt;script&gt; inline"]
  end
  subgraph Express
    R["Ruta<br/>src/routes/*.js"]
    A["Endpoint AJAX<br/>/ajx/... (ajax-petitions.js)"]
    L["Funciones de catálogo<br/>lib/catalogosBD.js<br/>lib/catalogosBD_pld.js"]
    S[("req.session")]
  end
  DB[("MySQL<br/>tablas · vistas vw_* · SP usp_*")]
  R -- "Servidor: res.render(vista, {arreglo})" --> V
  J -- "AJAX: $.ajax" --> A --> L
  A -- "query inline" --> DB
  R --> L --> DB
  R -- "query inline" --> DB
  S -- "Sesión" --> R
  A -- "JSON" --> J -- "append option" --> V
```

---

## 2. Resumen

| Concepto | Cantidad |
|---|---:|
| Vistas/parciales con al menos un combo | 113 |
| Combos (`<select>`) encontrados | 338 |
| — con datos del sistema (dinámicos) | 258 |
| — con opciones fijas en el HTML | 78 |
| — en parciales que ninguna vista usa | 2 |
| Catálogos distintos (por objeto de origen) | 66 |

Combos dinámicos por mecanismo (un combo puede tener más de uno, p. ej. servidor + recarga AJAX):

| Mecanismo | Combos |
|---|---:|
| Servidor | 182 |
| AJAX | 47 |
| Sesión | 32 |
| Código | 4 |
| Proveedor | 1 |

Catálogos por tipo de origen:

| Tipo | Catálogos |
|---|---:|
| Tabla | 47 |
| Vista | 13 |
| SP | 4 |
| Código | 1 |
| Proveedor | 1 |

---

## 3. Catálogos por origen de datos

Un catálogo = el objeto de BD principal del que salen las opciones. La tabla resume; el detalle de cada uno (consultas exactas, función o endpoint y combos que lo usan) está debajo.

| Catálogo (objeto principal) | Tipo | Alcance | Filas (local) | Se usa como | Combos |
|---|---|---|---:|---|---:|
| [`cat_paises`](#cat_paises) | Tabla | Global | 242 | Pais de Nacimiento, Nacionalidad, País, Pais de Emisión… | 41 |
| [`plantilla_empresa`](#plantilla_empresa) | Tabla | Por empresa | 0 | Nivel de Riesgo, Selecciona el nivel para clientes PEP | 36 |
| [`agentes_relacionados`](#agentes_relacionados) | Tabla | Por empresa | 4 | Agente Relacionado, Corresponsal | 13 |
| [`agentes_sucursales`](#agentes_sucursales) | Tabla | Por empresa | 4 | Sucursal, Sucursal Destino, Estado, Municipio… | 12 |
| [`cat_status_confirmacion`](#cat_status_confirmacion) | Tabla | Global | 14 | Status, Tipo | 10 |
| [`vw_status_pld`](#vw_status_pld) | Vista | Global | 4 | Status PLD, Estatus | 10 |
| [`vw_asentamientos_spmx`](#vw_asentamientos_spmx) | Vista | Global | 159340 | Estado, Municipio, Colonia | 9 |
| [`pm_datos_generales`](#pm_datos_generales) | Tabla | Por empresa | 0 | Cliente Persona Moral, Empresa, Remitente | 8 |
| [`cat_actividad_economica`](#cat_actividad_economica) | Tabla | Global | 1414 | Actividad Mercantil, Actividad Económica | 7 |
| [`cat_genero`](#cat_genero) | Tabla | Global | 2 | Género | 6 |
| [`empresa_remesadores`](#empresa_remesadores) | Tabla | Por empresa | 3 | Transmisor | 6 |
| [`cat_divisas`](#cat_divisas) | Tabla | Global | 169 | Divisa Origen, Divisa Destino, Divísa de la cuenta | 5 |
| [`cat_estados_spmx`](#cat_estados_spmx) | Tabla | Global | 32 | Estado, 26. Estado | 5 |
| [`cat_municipios_spmx`](#cat_municipios_spmx) | Tabla | Global | 2478 | Municipio, 26. Ciudad o Población | 5 |
| [`vw_propositos_empresa`](#vw_propositos_empresa) | Vista | Por empresa | 0 | Origen de los recursos, Destino de los recursos, Propósito, Propósito de los fondos | 5 |
| [`(código JS) catalogosBD.js.Get_anios`](#código-js-catalogosbdjsget_anios) | Código | — | — |  | 4 |
| [`cat_status_remesas`](#cat_status_remesas) | Tabla | Global | 4 | Status | 4 |
| [`reportreg_cat_tipo_persona`](#reportreg_cat_tipo_persona) | Tabla | Global | 2 | Tipo de Persona, 16. Tipo de Persona | 4 |
| [`cat_asentamientos_spmx`](#cat_asentamientos_spmx) | Tabla | Global | 159340 | Colonia | 3 |
| [`cat_tipo_recibo`](#cat_tipo_recibo) | Tabla | Global | 7 | Agente Relacionado, Tipo | 3 |
| [`cat_tipo_reverso_pago`](#cat_tipo_reverso_pago) | Tabla | Global | 5 | Motivo de cancelación de la remesa, Motivo de reverso de remesa | 3 |
| [`catalogo_bancos`](#catalogo_bancos) | Tabla | Global | 23570 | Banco | 3 |
| [`vw_origen_recursos_empresa`](#vw_origen_recursos_empresa) | Vista | Por empresa | 0 | Origen de los recursos, Destino de los recursos | 3 |
| [`cat_identificaciones_by_envio`](#cat_identificaciones_by_envio) | Tabla | Por empresa | 0 | Tipo | 2 |
| [`cat_momentovalidacion`](#cat_momentovalidacion) | Tabla | Global | 7 | Momento de Validación | 2 |
| [`cat_numero_empleados`](#cat_numero_empleados) | Tabla | Global | 4 | # de Empleados | 2 |
| [`cat_periodos_validacion_perfil`](#cat_periodos_validacion_perfil) | Tabla | Global | 3 | Periodo seleccionado | 2 |
| [`cat_status_buzon`](#cat_status_buzon) | Tabla | Global | 3 | Status | 2 |
| [`cat_status_pld`](#cat_status_pld) | Tabla | Global | 2 | Status | 2 |
| [`cat_tipo_lista_interna`](#cat_tipo_lista_interna) | Tabla | Global | 7 | Tipo de Lista | 2 |
| [`cat_tipo_operacion_pld`](#cat_tipo_operacion_pld) | Tabla | Global | 3 | Categoria | 2 |
| [`cat_tipo_regla_pld`](#cat_tipo_regla_pld) | Tabla | Global | 6 | Tipo de Regla | 2 |
| [`empresas`](#empresas) | Tabla | Por empresa | 3 | Selecciona al transmisor con quien deseas realizar el envío | 2 |
| [`pais_divisa_by_corresponsal`](#pais_divisa_by_corresponsal) | Tabla | Por empresa | 0 | País del destino, País | 2 |
| [`plantilla_recibos`](#plantilla_recibos) | Tabla | Por empresa | 0 | Plantillas | 2 |
| [`pm_cat_origen_patrimonio`](#pm_cat_origen_patrimonio) | Tabla | Global | 3 | Fuente de su Patrimonio o ingresos | 2 |
| [`reportreg_cat_tipo_reporte`](#reportreg_cat_tipo_reporte) | Tabla | Global | 3 | Tipo de reporte | 2 |
| [`reportreg_organo_supervisor`](#reportreg_organo_supervisor) | Tabla | Global | 3 | Órgano Supervisor | 2 |
| [`usp_get_paises_envio_by_empresa`](#usp_get_paises_envio_by_empresa) | SP | Por empresa | — | País del destino, País | 2 |
| [`vw_agentes_sucursales`](#vw_agentes_sucursales) | Vista | Por empresa | 4 | Sucursal, Sucursal Destino | 2 |
| [`vw_clientes_pm_all`](#vw_clientes_pm_all) | Vista | Por empresa | 0 | Nombre ó Razón Social, Beneficiario | 2 |
| [`vw_producto_empresa_perfil`](#vw_producto_empresa_perfil) | Vista | Por empresa | 0 |  | 2 |
| [`(proveedor de remesas)`](#proveedor-de-remesas) | Proveedor | — | — |  | 1 |
| [`actividad_empresa`](#actividad_empresa) | Tabla | Por empresa | 167 | Actividad Económica | 1 |
| [`cat_actividad_sucursal`](#cat_actividad_sucursal) | Tabla | Global | 3 | Actividad | 1 |
| [`cat_carga_tipo_documento`](#cat_carga_tipo_documento) | Tabla | Global | 47 | Tipo de Documento | 1 |
| [`cat_entidades_nacimiento_curp`](#cat_entidades_nacimiento_curp) | Tabla | Global | 33 | Entidad de Nacimiento | 1 |
| [`cat_intencion_fondos`](#cat_intencion_fondos) | Tabla | Global | 4 | Destino de los recursos | 1 |
| [`cat_origen_recursos_rsk`](#cat_origen_recursos_rsk) | Tabla | Global | 6 | Origen de los recursos | 1 |
| [`operaciones_empresa_perfil_transaccional`](#operaciones_empresa_perfil_transaccional) | Tabla | Por empresa | 0 |  | 1 |
| [`plantilla_nivel_riesgo`](#plantilla_nivel_riesgo) | Tabla | Global | 4 | Plantilla seleccionada | 1 |
| [`rangos_empresa_perfil_transaccional`](#rangos_empresa_perfil_transaccional) | Tabla | Por empresa | 0 |  | 1 |
| [`reportreg_cat_instrumento`](#reportreg_cat_instrumento) | Tabla | Global | 10 | 9. Instrumento Monetario | 1 |
| [`reportreg_cat_periodo`](#reportreg_cat_periodo) | Tabla | Global | 4 |  | 1 |
| [`reportreg_cat_tipo_moneda`](#reportreg_cat_tipo_moneda) | Tabla | Global | 123 | 12. Moneda | 1 |
| [`reportreg_cat_tipo_operacion`](#reportreg_cat_tipo_operacion) | Tabla | Global | 40 | 8. Tipo de Operación | 1 |
| [`tipo_empleado_perfiles`](#tipo_empleado_perfiles) | Tabla | Global | 26 | Perfil | 1 |
| [`usp_get_paises_envio_pm_by_empresa`](#usp_get_paises_envio_pm_by_empresa) | SP | Por empresa | — | País del destino | 1 |
| [`usp_get_transmisores_by_perfil`](#usp_get_transmisores_by_perfil) | SP | Por empresa | — | Tipo de Empleado | 1 |
| [`usp_getCatalogosParaReglas`](#usp_getcatalogosparareglas) | SP | Por empresa | — | Catálogo | 1 |
| [`vw_cat_actividad_economica`](#vw_cat_actividad_economica) | Vista | Global | 1415 | 28. Actividad Económica | 1 |
| [`vw_parentesco_empresa`](#vw_parentesco_empresa) | Vista | Por empresa | 0 | Parentesco con el | 1 |
| [`vw_perfiles_by_usuario`](#vw_perfiles_by_usuario) | Vista | Por empresa | 27 | Perfil | 1 |
| [`vw_riesgos_cat_destino_recursos_empresa`](#vw_riesgos_cat_destino_recursos_empresa) | Vista | Por empresa | 0 | Propósito de los fondos | 1 |
| [`vw_riesgos_cat_parentesco_empresa`](#vw_riesgos_cat_parentesco_empresa) | Vista | Por empresa | 0 | Relación con el remitente | 1 |
| [`vw_transmisores_permitidos_envio`](#vw_transmisores_permitidos_envio) | Vista | Por empresa | 0 | Selecciona al transmisor con quien deseas realizar el envío | 1 |

### cat_paises

**Tipo:** Tabla  
**Filas en BD local:** 242

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_paises` | Global | dataPais = catalogos.result_pais_nacimiento (routes/catalogos-persona-moral.js → GetCatalogosGenerales); vía GetCatalogosGenerales(); routes/pld.js: /pld/add-person-list/add y /edit (res.render(page,…)) |
| 2 | Servidor | `catalogosBD.js.Cat_nacionalidad` | Global | vía GetCatalogosGenerales() |
| 3 | Servidor | query inline en 6 lugar(es): `routes/pld.js:924`, `routes/pld.js:761`, `routes/catalogos-persona-moral.js:2433`, `routes/catalogos-persona-moral.js:1995`, `routes/remesas-pago.js:87`, `routes/riesgos.js:1668` | Global |  |
| 4 | AJAX | `/ajx/paises` → query inline (routes/ajax-petitions.js:12) | Global | public/js/FormsValidations/gestionBancos.js; ajx-pais-estado-municipio.js; ajx.js / domicilio_dos.js / ajx-domicilio-dos.js |
| 5 | AJAX | `/ajx/paises_all` → query inline (routes/ajax-petitions.js:17) | Global |  |
| 6 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_tipo_nacionalidad` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
Select cod_pais, pais FROM cat_paises order by pais
-- 2
Select cod_pais as id, case when gentilicio = '' then pais else gentilicio end as descripcion FROM cat_paises
-- 3
Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises
-- 4
Select cod_pais, pais FROM cat_paises where cod_pais<>'MEX'
-- 5
Select cod_pais, pais FROM cat_paises
-- 6
select '0' as id, 'SE DESCONOCE' as descripcion union all select cod_iso2 as id , pais as descripcion from cat_paises
```

</details>

**Combos que lo usan:** catalogos/add-agente `cboPaisNacimiento` · catalogos/add-agente `cboNacionalidad` · catalogos/add-corresponsal `cboPaisNacimiento` · catalogos/add-corresponsal `cboNacionalidad` · cliente/detalle-cliente-envios `cboPaisNacimiento` · cliente/detalle-cliente-envios `cboNacionalidad` · cliente/detalle-cliente-envios `cboEmision` · cliente/detalle-cliente `cboPaisNacimiento` · cliente/detalle-cliente `cboNacionalidad` · cliente/detalle-cliente `cboEmision` · miscelaneos/gestion-bancos `cboPaisBusqueda` · partials/ctrl-add-divisa `cboAPais` · partials/ctrl-alta-bancos `cboPais` · partials/ctrl-identificacion-gral `cboEmision{{idControl}}` · partials/ctrl-pais-estado-municipio `cboPaisCtrl{{idControl}}` · partials/domicilio `cboPais` · partials/domicilio_dos `cboPais{{idControl}}` · partials/domicilio_pm `cboPais{{idControl}}` · partials/identificacionCte-ctr `cboEmision` · partials/persona-moral/ctrl-datos-generales `cboNacionalidad` · persona-moral/add-accionista `cboPaisNacimiento` · persona-moral/add-accionista `cboNacionalidad` · persona-moral/add-apoderado-legal `cboNacionalidadApoderado` · persona-moral/add-beneficiario-pm `cboNacionalidad` · persona-moral/add-beneficiario-pm `cboPaisOrigenCuenta` · persona-moral/add-beneficiario `cboPaisNacimiento` · persona-moral/add-beneficiario `cboNacionalidad` · persona-moral/add-beneficiario `cboPaisOrigenCuenta` · persona-moral/add-beneficiario `cboEmision` · persona-moral/add-datos-bancarios `cboPaisOrigenCuenta` · persona-moral/add-propietario `cboPaisNacimiento` · persona-moral/add-propietario `cboNacionalidad` · pld/add-nueva-persona `cboPais` · pld/add-registro-reporteregulatorio `cboTipoNacionalidad` · remesas/new-remesa-paso2 `cboPaisNacimiento` · remesas/new-remesa-paso2 `cboNacionalidad` · remesas/pago-remesa-paso2 `cboPaisNacimiento` · remesas/pago-remesa-paso2 `cboNacionalidad` · riesgos/detalleCliente `cboPaisNacimiento` · riesgos/detalleCliente `cboNacionalidad` · riesgos/detalleCliente `cboEmision`

### plantilla_empresa

**Tipo:** Tabla  
**También consulta:** `plantilla_niveles` (14 filas)  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 5 lugar(es): `routes/catalogos-agentes.js:47`, `routes/catalogos-corresponsales.js:47`, `routes/catalogos-empresas.js:112`, `routes/catalogos-remesadores.js:26`, `routes/riesgos-pm.js:186` | Por empresa |  |
| 2 | Sesión | query inline en 6 lugar(es): `routes/riesgos-pm.js:120`, `routes/perfiles.js:128`, `routes/perfiles-pm.js:128`, `routes/riesgos.js:2122`, `routes/riesgos-pm.js:931`, `routes/riesgos.js:352` | Por empresa | Se guarda en sesión al entrar al configurador (perfiles.js / riesgos.js / riesgos-pm.js / perfiles-pm.js) |
| 3 | Servidor | `catalogosBD.js.Cat_nivel_riesgo_empresa` | Por empresa | vía GetCatalogosGenerales() |

<details><summary>Consultas</summary>

```sql
-- 1
select a.id_empresa, b.id_nivel, b.nombre, b.color from plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?
-- 2
select a.id_empresa, b.id_nivel, b.nombre, b.color from plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?
-- 3
select a.id_empresa, b.id_nivel, b.nombre, b.color from plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?
```

</details>

**Combos que lo usan:** catalogos/add-agente `cboPlantillaAdd` · catalogos/add-corresponsal `cboPlantillaAdd` · catalogos/add-empresa `cboPlantillaAdd` · catalogos/add-remesador `cboPlantillaAdd` · partials/detalle-catalogo-ctr `cboPlantilla` · partials/detalle-catalogo-ctr `cboPlantillaAdd` · perfil/config-productos `optPagoNacionalCuenta` · perfil/config-productos `optPagoNacionalVentanilla` · perfil-pm/config-productos `optPagoNacionalCuenta` · perfil-pm/config-productos `optPagoNacionalVentanilla` · persona-moral/add-datos-adicionales `cboPlantillaAdd` · riesgos/config-pep `cboNivel` · riesgos/config-productos-pm `optPagoNacionalCuenta` · riesgos/config-productos-pm `optPagoNacionalCuentaN` · riesgos/config-productos-pm `optPagoNacionalVentanilla` · riesgos/config-productos-pm `optPagoNacionalVentanillaN` · riesgos/config-productos-pm `optPagoInternacionalCuenta` · riesgos/config-productos-pm `optPagoInternacionalCuentaN` · riesgos/config-productos-pm `optPagoInternacionalVentanilla` · riesgos/config-productos-pm `optPagoInternacionalVentanillaN` · riesgos/config-productos-pm `optEnvioNacionalCuenta` · riesgos/config-productos-pm `optEnvioNacionalCuentaN` · riesgos/config-productos-pm `optEnvioNacionalVentanilla` · riesgos/config-productos-pm `optEnvioNacionalVentanillaN` · riesgos/config-productos-pm `optEnviosInternacionalCuenta` · riesgos/config-productos-pm `optEnviosInternacionalCuentaN` · riesgos/config-productos-pm `optEnviosInternacionalVentanilla` · riesgos/config-productos-pm `optEnviosInternacionalVentanillaN` · riesgos/config-productos `optPagoNacionalCuenta` · riesgos/config-productos `optPagoNacionalVentanilla` · riesgos/config-productos `optPagoInternacionalCuenta` · riesgos/config-productos `optPagoInternacionalVentanilla` · riesgos/config-productos `optEnvioNacionalCuenta` · riesgos/config-productos `optEnvioNacionalVentanilla` · riesgos/config-productos `optEnviosInternacionalCuenta` · riesgos/config-productos `optEnviosInternacionalVentanilla`

### agentes_relacionados

**Tipo:** Tabla  
**Filas en BD local:** 4

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 2 lugar(es): `routes/catalogos-empleados.js:28`, `routes/catalogos-empleados.js:19` | Por empresa |  |
| 2 | Servidor | query inline en 4 lugar(es): `routes/catalogos-sucursales.js:26`, `routes/catalogos-sucursales.js:18`, `routes/reportes-pm.js:29`, `routes/operaciones-buzon.js:55` | Por empresa |  |
| 3 | Servidor | `catalogosBD.js.Get_corresponsales_logs` | Por empresa |  |
| 4 | AJAX | `/ajx/corresponsales` → query inline (routes/ajax-petitions.js:29) | Por empresa |  |
| 5 | Servidor | `catalogosBD.js.Cat_agentes_relacionados` | Por empresa |  |
| 6 | AJAX | `/ajx/agentes` → query inline (routes/ajax-petitions.js:99) | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
select a.cod_agente, case when ifnull(a.proceso,'PF') = 'PF' then a.nombre else concat(a.nombre, ' - (PM)') end as nombre from agentes_relacionados a where a.cod_empresa = ?
-- 2
select a.cod_agente, a.nombre from agentes_relacionados a where a.cod_empresa = ?
-- 3
Select prefijo_servicio as id, nombre as descripcion from agentes_relacionados where cod_empresa = ? and prefijo_servicio is not null and clasificacion = 'CO';
-- 4
Select cod_agente, nombre from agentes_relacionados where cod_empresa = ? and proceso = 'PM' and clasificacion = 'CO';
-- 5
select a.cod_agente, a.nombre from agentes_relacionados a where a.cod_empresa = ?
-- 6
Select cod_agente, nombre from agentes_relacionados where cod_empresa = ? and tipo_servicio = '02' 
```

</details>

**Combos que lo usan:** catalogos/add-empleado `cboAgente` · catalogos/add-sucursal `cboAgente` · catalogos/empleado `cboAgente` · catalogos/sucursales `cboAgente` · logs/logs-remesadores-envios `cboCorresponsal` · partials/ctrl-add-divisa `cboACorresponsal` · partials/ctrl-buscador-remesa `cboAgente` · pld/buzon-busqueda `cboAgente` · remesas/consultas-ordenes-enviadas `cboAgente` · remesas/consultas-ordenes `cboAgente` · remesas-pm/consultas-ordenes-enviadas `cboAgente` · remesas-pm/consultas-ordenes `cboAgente` · seleccion-empresa `cboAgenteDestino`

### agentes_sucursales

**Tipo:** Tabla  
**También consulta:** `cat_estados_spmx` (32 filas), `cat_municipios_spmx` (2478 filas)  
**Filas en BD local:** 4

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 3 lugar(es): `routes/catalogos-empleados.js:133`, `routes/catalogos-empleados.js:269`, `routes/reportes-pm.js:29` | Por empresa |  |
| 2 | Servidor | query inline en 1 lugar(es): `routes/catalogos-empleados.js:225` | Por empresa |  |
| 3 | AJAX | `/mantenimiento/empleados/ajx/loadSucursales` → query inline (routes/catalogos-empleados.js:293) | Por empresa | Se recarga al cambiar el agente; funciones_BuzonBusqueda.js; result_sucursales no se envía desde la ruta |
| 4 | AJAX | `/ajx/sucursales_envios` → query inline (routes/ajax-petitions.js:146) | Por empresa | Por país (y estado/municipio) seleccionado; ver también /ajx/municipios_envios en ajx-dom-dest.js |
| 5 | AJAX | `/ajx/estados-envios` → `catalogosBD.js.Get_estados_envios` (routes/ajax-petitions.js:68) | Por empresa | Estados donde la empresa tiene sucursales |
| 6 | AJAX | `/ajx/municipios_envios` → `catalogosBD.js.Get_municipios_envios` (routes/ajax-petitions.js:80) | Por empresa | Municipios donde la empresa tiene sucursales |
| 7 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_sucursales` | Por empresa |  |
| 8 | AJAX | `/ajx/sucursales_seleccion` → query inline (routes/ajax-petitions.js:122) | Por empresa | Cascada por agente |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1
-- 2
select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1 order by nombre asc
-- 3
select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1
-- 4.1
Select concat( cod_agente,'|', cod_sucursal) as cod_sucursal, concat(cod_sucursal_externo , ' - ', nombre) as nombre from agentes_sucursales where cod_empresa = ? and cod_pais = ? and status = 1 and cod_actividad not in ('01') order by nombre
-- 4.2
Select concat( cod_agente,'|', cod_sucursal) as cod_sucursal, concat(cod_sucursal_externo , ' - ', nombre) as nombre from agentes_sucursales where cod_empresa = ? and cod_pais = ? and cod_estado = ? and cod_municipio = ? and status = 1 and cod_actividad not in ('01') order by nombre
-- 5
select distinct a.cod_estado, b.estado from agentes_sucursales a inner join cat_estados_spmx b on (b.cod_estado = a.cod_estado) where a.cod_empresa = ? and a.cod_pais = ? and a.status = 1 order by estado
-- 6
select distinct a.cod_municipio, b.municipio from agentes_sucursales a inner join cat_municipios_spmx b on (b.cod_estado = a.cod_estado and b.cod_municipio = a.cod_municipio) where a.cod_empresa = ? and a.cod_pais = ? and a.cod_estado = ? order by b.municipio
-- 7
select a.cod_sucursal, a.nombre from agentes_sucursales a inner join cat_municipios_spmx b on (b.cod_estado = a.cod_estado and b.cod_municipio = a.cod_municipio) where a.cod_empresa= ? order by a.nombre asc
-- 8
select concat(cod_sucursal,'|',cod_sucursal_externo) as cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1 order by nombre
```

</details>

**Combos que lo usan:** catalogos/add-empleado `cboSucursal` · catalogos/empleado `cboSucursal` · partials/Cotizacion/ctrl-cotizacion-local `cboSucursalDestino` · partials/Cotizacion-pm/ctrl-cotizacion-local `cboSucursalDestino` · partials/ctrl-buscador-remesa `cboSucursal` · partials/ctrl-cotizacion-local `cboSucursalDestino` · partials/domicilio-destino `cboEstado` · partials/domicilio-destino `cboMunicipio` · partials/upload-ctr-pm-envios `cboSucursal` · pld/add-registro-reporteregulatorio `cboSucursal` · pld/buzon-busqueda `cboSucursal` · seleccion-empresa `cboSucursalDestino`

### cat_status_confirmacion

**Tipo:** Tabla  
**Filas en BD local:** 14

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.Cat_MotivosCancelacion` | Global | routes/pld.js: /pld/add-person-list/add y /edit (res.render(page,…)) |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_status as id, descripcion as descripcion from cat_status_confirmacion where status = 'C' order by cod_status
```

</details>

**Combos que lo usan:** pld/add-nueva-persona `cboTipoC` · pld/cliente-detalle `cboTipoC` · pld/remesa-detalle-envios `cboTipoC` · pld/remesa-detalle-pm `cboTipoC` · pld/remesa-detalle `cboTipoC` · remesas/consulta-ordenes-detalle-envio `cboTipoC` · remesas/consulta-ordenes-detalle `cboTipoC` · remesas/solicitud-cancelacion-detalle `cboTipoC` · remesas-pm/consulta-ordenes-detalle-envio `cboTipoC` · remesas-pm/consulta-ordenes-detalle `cboTipoC`

### vw_status_pld

**Tipo:** Vista  
**Tablas base:** `cat_status_confirmacion`  
**Filas en BD local:** 4

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.Cat_StatusPLD` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select * from vw_status_pld order by id
```

</details>

**Combos que lo usan:** pld/bloqueos-clientes-pm `cboStatusPLD` · pld/bloqueos-clientes `cboStatusPLD` · pld/bloqueos-listado-envios `cboStatusPLD` · pld/bloqueos-listado-pm `cboStatusPLD` · pld/bloqueos-listado `cboStatusPLD` · pld/cliente-detalle-pm `cboStatusP` · pld/cliente-detalle `cboStatusP` · pld/remesa-detalle-envios `cboStatusP` · pld/remesa-detalle-pm `cboStatusP` · pld/remesa-detalle `cboStatusP`

### vw_asentamientos_spmx

**Tipo:** Vista  
**Tablas base:** `cat_asentamientos_spmx`, `cat_estados_spmx`, `cat_municipios_spmx`  
**Filas en BD local:** 159340

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/cp` → query inline (routes/ajax-petitions.js:93) | Global | Autollenado al capturar el C.P. |

<details><summary>Consultas</summary>

```sql
-- 1
Select cod_estado, estado, cod_municipio, municipio, cp, cod_asentamiento, asentamiento, ciudad FROM vw_asentamientos_spmx where cp = ? order by asentamiento
```

</details>

**Combos que lo usan:** partials/domicilio `cboEstado` · partials/domicilio `cboMunicipio` · partials/domicilio `cboColonia` · partials/domicilio_dos `cboEstado{{idControl}}` · partials/domicilio_dos `cboMunicipio{{idControl}}` · partials/domicilio_dos `cboColonia{{idControl}}` · partials/domicilio_pm `cboEstado{{idControl}}` · partials/domicilio_pm `cboMunicipio{{idControl}}` · partials/domicilio_pm `cboColonia{{idControl}}`

### pm_datos_generales

**Tipo:** Tabla  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_clientes_pm` | Por empresa | vía GetCatalogosGeneralesEnvio() |

<details><summary>Consultas</summary>

```sql
-- 1.1
select cod_pm as id, nombre_comercial as descripcion from pm_datos_generales where cod_empresa = ? and cod_transmisor = ? and nivel_riesgo is not null order by nombre_comercial desc
-- 1.2
select cod_pm as id, nombre_comercial as descripcion from pm_datos_generales where cod_empresa = ? and nivel_riesgo is not null order by nombre_comercial desc
```

</details>

**Combos que lo usan:** partials/upload-ctr-pm-envios `cboPM` · partials/upload-ctr-pm `cboPM` · persona-moral/add-beneficiario-pm `cboPM` · persona-moral/add-beneficiario `cboPM` · persona-moral/busqueda-beneficiario `cboPM` · persona-moral/envio-individual `cboPM` · persona-moral/envio-masivo `cboPM` · remesas-pm/new-remesa-paso2 `cboPM`

### cat_actividad_economica

**Tipo:** Tabla  
**Filas en BD local:** 1414

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_actividad_economica` | Global | vía GetCatalogosGenerales() |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_actividad as id, descripcion as descripcion from cat_actividad_economica where status = 1
```

</details>

**Combos que lo usan:** catalogos/add-agente `cboActividad` · catalogos/add-corresponsal `cboActividad` · catalogos/add-empresa `cboActividad` · partials/persona-moral/ctrl-datos-generales `cboActividad` · persona-moral/add-accionista `cboActividad` · persona-moral/add-beneficiario-pm `cboActividad` · persona-moral/add-propietario `cboActividad`

### cat_genero

**Tipo:** Tabla  
**Filas en BD local:** 2

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_genero` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_genero as id, descripcion as descripcion from cat_genero
```

</details>

**Combos que lo usan:** cliente/detalle-cliente-envios `cboGenero` · cliente/detalle-cliente `cboGenero` · persona-moral/add-beneficiario `cboGenero` · remesas/new-remesa-paso2 `cboGenero` · remesas/pago-remesa-paso2 `cboGenero` · riesgos/detalleCliente `cboGenero`

### empresa_remesadores

**Tipo:** Tabla  
**Filas en BD local:** 3

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Get_tansmisores_logs` | Por empresa |  |
| 2 | Servidor | query inline en 1 lugar(es): `routes/reportes-pm.js:29` | Por empresa |  |
| 3 | Servidor | `catalogosBD.js.Cat_remesadores` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
Select cod_remesador as id, nombre as descripcion from empresa_remesadores where cod_empresa = ? and prefijo_servicio is not null;
-- 2
select cod_remesador , nombre from empresa_remesadores where cod_empresa = ?
-- 3
select cod_remesador, nombre from empresa_remesadores where cod_empresa = ?
```

</details>

**Combos que lo usan:** logs/logs-remesadores `cboTransmisor` · partials/ctrl-buscador-remesa `cboTransmisor` · remesas/consultas-ordenes-enviadas `cboTransmisor` · remesas/consultas-ordenes `cboTransmisor` · remesas-pm/consultas-ordenes-enviadas `cboTransmisor` · remesas-pm/consultas-ordenes `cboTransmisor`

### cat_divisas

**Tipo:** Tabla  
**Filas en BD local:** 169

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/divisas` → query inline (routes/ajax-petitions.js:22) | Global |  |
| 2 | Servidor | `catalogosBD.js.Cat_divisas` | Global | vía GetCatalogosGenerales() |

<details><summary>Consultas</summary>

```sql
-- 1
SELECT cod_divisa, divisa FROM cat_divisas order by divisa
-- 2
select cod_divisa as id,divisa as descripcion from cat_divisas order by divisa asc
```

</details>

**Combos que lo usan:** partials/ctrl-add-divisa `cboADivisaOrigen` · partials/ctrl-add-divisa `cboADivisaDestino` · persona-moral/add-beneficiario-pm `cboDivisaCuenta` · persona-moral/add-beneficiario `cboDivisaCuenta` · persona-moral/add-datos-bancarios `cboDivisaCuenta`

### cat_estados_spmx

**Tipo:** Tabla  
**Filas en BD local:** 32

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/estados` → query inline (routes/ajax-petitions.js:62) | Global | Cascada por país |
| 2 | Servidor | `catalogosBD.js.Cat_estados` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
Select cod_estado, estado FROM cat_estados_spmx where cod_pais=? ORDER BY estado ASC
-- 2
Select cod_estado, estado FROM cat_estados_spmx order by estado
```

</details>

**Combos que lo usan:** partials/ctrl-pais-estado-municipio `cboEstadoCtrl{{idControl}}` · partials/domicilio `cboEstado` · partials/domicilio_dos `cboEstado{{idControl}}` · partials/domicilio_pm `cboEstado{{idControl}}` · pld/add-registro-reporteregulatorio `cboEstado`

### cat_municipios_spmx

**Tipo:** Tabla  
**También consulta:** `cat_municipios_cnbv` (2455 filas)  
**Filas en BD local:** 2478

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/municipios` → query inline (routes/ajax-petitions.js:74) | Global | Cascada por estado |
| 2 | AJAX | `/ajx/reportreg-municipios` → `catalogosBD_pld.js.ReportesReg_Cat_localidad_estado` (routes/ajax-petitions.js:524) | Global | Cascada por estado |

<details><summary>Consultas</summary>

```sql
-- 1
Select cod_municipio, municipio FROM cat_municipios_spmx where cod_estado = ? order by municipio
-- 2
select b.municipio, c.cod_cnvb as cod_municipio from cat_municipios_spmx b inner join cat_municipios_cnbv c on ( c.cod_edomunicipo = concat(b.cod_estado, b.cod_municipio)) where b.cod_estado= ?
```

</details>

**Combos que lo usan:** partials/ctrl-pais-estado-municipio `cboMunicipioCtrl{{idControl}}` · partials/domicilio `cboMunicipio` · partials/domicilio_dos `cboMunicipio{{idControl}}` · partials/domicilio_pm `cboMunicipio{{idControl}}` · pld/add-registro-reporteregulatorio `cboMunicipio`

### vw_propositos_empresa

**Tipo:** Vista  
**Tablas base:** `cat_propositos`, `plantilla_empresa`, `plantilla_niveles`, `propositos_empresa`  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/remesas-pago.js:160` | Por empresa |  |
| 2 | Servidor | `catalogosBD.js.Cat_propositos` | Por empresa | vía GetCatalogosGeneralesEnvio() |

<details><summary>Consultas</summary>

```sql
-- 1
select a.id as id, a.descripcion from vw_propositos_empresa a where a.id_empresa = ? and a.status = 1
-- 2
select id, descripcion from vw_propositos_empresa where id_empresa = ? and status = 1 order by descripcion asc
```

</details>

**Combos que lo usan:** partials/datos-adicionales-ctr `cboOrigen` · partials/datos-adicionales-ctr `cboIntencion` · partials/datos-adicionales-ctr `cboProposito` · partials/upload-ctr-pm-envios `cboProposito` · persona-moral/envio-individual `cboProposito`

### (código JS) catalogosBD.js.Get_anios

**Tipo:** Código

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Código | `catalogosBD.js.Get_anios` | — | Años 2022 → año actual, generados en JS |

**Combos que lo usan:** cliente/detalle-cliente-envios `cboAnioBusqueda` · cliente/detalle-cliente `cboAnioBusqueda` · partials/ctrl-comportamiento-perfil `cboAnioBusquedaPerfil` · riesgos/detalleCliente `cboAnioBusqueda`

### cat_status_remesas

**Tipo:** Tabla  
**Filas en BD local:** 4

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_Status` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select a.cod_status, a.descripcion as nombre from cat_status_remesas a
```

</details>

**Combos que lo usan:** remesas/consultas-ordenes-enviadas `cboStatus` · remesas/consultas-ordenes `cboStatus` · remesas-pm/consultas-ordenes-enviadas `cboStatus` · remesas-pm/consultas-ordenes `cboStatus`

### reportreg_cat_tipo_persona

**Tipo:** Tabla  
**Filas en BD local:** 2

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_tipo_persona` | Global | routes/pld.js: /pld/add-person-list/add y /edit (res.render(page,…)) |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_tipo_persona as id, descripcion from reportreg_cat_tipo_persona
```

</details>

**Combos que lo usan:** pld/add-nueva-persona `cboTipoPersona` · pld/add-registro-reporteregulatorio `cboTipoPersona` · pld/add-registro-reporteregulatorio `cboTipoPersonaAgente` · pld/consulta-persona-bloqueada `cboTipoPersona`

### cat_asentamientos_spmx

**Tipo:** Tabla  
**Filas en BD local:** 159340

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/colonias` → query inline (routes/ajax-petitions.js:87) | Global | Cascada por municipio |

<details><summary>Consultas</summary>

```sql
-- 1
Select cod_asentamiento, asentamiento, cp FROM cat_asentamientos_spmx where cod_estado = ? and cod_municipio = ? order by asentamiento
```

</details>

**Combos que lo usan:** partials/domicilio `cboColonia` · partials/domicilio_dos `cboColonia{{idControl}}` · partials/domicilio_pm `cboColonia{{idControl}}`

### cat_tipo_recibo

**Tipo:** Tabla  
**Filas en BD local:** 7

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_tipo_recibo` | Global | tipoRecibo = result_tipo (routes/configuraciones-generales.js) |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_recibo as cod_tipo, descripcion as nombre from cat_tipo_recibo
```

</details>

**Combos que lo usan:** partials/ctrl-recibo `cboTipoRecibo` · remesas/reimpresion-recibo `cboTipo` · remesas-pm/reimpresion-recibo `cboTipo`

### cat_tipo_reverso_pago

**Tipo:** Tabla  
**Filas en BD local:** 5

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Get_tipo_motivos_cancelacion_envio` | Global |  |
| 2 | Servidor | `catalogosBD.js.Get_tipo_motivos_reverso_pago` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select id, descripcion as descripcion from cat_tipo_reverso_pago
-- 2
select id, descripcion as descripcion from cat_tipo_reverso_pago
```

</details>

**Combos que lo usan:** remesas/cancelacion-consulta-ordenes-detalle `cboMotivo` · remesas/reverso-consulta-ordenes-detalle `cboMotivo` · remesas-pm/reverso-consulta-ordenes-detalle `cboMotivo`

### catalogo_bancos

**Tipo:** Tabla  
**Filas en BD local:** 23570

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/get_bancos_by_pais` → query inline (routes/ajax-petitions.js:129) | Global | Se recarga al cambiar el país de la cuenta. catalogos.result_bancos nunca se llena en el servidor |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_banco, banco FROM catalogo_bancos where cod_pais = ? and status = 1 order by banco
```

</details>

**Combos que lo usan:** persona-moral/add-beneficiario-pm `cboBanco` · persona-moral/add-beneficiario `cboBanco` · persona-moral/add-datos-bancarios `cboBanco`

### vw_origen_recursos_empresa

**Tipo:** Vista  
**Tablas base:** `cat_origen_recursos_rsk`, `origen_recursos_empresa`, `plantilla_empresa`, `plantilla_niveles`  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/remesas-envio.js:177` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
select a.id as id, a.descripcion from vw_origen_recursos_empresa a where a.id_empresa = ? and a.status = 1 and tipo_producto = ?
```

</details>

**Combos que lo usan:** partials/datos-adicionales-ctr `cboOrigen` · partials/datos-adicionales-ctr `cboIntencion` · partials/datos-adicionales-ctr `cboProposito`

### cat_identificaciones_by_envio

**Tipo:** Tabla  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/identificaciones` → query inline (routes/ajax-petitions.js:290) | Por empresa | IdentificacionValidation-gral.js; IdenticacionValidation.js |

<details><summary>Consultas</summary>

```sql
-- 1
select id, descripcion from cat_identificaciones_by_envio a where a.cod_empresa = ? and a.status = 1 
```

</details>

**Combos que lo usan:** partials/ctrl-identificacion-gral `cboIdentificacion{{idControl}}` · partials/identificacionCte-ctr `cboIdentificacion`

### cat_momentovalidacion

**Tipo:** Tabla  
**Filas en BD local:** 7

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/GetMomentoValidacion` → `catalogosBD_pld.js.Cat_momento_validacion` (routes/ajax-petitions.js:284) | Global | Cascada por esquema |
| 2 | Servidor | `catalogosBD_pld.js.Cat_momento_validacion` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
Select idMomento as id, descripcion from cat_momentovalidacion where cod_esquema = ? order by orden asc
-- 2
Select idMomento as id, descripcion from cat_momentovalidacion where cod_esquema = ? order by orden asc
```

</details>

**Combos que lo usan:** pld/listado-reglas `cboMomento` · pld/modificacion-regla `cboMomento`

### cat_numero_empleados

**Tipo:** Tabla  
**Filas en BD local:** 4

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_numero_empleados` | Global | vía GetCatalogosGenerales() |

<details><summary>Consultas</summary>

```sql
-- 1
Select id_no_empleados as id, descripcion FROM cat_numero_empleados
```

</details>

**Combos que lo usan:** partials/persona-moral/ctrl-datos-generales `cboNoEmpleados` · persona-moral/add-beneficiario-pm `cboNoEmpleados`

### cat_periodos_validacion_perfil

**Tipo:** Tabla  
**Filas en BD local:** 3

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 2 lugar(es): `routes/perfiles.js:63`, `routes/perfiles-pm.js:63` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select id_periodo as id, descripcion from cat_periodos_validacion_perfil
```

</details>

**Combos que lo usan:** perfil/config-perfil `cboPeriodoEjecucion` · perfil-pm/config-perfil `cboPeriodoEjecucion`

### cat_status_buzon

**Tipo:** Tabla  
**Filas en BD local:** 3

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 2 lugar(es): `routes/operaciones-buzon.js:138`, `routes/operaciones-buzon.js:55` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
Select id_status as id, descripcion from cat_status_buzon
```

</details>

**Combos que lo usan:** pld/buzon-ReporteDetalle `cboStatus` · pld/buzon-busqueda `cboStatus`

### cat_status_pld

**Tipo:** Tabla  
**Filas en BD local:** 2

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 2 lugar(es): `routes/pld.js:134`, `routes/pld.js:1277` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
Select idStatus as id, descripcion from cat_status_pld
```

</details>

**Combos que lo usan:** pld/listado-reglas `cboStatus` · pld/modificacion-regla `cboStatus`

### cat_tipo_lista_interna

**Tipo:** Tabla  
**Filas en BD local:** 7

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.Cat_tipo_lista_interna` | Global | routes/pld.js: /pld/add-person-list/add y /edit (res.render(page,…)) |

<details><summary>Consultas</summary>

```sql
-- 1
Select cod_lista as id, descripcion from cat_tipo_lista_interna order by cod_lista
```

</details>

**Combos que lo usan:** pld/add-nueva-persona `cboTipoLista` · pld/consulta-persona-bloqueada `cboTipoLista`

### cat_tipo_operacion_pld

**Tipo:** Tabla  
**Filas en BD local:** 3

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 2 lugar(es): `routes/operaciones-buzon.js:138`, `routes/operaciones-buzon.js:55` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
Select cod_tipo as id, descripcion from cat_tipo_operacion_pld
```

</details>

**Combos que lo usan:** pld/buzon-ReporteDetalle `cboCategoria` · pld/buzon-busqueda `cboCategoria`

### cat_tipo_regla_pld

**Tipo:** Tabla  
**Filas en BD local:** 6

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 2 lugar(es): `routes/pld.js:134`, `routes/pld.js:1277` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
Select idtipoRegla as id, descripcion from cat_tipo_regla_pld
```

</details>

**Combos que lo usan:** pld/listado-reglas `cboTipoRegla` · pld/modificacion-regla `cboTipoRegla`

### empresas

**Tipo:** Tabla  
**Filas en BD local:** 3

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/remesas-envio.js:120` | Por empresa |  |
| 2 | Servidor | query inline en 1 lugar(es): `routes/authentication.js:40` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
Select idEmpresa, nombre from empresas where idEmpresa = ?
-- 2
Select idEmpresa, nombre from empresas where idEmpresa<>?
```

</details>

**Combos que lo usan:** remesas/new-remesa `cboTransmisor` · seleccion-empresa `cboEmpresa`

### pais_divisa_by_corresponsal

**Tipo:** Tabla  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/paises-agente` → `catalogosBD.js.Cat_paises_envio_by_empresa`, `catalogosBD.js.Get_paises_by_correponsal_envio` (routes/ajax-petitions.js:40) | Por empresa | Llamado desde remesas/new-remesa.hbs; ajx-dom-dest.js |

<details><summary>Consultas</summary>

```sql
-- 1
SELECT GROUP_CONCAT(DISTINCT cod_pais SEPARATOR '|') AS paises FROM pais_divisa_by_corresponsal WHERE cod_empresa = ?
```

</details>

**Combos que lo usan:** partials/Cotizacion/ctrl-cotizacion-online `cboPaisONL` · partials/domicilio-destino `cboPais`

### plantilla_recibos

**Tipo:** Tabla  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_recibos_plantilla` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_plantilla as id, nombre_plantilla as descripcion from plantilla_recibos where cod_empresa = ? order by nombre_plantilla
```

</details>

**Combos que lo usan:** catalogos/add-remesador `cboPlantillaRecibo` · catalogos/add-sucursal `cboPlantillaRecibo`

### pm_cat_origen_patrimonio

**Tipo:** Tabla  
**Filas en BD local:** 3

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_origen_patrimonio_pm` | Global | vía GetCatalogosGenerales() |

<details><summary>Consultas</summary>

```sql
-- 1
select id, descripcion from pm_cat_origen_patrimonio order by id asc
```

</details>

**Combos que lo usan:** persona-moral/add-accionista `cboPatrimonio` · persona-moral/add-propietario `cboPatrimonio`

### reportreg_cat_tipo_reporte

**Tipo:** Tabla  
**Filas en BD local:** 3

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_tipo_reporte` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_reporte as id, descripcion from reportreg_cat_tipo_reporte
```

</details>

**Combos que lo usan:** pld/add-reporte-regulatorio `cboTipoReporte` · pld/reporte-regulatorio `cboTipoReporte`

### reportreg_organo_supervisor

**Tipo:** Tabla  
**Filas en BD local:** 3

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_organo_supervisor` | Global |  |
| 2 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_organo_supervisor_for_agentes` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select id_organo as id, descripcion from reportreg_organo_supervisor
-- 2
select id_organo_sec as id, descripcion from reportreg_organo_supervisor where descripcion = ?
```

</details>

**Combos que lo usan:** pld/add-reporte-regulatorio `cboOrgano` · pld/reporte-agentes-relacionados `cboOrgano`

### usp_get_paises_envio_by_empresa

**Tipo:** SP  
**Qué hace el SP:** Lee `parametros_by_empresa` (llave `cotizacionbypais`). Si está activo: `cat_paises` ∩ `pais_divisa_by_corresponsal` ∩ corresponsales activos no-PM; si no: todo `cat_paises`. En ambos casos excluye `paises_empresa_gafi` y `paises_empresa_rfp`.

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/paises-agente` → `catalogosBD.js.Cat_paises_envio_by_empresa`, `catalogosBD.js.Get_paises_by_correponsal_envio` (routes/ajax-petitions.js:40) | Por empresa | Llamado desde remesas/new-remesa.hbs; ajx-dom-dest.js |

<details><summary>Consultas</summary>

```sql
-- 1
call usp_get_paises_envio_by_empresa(?)
```

</details>

**Combos que lo usan:** partials/Cotizacion/ctrl-cotizacion-online `cboPaisONL` · partials/domicilio-destino `cboPais`

### vw_agentes_sucursales

**Tipo:** Vista  
**Tablas base:** `agentes_relacionados`, `agentes_sucursales`, `cat_actividad_sucursal`, `cat_paises`, `cat_tipo_servicio`, `vw_asentamientos_spmx`  
**Filas en BD local:** 4

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_sucursales_empresa` | Por empresa |  |
| 2 | AJAX | `/ajx/get-sucursales-cb` → `catalogosBD.js.Cat_sucursales_empresa_catalogo` (routes/ajax-petitions.js:313) | Por empresa | EnvioIndividualValidation.js |

<details><summary>Consultas</summary>

```sql
-- 1
select * from vw_agentes_sucursales where cod_empresa = ?
-- 2
select cod_sucursal as id, nombre as descripcion from vw_agentes_sucursales where cod_empresa = ?
```

</details>

**Combos que lo usan:** partials/upload-ctr-pm-envios `cboSucursal` · persona-moral/envio-individual `cboSucursalDestino`

### vw_clientes_pm_all

**Tipo:** Vista  
**Tablas base:** `clientes`, `clientes_pm`  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/get_datos_cliente_pm` → `catalogosBD.js.Get_pm_beneficiarios_all` (routes/ajax-petitions.js:530) | Por empresa | EnvioIndividualValidation.js; depende del cliente PM; EnvioValidationV2-pm.js; depende del cliente PM |

<details><summary>Consultas</summary>

```sql
-- 1
select concat(cod_tipo,'|',id) as id, descripcion from vw_clientes_pm_all where cod_empresa = ? and cod_subempresa = ? order by descripcion asc
```

</details>

**Combos que lo usan:** persona-moral/envio-individual `cboBeneficiario` · remesas-pm/new-remesa-paso2 `cboBeneficiario`

### vw_producto_empresa_perfil

**Tipo:** Vista  
**Tablas base:** `productos_empresa_perfil`  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/perfiles-pm.js:63` | Por empresa |  |
| 2 | Servidor | `routes/perfiles.js / perfiles-pm.js (arregloCatalogos)` | Por empresa | Un combo por campo del perfil inicial (vw_cat_campos_perfil_inicial); campo 1 → productos, 2 → nº operaciones, 3 → rangos de monto |

<details><summary>Consultas</summary>

```sql
-- 1
select id, id_elemento, descripcion from vw_producto_empresa_perfil where cod_empresa = ? and tipo = ? order by id asc
-- 2
select id, id_elemento, descripcion from vw_producto_empresa_perfil where cod_empresa = ? and tipo = ? order by id asc
```

</details>

**Combos que lo usan:** partials/ctrl-parametros-perfil-inicial `cboTipoproductoParam` · partials/ctrl-perfil-inicial `cboRiesgo{{id_campo}}`

### (proveedor de remesas)

**Tipo:** Proveedor

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Proveedor | `Send.service.consultar_datos_adicionales → handler.campos_adicionales` | — | Combos dinámicos definidos por el proveedor de remesas (dataSource/dataSource_value/dataSource_text). El proveedor local LC solo define un campo de texto (CLABE); no hay combos activos hoy. |

**Combos que lo usan:** partials/ctrl_campos_adicionales_envio `{{field}}`

### actividad_empresa

**Tipo:** Tabla  
**También consulta:** `cat_actividad_economica` (1414 filas)  
**Filas en BD local:** 167

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/remesas-envio.js:177` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
select a.cod_actividad as id, b.descripcion as descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and b.status = 1
```

</details>

**Combos que lo usan:** partials/datos-adicionales-ctr `cboActividad`

### cat_actividad_sucursal

**Tipo:** Tabla  
**Filas en BD local:** 3

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_actividad_sucursal` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_actividad as id, descripcion as descripcion from cat_actividad_sucursal
```

</details>

**Combos que lo usan:** catalogos/add-sucursal `cboActividad`

### cat_carga_tipo_documento

**Tipo:** Tabla  
**Filas en BD local:** 47

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | AJAX | `/ajx/upload/gettipoDocumento` → `catalogosBD.js.Get_Tipo_Documento` (routes/document-manager.js:102) | Global | El {{#each result_documentos}} del parcial no recibe datos; se llena por AJAX |

<details><summary>Consultas</summary>

```sql
-- 1
select id, tipo_documento as descripcion from cat_carga_tipo_documento
```

</details>

**Combos que lo usan:** partials/ctrl-upload-document `cboDocumento`

### cat_entidades_nacimiento_curp

**Tipo:** Tabla  
**Filas en BD local:** 33

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_entidades_nacimiento_curp` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select id,descripcion from cat_entidades_nacimiento_curp order by orden asc
```

</details>

**Combos que lo usan:** miscelaneos/consulta-curp `cboEntidadNacimiento`

### cat_intencion_fondos

**Tipo:** Tabla  
**Filas en BD local:** 4

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_intencion_fondos` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select id, descripcion from cat_intencion_fondos
```

</details>

**Combos que lo usan:** partials/datos-adicionales-ctr `cboIntencion`

### cat_origen_recursos_rsk

**Tipo:** Tabla  
**Filas en BD local:** 6

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_origen_recursos_pm_pf` | Global | vía GetCatalogosGenerales() |

<details><summary>Consultas</summary>

```sql
-- 1
select id_origen as id, descripcion from cat_origen_recursos_rsk where id_origen <> 0 order by id asc
```

</details>

**Combos que lo usan:** persona-moral/add-apoderado-legal `cboOrigenRecursosApoderado`

### operaciones_empresa_perfil_transaccional

**Tipo:** Tabla  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `routes/perfiles.js / perfiles-pm.js (arregloCatalogos)` | Por empresa | Un combo por campo del perfil inicial (vw_cat_campos_perfil_inicial); campo 1 → productos, 2 → nº operaciones, 3 → rangos de monto |

<details><summary>Consultas</summary>

```sql
-- 1
select id_nivel as id, concat(rango_inferior, ' a ', rango_superior) as descripcion from operaciones_empresa_perfil_transaccional where cod_empresa = ? and tipo = ? order by id asc
```

</details>

**Combos que lo usan:** partials/ctrl-perfil-inicial `cboRiesgo{{id_campo}}`

### plantilla_nivel_riesgo

**Tipo:** Tabla  
**Filas en BD local:** 4

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/riesgos.js:40` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select id,nombre from plantilla_nivel_riesgo order by nombre asc
```

</details>

**Combos que lo usan:** riesgos/config-niveles `cboRiesgo`

### rangos_empresa_perfil_transaccional

**Tipo:** Tabla  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `routes/perfiles.js / perfiles-pm.js (arregloCatalogos)` | Por empresa | Un combo por campo del perfil inicial (vw_cat_campos_perfil_inicial); campo 1 → productos, 2 → nº operaciones, 3 → rangos de monto |

<details><summary>Consultas</summary>

```sql
-- 1
select id_nivel as id, concat(rango_inferior, ' a ', rango_superior) as descripcion from rangos_empresa_perfil_transaccional where cod_empresa = ? and tipo = ? order by id asc
```

</details>

**Combos que lo usan:** partials/ctrl-perfil-inicial `cboRiesgo{{id_campo}}`

### reportreg_cat_instrumento

**Tipo:** Tabla  
**Filas en BD local:** 10

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_instrumento` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_instrumento as id, descripcion from reportreg_cat_instrumento
```

</details>

**Combos que lo usan:** pld/add-registro-reporteregulatorio `cboInstrumento`

### reportreg_cat_periodo

**Tipo:** Tabla  
**Filas en BD local:** 4

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_periodo` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_periodo as id, descripcion from reportreg_cat_periodo
```

</details>

**Combos que lo usan:** pld/add-reporte-regulatorio `cboPeriodoMes`

### reportreg_cat_tipo_moneda

**Tipo:** Tabla  
**Filas en BD local:** 123

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_divisa` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_moneda as id, descripcion as descripcion from reportreg_cat_tipo_moneda where status = 1 order by cod_moneda asc
```

</details>

**Combos que lo usan:** pld/add-registro-reporteregulatorio `cboDivisa`

### reportreg_cat_tipo_operacion

**Tipo:** Tabla  
**Filas en BD local:** 40

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_tipo_operacion` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_tipo_operacion as id, descripcion from reportreg_cat_tipo_operacion
```

</details>

**Combos que lo usan:** pld/add-registro-reporteregulatorio `cboTipoOperacion`

### tipo_empleado_perfiles

**Tipo:** Tabla  
**También consulta:** `cat_perfiles` (27 filas)  
**Filas en BD local:** 26

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/catalogos-empleados.js:133` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select a.id_perfil, b.descripcion from tipo_empleado_perfiles a inner join cat_perfiles b on (b.id_perfil = a.id_perfil ) where cod_tipo_empleado = ?
```

</details>

**Combos que lo usan:** catalogos/add-empleado `cboPerfil`

### usp_get_paises_envio_pm_by_empresa

**Tipo:** SP  
**Qué hace el SP:** Lee `parametros_by_empresa` (llave `cotizacionbypaispm`). Si está activo: `cat_paises` filtrado por `remesadores_paises` (tipo E) del transmisor; si no: todo `cat_paises`. Excluye `paises_empresa_gafi` y `paises_empresa_rfp`.

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_paises_envio_pm_by_empresa` | Por empresa | datasource = result_paises (routes/remesas-pm/remesas-envio.js → get_paises_validos_envio) |

<details><summary>Consultas</summary>

```sql
-- 1
call usp_get_paises_envio_pm_by_empresa(?)
```

</details>

**Combos que lo usan:** partials/Cotizacion-pm/ctrl-cotizacion-online `cboPaisONL`

### usp_get_transmisores_by_perfil

**Tipo:** SP  
**Qué hace el SP:** Devuelve 2 opciones fijas (TR00000 “Empleado de transmisor propio”, AG00000 “Empleado de agente relacionado”) + una por cada `empresa_remesadores` con `isPM = 1` de la empresa.

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_transmisores_by_perfil` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
call usp_get_transmisores_by_perfil(?)
```

</details>

**Combos que lo usan:** catalogos/add-empleado `cboTipoEmpleado`

### usp_getCatalogosParaReglas

**Tipo:** SP  
**Qué hace el SP:** Hoy devuelve `cat_actividad_economica` (status = 1).

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/pld.js:1277` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
call usp_getCatalogosParaReglas(?)
```

</details>

**Combos que lo usan:** pld/modificacion-regla `cboPlantillaAdd`

### vw_cat_actividad_economica

**Tipo:** Vista  
**Tablas base:** `cat_actividad_economica`  
**Filas en BD local:** 1415

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD_pld.js.ReportesReg_Cat_actividad_economica` | Global |  |

<details><summary>Consultas</summary>

```sql
-- 1
select cod_actividad as id, descripcion from vw_cat_actividad_economica
```

</details>

**Combos que lo usan:** pld/add-registro-reporteregulatorio `cboActividad`

### vw_parentesco_empresa

**Tipo:** Vista  
**Tablas base:** `cat_parentesco`, `parentesco_empresa`, `plantilla_empresa`, `plantilla_niveles`  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_parentesco` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
select a.id, a.descripcion from vw_parentesco_empresa a where a.id_empresa = ? and a.status = 1
```

</details>

**Combos que lo usan:** partials/datos-adicionales-ctr `cboParentesco`

### vw_perfiles_by_usuario

**Tipo:** Vista  
**Tablas base:** `cat_perfiles`, `empresas`, `tipo_empleado_perfiles`  
**Filas en BD local:** 27

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/catalogos-empleados.js:225` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
select * from vw_perfiles_by_usuario where cod_empresa = ? and cod_tipo_empleado = ?
```

</details>

**Combos que lo usan:** catalogos/add-empleado `cboPerfil`

### vw_riesgos_cat_destino_recursos_empresa

**Tipo:** Vista  
**Tablas base:** `cat_destino_recursos`, `plantilla_empresa`, `plantilla_niveles`, `riesgos_cat_destino_recursos_empresa`  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_propositos_pm` | Por empresa | vía GetCatalogosGeneralesEnvio() |

<details><summary>Consultas</summary>

```sql
-- 1
select id, descripcion from vw_riesgos_cat_destino_recursos_empresa where id_empresa = ? order by descripcion asc
```

</details>

**Combos que lo usan:** remesas-pm/new-remesa-paso2 `cboProposito`

### vw_riesgos_cat_parentesco_empresa

**Tipo:** Vista  
**Tablas base:** `cat_parentesco_relacion`, `plantilla_empresa`, `plantilla_niveles`, `riesgos_cat_parentesco_empresa`  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | `catalogosBD.js.Cat_relacion_empresas` | Por empresa | vía GetCatalogosGeneralesEnvio() |

<details><summary>Consultas</summary>

```sql
-- 1
select a.id, a.descripcion from vw_riesgos_cat_parentesco_empresa a where a.id_empresa = ?
```

</details>

**Combos que lo usan:** remesas-pm/new-remesa-paso2 `cboParentesco`

### vw_transmisores_permitidos_envio

**Tipo:** Vista  
**Tablas base:** `empresa_remesadores`, `remesadores_paises`  
**Filas en BD local:** 0

| # | Mecanismo | Acceso (función / endpoint) | Alcance | Nota |
|---|---|---|---|---|
| 1 | Servidor | query inline en 1 lugar(es): `routes/remesas-envio.js:33` | Por empresa |  |

<details><summary>Consultas</summary>

```sql
-- 1
select * from vw_transmisores_permitidos_envio where cod_empresa = ?
```

</details>

**Combos que lo usan:** remesas/new-remesa `cboTransmisor`

---

## 4. Inventario por pantalla

Ordenado por carpeta de vistas. Para los parciales (`partials/`) se indica en qué pantallas se incluyen. Los IDs con `{{idControl}}` son plantillas: el parcial se repite con distinto sufijo.

### catalogos

#### `catalogos/add-agente.hbs`

Rutas: `ALL /mantenimiento/agentes/add`, `ALL /mantenimiento/agentes/edit`, `POST /mantenimiento/agentes/addAgenteProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoPersona` | Tipo | 116 | Estático | PF=PERSONA FISICA, PM=PERSONA MORAL |
| `cboPaisNacimiento` | Pais de Nacimiento | 169 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_paises` |
| `cboNacionalidad` | Nacionalidad | 182 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_nacionalidad` |
| `cboStatus` | Estatus | 195 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboActividad` | Actividad Mercantil | 222 | Servidor | [`cat_actividad_economica`](#cat_actividad_economica) — `catalogosBD.js.Cat_actividad_economica` |
| `cboParticipa` | ¿Participa en reporte de sucursales? | 242 | Estático | 1=SI, 0=NO |
| `cboTipoPersona2` | Tipo de Persona | 260 | Estático | RIF=REGIMEN DE INCORPORACION FISCAL, PFAE=PERSONA FISICA CON ACTIVIDAD EMPRESARIAL |
| `cboStatus` | Estatus | 331 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboParticipa` | ¿Participa en reporte de sucursales? | 350 | Estático | 1=SI, 0=NO |
| `cboDivisa` | Divisa | 387 | Estático | USD=DOLARES, MXN=PESOS MEXICANOS |
| `cboPlantillaAdd` | Nivel de Riesgo | 405 | Servidor | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |

#### `catalogos/add-corresponsal.hbs`

Rutas: `ALL /mantenimiento/corresponsales/add`, `ALL /mantenimiento/corresponsales/edit`, `POST /mantenimiento/corresponsales/addCorresponsalProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisNacimiento` | Pais de Nacimiento | 139 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_paises` |
| `cboNacionalidad` | Nacionalidad | 152 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_nacionalidad` |
| `cboStatus` | Estatus | 165 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboActividad` | Actividad Mercantil | 192 | Servidor | [`cat_actividad_economica`](#cat_actividad_economica) — `catalogosBD.js.Cat_actividad_economica` |
| `cboTipoPersona2` | Tipo de Persona | 213 | Estático | RIF=REGIMEN DE INCORPORACION FISCAL, PFAE=PERSONA FISICA CON ACTIVIDAD EMPRESARIAL |
| `cboStatus` | Estatus | 284 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboParticipa` | ¿Participa en reporte de sucursales? | 303 | Estático | 1=SI, 0=NO |
| `cboDivisa` | Divisa | 340 | Estático | USD=DOLARES, MXN=PESOS MEXICANOS |
| `cboPlantillaAdd` | Nivel de Riesgo | 358 | Servidor | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |

#### `catalogos/add-empleado.hbs`

Rutas: `GET /mantenimiento/empleados/add`, `POST /mantenimiento/empleados/addEmpleadosProcess`, `ALL /mantenimiento/empleados/edit`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatus` | Estatus | 95 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboTipoEmpleado` | Tipo de Empleado | 144 | Servidor | [`usp_get_transmisores_by_perfil`](#usp_get_transmisores_by_perfil) — `catalogosBD.js.Cat_transmisores_by_perfil` |
| `cboAgente` | Agente Relacionado | 157 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — query inline |
| `cboNotificaEmail` | Recibe Notificación PLD | 176 | Estático | 0=NO, 1=SI |
| `cboPerfil` | Perfil | 209 | Servidor | [`tipo_empleado_perfiles`](#tipo_empleado_perfiles) + [`cat_perfiles`](#cat_perfiles) — query inline<br/>[`vw_perfiles_by_usuario`](#vw_perfiles_by_usuario) — query inline |
| `cboSucursal` | Sucursal | 222 | Servidor + AJAX | [`agentes_sucursales`](#agentes_sucursales) — query inline<br/>[`agentes_sucursales`](#agentes_sucursales) — query inline<br/>[`agentes_sucursales`](#agentes_sucursales) — `/mantenimiento/empleados/ajx/loadSucursales` |
| `cboStatusUsuario` | Estatus | 251 | Estático | 1=ACTIVO, 0=INACTIVO |

#### `catalogos/add-empresa.hbs`

Rutas: `GET /mantenimiento/empresas/add`, `ALL /mantenimiento/empresas/edit`, `POST /mantenimiento/empresas/addEmpresaProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboActividad` | Actividad Económica | 71 | Servidor | [`cat_actividad_economica`](#cat_actividad_economica) — `catalogosBD.js.Cat_actividad_economica` |
| `cboStatus` | Estatus | 164 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboOperaPersonaMoral` | ¿Va a operar con clientes Persona Morales? | 192 | Estático | N=NO, S=SI |
| `cboPlantillaAdd` | Nivel de Riesgo | 204 | Servidor | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |

#### `catalogos/add-remesador.hbs`

Rutas: `GET /mantenimiento/remesador/add`, `ALL /mantenimiento/remesadores/edit`, `POST /mantenimiento/agentes/addRemesadorProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatus` | Estatus | 98 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboDivisaProducto` | Divisa | 118 | Estático | USD=DOLARES, MXN=PESOS MEXICANOS |
| `cboDivisaComision` | Divisa de Comisión | 136 | Estático | USD=DOLARES, MXN=PESOS MEXICANOS |
| `cboPlantillaAdd` | Nivel de Riesgo | 151 | Servidor | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `cboPlantillaRecibo` | Plantillas | 233 | Servidor | [`plantilla_recibos`](#plantilla_recibos) — `catalogosBD.js.Cat_recibos_plantilla` |

#### `catalogos/add-sucursal.hbs`

Rutas: `GET /mantenimiento/sucursales/add`, `POST /mantenimiento/sucursales/addSucursalProcess`, `ALL /mantenimiento/sucursales/edit`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboAgente` | Agente Relacionado | 130 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — query inline |
| `cboTipo` | Tipo | 158 | Estático | M=MATRIZ, S=SUCURSAL, T=TERCEROS |
| `cboStatus` | Estatus | 172 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboActividad` | Actividad | 185 | Servidor | [`cat_actividad_sucursal`](#cat_actividad_sucursal) — `catalogosBD.js.Cat_actividad_sucursal` |
| `cboZona` | ¿Esta en zona fronteriza? | 213 | Estático | 0=NO, 1=SI |
| `cboPlantillaRecibo` | Plantillas | 402 | Servidor | [`plantilla_recibos`](#plantilla_recibos) — `catalogosBD.js.Cat_recibos_plantilla` |

#### `catalogos/agentes.hbs`

Rutas: `GET /mantenimiento/agentes`, `POST /mantenimiento/findAgentes`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoServicioAgente` | Selecciona el tipo de servicio con el que operará el agente | 174 | Estático | 02=ENTREGA EN EFECTIVO, 03=DEPOSITO |

#### `catalogos/corresponsales.hbs`

Rutas: `GET /mantenimiento/corresponsales`, `POST /mantenimiento/findCorresponsales`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoServicioAgente` | Selecciona el tipo de servicio con el que operará el agente | 174 | Estático | 02=ENTREGA EN EFECTIVO, 03=DEPOSITO |

#### `catalogos/empleado.hbs`

Rutas: `GET /mantenimiento/empleados`, `POST /mantenimiento/findEmpleados`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoEmpleado` | Tipo de Empleado | 37 | Estático | TR=EMPLEADO DE TRANSMISOR (PROPIO), AG=EMPLEADO DE AGENTE RELACIONADO |
| `cboAgente` | Agente Relacionado | 48 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — query inline |
| `cboSucursal` | Sucursal | 60 | Servidor + AJAX | [`agentes_sucursales`](#agentes_sucursales) — query inline<br/>[`agentes_sucursales`](#agentes_sucursales) — `/mantenimiento/empleados/ajx/loadSucursales` |
| `optStatus` | Status | 87 | Estático | 1=Activos, 0=Inactivos |

#### `catalogos/sucursales.hbs`

Rutas: `GET /mantenimiento/sucursales`, `POST /mantenimiento/findSucursales`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboAgente` | Agente Relacionado | 97 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — query inline |
| `optStatus` | Status | 120 | Estático | 1=Activos, 0=Inactivos |

### cliente

#### `cliente/detalle-cliente-envios.hbs`

Rutas: `ALL /pld/detalleRemitentePF`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisNacimiento` | Pais de Nacimiento | 410 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboNacionalidad` | Nacionalidad | 424 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboGenero` | Género | 439 | Servidor | [`cat_genero`](#cat_genero) — `catalogosBD.js.Cat_genero` |
| `cboEmision` |  | 603 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboAnioBusqueda` |  | 671 | Código | JS — `catalogosBD.js.Get_anios` |

#### `cliente/detalle-cliente.hbs`

Rutas: `ALL /pld/detalleRemitente`, `ALL /pld/detalleBeneficiario`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisNacimiento` | Pais de Nacimiento | 410 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboNacionalidad` | Nacionalidad | 424 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboGenero` | Género | 439 | Servidor | [`cat_genero`](#cat_genero) — `catalogosBD.js.Cat_genero` |
| `cboEmision` |  | 603 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboAnioBusqueda` |  | 671 | Código | JS — `catalogosBD.js.Get_anios` |

### logs

#### `logs/logs-remesadores-envios.hbs`

Rutas: `GET /logs/logs-remesadores-envios`, `POST /logs/consulta-remesa-envios`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboCorresponsal` | Corresponsal | 37 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — `catalogosBD.js.Get_corresponsales_logs` |

#### `logs/logs-remesadores.hbs`

Rutas: `GET /logs/logs-remesadores`, `POST /logs/consulta-remesa`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTransmisor` | Transmisor | 37 | Servidor | [`empresa_remesadores`](#empresa_remesadores) — `catalogosBD.js.Get_tansmisores_logs` |

### miscelaneos

#### `miscelaneos/consulta-curp.hbs`

Rutas: `GET /misc/consulta-curp`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboGenero` | Género | 79 | Estático | H=HOMBRE, M=MUJER, X=NO BINARIO |
| `cboEntidadNacimiento` | Entidad de Nacimiento | 98 | Servidor | [`cat_entidades_nacimiento_curp`](#cat_entidades_nacimiento_curp) — `catalogosBD.js.Cat_entidades_nacimiento_curp` |

#### `miscelaneos/gestion-bancos.hbs`

Rutas: `GET /misc/gestion-bancos`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisBusqueda` | País | 45 | AJAX | [`cat_paises`](#cat_paises) — `/ajx/paises` |

### partials

#### `partials/Cotizacion-pm/ctrl-cotizacion-local.hbs`

⚠️ Parcial **sin uso** (ninguna vista lo incluye).

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboSucursalDestino` | Sucursal Destino | 7 | AJAX | [`agentes_sucursales`](#agentes_sucursales) — `/ajx/sucursales_envios` |

#### `partials/Cotizacion-pm/ctrl-cotizacion-online.hbs`

Parcial incluido en: `remesas-pm/new-remesa.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisONL` | País del destino | 5 | Servidor | [`usp_get_paises_envio_pm_by_empresa`](#usp_get_paises_envio_pm_by_empresa) — `catalogosBD.js.Cat_paises_envio_pm_by_empresa` |
| `cboTipoComision` | Tipo de comision | 47 | Estático | P=POR PORCENTAJE, F=FIJA |

#### `partials/Cotizacion/ctrl-cotizacion-local.hbs`

Parcial incluido en: `remesas/new-remesa.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboSucursalDestino` | Sucursal Destino | 7 | AJAX | [`agentes_sucursales`](#agentes_sucursales) — `/ajx/sucursales_envios` |

#### `partials/Cotizacion/ctrl-cotizacion-online.hbs`

Parcial incluido en: `remesas/new-remesa.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisONL` | País del destino | 5 | AJAX | [`usp_get_paises_envio_by_empresa`](#usp_get_paises_envio_by_empresa) + [`pais_divisa_by_corresponsal`](#pais_divisa_by_corresponsal) — `/ajx/paises-agente` |
| `cboTipoONL` | Tipo | 35 | Estático | ME=Monto a enviar, MR=Monto a recibir |

#### `partials/buscador-ctr.hbs`

Parcial incluido en: `catalogos/agentes.hbs`, `catalogos/corresponsales.hbs`, `catalogos/empresas.hbs`, `catalogos/remesadores.hbs`, `persona-moral/persona-moral.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `optStatus` | Status | 12 | Estático | 1=Activos, 0=Inactivos |

#### `partials/buzon-ctr.hbs`

Parcial incluido en: `catalogos/add-agente.hbs`, `catalogos/add-corresponsal.hbs`, `catalogos/add-empleado.hbs`, `catalogos/add-empresa.hbs`, `catalogos/add-remesador.hbs`, `catalogos/add-sucursal.hbs`, `catalogos/agentes.hbs`, `catalogos/corresponsales.hbs`, `catalogos/empleado.hbs`, `catalogos/empresas.hbs`, `catalogos/remesadores.hbs`, `catalogos/sucursales.hbs`, `cliente/detalle-cliente-envios.hbs`, `cliente/detalle-cliente.hbs`, `configuraciones/plantillas-listado.hbs`, `dashboard/dashboard.hbs`, `logs/dashboard.hbs`, `logs/logs-remesadores-envios.hbs`, `logs/logs-remesadores.hbs`, `miscelaneos/captura-tc.hbs`, `miscelaneos/carga-divisas.hbs`, `miscelaneos/consulta-curp.hbs`, `miscelaneos/consulta-ine.hbs`, `miscelaneos/gestion-bancos.hbs`, `perfil-pm/config-perfil.hbs`, `perfil-pm/config-productos.hbs`, `perfil-pm/config-transacciones.hbs`, `perfil/config-perfil.hbs`, `perfil/config-productos.hbs`, `perfil/config-transacciones.hbs`, `persona-moral/add-accionista.hbs`, `persona-moral/add-accionistas.hbs`, `persona-moral/add-apoderado-legal.hbs`, `persona-moral/add-beneficiario-pm.hbs`, `persona-moral/add-beneficiario.hbs`, `persona-moral/add-datos-adicionales.hbs`, `persona-moral/add-datos-bancarios.hbs`, `persona-moral/add-perfil-transaccional.hbs`, `persona-moral/add-persona-moral.hbs`, `persona-moral/add-propietario.hbs`, `persona-moral/add-prospecto.hbs`, `persona-moral/beneficiarios-by-cliente-pm.hbs`, `persona-moral/beneficiarios.hbs`, `persona-moral/busqueda-beneficiario.hbs`, `persona-moral/calificacion-detalle.hbs`, `persona-moral/envio-individual.hbs`, `persona-moral/envio-masivo.hbs`, `persona-moral/generacion-envios.hbs`, `persona-moral/movimientos.hbs`, `persona-moral/persona-moral.hbs`, `persona-moral/prospecto-carga-documentos.hbs`, `persona-moral/prospecto-pm.hbs`, `pld/add-nueva-persona-disclaimer.hbs`, `pld/add-nueva-persona-masiva.hbs`, `pld/add-nueva-persona.hbs`, `pld/add-registro-reporteregulatorio.hbs`, `pld/add-reporte-regulatorio.hbs`, `pld/bloqueos-clientes-pm.hbs`, `pld/bloqueos-clientes.hbs`, `pld/bloqueos-listado-envios.hbs`, `pld/bloqueos-listado-pm.hbs`, `pld/bloqueos-listado.hbs`, `pld/buzon-ReporteDetalle.hbs`, `pld/buzon-busqueda.hbs`, `pld/cliente-detalle-pm.hbs`, `pld/cliente-detalle.hbs`, `pld/config-campos-obligatorios-persona-pm.hbs`, `pld/config-campos-obligatorios-transacciones-pm.hbs`, `pld/config-campos-obligatorios-transacciones.hbs`, `pld/config-campos-obligatorios.hbs`, `pld/consulta-manual.hbs`, `pld/consulta-persona-bloqueada.hbs`, `pld/listado-reglas.hbs`, `pld/modificacion-regla.hbs`, `pld/paises-gafi.hbs`, `pld/paises-rfp.hbs`, `pld/remesa-detalle-envios.hbs`, `pld/remesa-detalle-pm.hbs`, `pld/remesa-detalle.hbs`, `pld/reporte-agentes-relacionados.hbs`, `pld/reporte-regulatorio-detalle.hbs`, `pld/reporte-regulatorio.hbs`, `remesas-pm/cancelacion-envio-remesa-recibo.hbs`, `remesas-pm/cancelacion-envio-remesa.hbs`, `remesas-pm/consulta-ordenes-detalle-envio.hbs`, `remesas-pm/consulta-ordenes-detalle.hbs`, `remesas-pm/consultas-ordenes-enviadas.hbs`, `remesas-pm/consultas-ordenes.hbs`, `remesas-pm/new-remesa-paso2.hbs`, `remesas-pm/new-remesa-recibo.hbs`, `remesas-pm/new-remesa.hbs`, `remesas-pm/pago-remesa-paso2.hbs`, `remesas-pm/pago-remesa.hbs`, `remesas-pm/reimpresion-detalle.hbs`, `remesas-pm/reimpresion-recibo.hbs`, `remesas-pm/reverso-consulta-ordenes-detalle.hbs`, `remesas-pm/reverso-pago-remesa-recibo.hbs`, `remesas-pm/reverso-pago-remesa.hbs`, `remesas/buzon.hbs`, `remesas/cancelacion-consulta-ordenes-detalle.hbs`, `remesas/cancelacion-envio-remesa-recibo.hbs`, `remesas/cancelacion-envio-remesa.hbs`, `remesas/consulta-ordenes-detalle-envio.hbs`, `remesas/consulta-ordenes-detalle.hbs`, `remesas/consultas-ordenes-enviadas.hbs`, `remesas/consultas-ordenes.hbs`, `remesas/new-remesa-paso2.hbs`, `remesas/new-remesa.hbs`, `remesas/pago-remesa-paso2.hbs`, `remesas/pago-remesa.hbs`, `remesas/reimpresion-detalle.hbs`, `remesas/reimpresion-recibo.hbs`, `remesas/reverso-consulta-ordenes-detalle.hbs`, `remesas/reverso-pago-remesa-recibo.hbs`, `remesas/reverso-pago-remesa.hbs`, `remesas/solicitud-cancelacion-detalle.hbs`, `remesas/solicitudes-cancelacion.hbs`, `reportes/remesas-pm.hbs`, `reportes/remesas.hbs`, `reportes/remesas_enviadas-pm.hbs`, `reportes/remesas_enviadas.hbs`, `riesgos-pm/add-persona-moral.hbs`, `riesgos-pm/beneficiarios-by-cliente-pm.hbs`, `riesgos-pm/movimientos.hbs`, `riesgos/calificacionUsuario.hbs`, `riesgos/config-actividad.hbs`, `riesgos/config-agentes.hbs`, `riesgos/config-canal-vinculacion.hbs`, `riesgos/config-catalogos-envios.hbs`, `riesgos/config-catalogos-pm.hbs`, `riesgos/config-catalogos.hbs`, `riesgos/config-catalogos_old.hbs`, `riesgos/config-divisas.hbs`, `riesgos/config-edades.hbs`, `riesgos/config-estados.hbs`, `riesgos/config-identificaciones.hbs`, `riesgos/config-municipios.hbs`, `riesgos/config-niveles.hbs`, `riesgos/config-origen.hbs`, `riesgos/config-paises.hbs`, `riesgos/config-parentesco.hbs`, `riesgos/config-pep.hbs`, `riesgos/config-perfil.hbs`, `riesgos/config-productos-pm.hbs`, `riesgos/config-productos.hbs`, `riesgos/config-propositos.hbs`, `riesgos/config-remesadores.hbs`, `riesgos/config-tipo-accionistas.hbs`, `riesgos/config-tipo-persona.hbs`, `riesgos/config-tipo-servicios.hbs`, `riesgos/config-transacciones-pm.hbs`, `riesgos/config-transacciones.hbs`, `riesgos/detalleCliente.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboCategoria` | Categoría | 12 | Estático | 1=REPORTE DE OPERACION INUSUAL, 2=REPORTE INTERNA PREOCUPANTE |

#### `partials/ctrl-add-divisa.hbs`

Parcial incluido en: `miscelaneos/carga-divisas.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboAPais` | País | 85 | AJAX | [`cat_paises`](#cat_paises) — `/ajx/paises_all` |
| `cboACorresponsal` | Corresponsal | 98 | AJAX | [`agentes_relacionados`](#agentes_relacionados) — `/ajx/corresponsales` |
| `cboADivisaOrigen` | Divisa Origen | 111 | AJAX | [`cat_divisas`](#cat_divisas) — `/ajx/divisas` |
| `cboADivisaDestino` | Divisa Destino | 122 | AJAX | [`cat_divisas`](#cat_divisas) — `/ajx/divisas` |

#### `partials/ctrl-alta-bancos.hbs`

Parcial incluido en: `miscelaneos/gestion-bancos.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPais` | País | 37 | AJAX | [`cat_paises`](#cat_paises) — `/ajx/paises` |

#### `partials/ctrl-buscador-remesa.hbs`

Parcial incluido en: `reportes/remesas-pm.hbs`, `reportes/remesas.hbs`, `reportes/remesas_enviadas-pm.hbs`, `reportes/remesas_enviadas.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboSucursal` | Sucursal | 60 | Servidor + AJAX | [`agentes_sucursales`](#agentes_sucursales) — query inline<br/>[`agentes_sucursales`](#agentes_sucursales) — `/mantenimiento/empleados/ajx/loadSucursales` |
| `cboTransmisor` | Transmisor | 127 | Servidor | [`empresa_remesadores`](#empresa_remesadores) — query inline |
| `cboAgente` | Agente Relacionado | 142 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — query inline |
| `cboSucursal` | Sucursal | 154 | Servidor + AJAX | [`agentes_sucursales`](#agentes_sucursales) — query inline<br/>[`agentes_sucursales`](#agentes_sucursales) — `/mantenimiento/empleados/ajx/loadSucursales` |
| `cboTransmisor` | Transmisor | 222 | Servidor | [`empresa_remesadores`](#empresa_remesadores) — query inline |
| `cboAgente` | Agente Relacionado | 237 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — query inline |
| `cboSucursal` | Sucursal | 249 | Servidor + AJAX | [`agentes_sucursales`](#agentes_sucursales) — query inline<br/>[`agentes_sucursales`](#agentes_sucursales) — `/mantenimiento/empleados/ajx/loadSucursales` |

#### `partials/ctrl-comportamiento-perfil.hbs`

Parcial incluido en: `cliente/detalle-cliente-envios.hbs`, `cliente/detalle-cliente.hbs`, `riesgos/detalleCliente.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboAnioBusquedaPerfil` |  | 157 | Código | JS — `catalogosBD.js.Get_anios` |

#### `partials/ctrl-cotizacion-local.hbs`

⚠️ Parcial **sin uso** (ninguna vista lo incluye).

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboSucursalDestino` | Sucursal Destino | 7 | AJAX | [`agentes_sucursales`](#agentes_sucursales) — `/ajx/sucursales_envios` |

#### `partials/ctrl-cotizacion-online.hbs`

⚠️ Parcial **sin uso** (ninguna vista lo incluye).

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisONL` | País | 5 | Sin origen (parcial sin uso) | — |
| `cboTipoONL` | Tipo | 18 | Sin origen (parcial sin uso) | — |

#### `partials/ctrl-grafica-perfil.hbs`

Parcial incluido en: `cliente/detalle-cliente-envios.hbs`, `cliente/detalle-cliente.hbs`, `riesgos/detalleCliente.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cbotipografica{{id_control}}` |  | 7 | Estático | column=Columna, line=Linea, area=Área, bar=Barra |
| `cborender{{id_control}}` |  | 15 | Estático | 0=2D, 1=3D |

#### `partials/ctrl-grafica.hbs`

Parcial incluido en: `dashboard/dashboard.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cbotipografica{{id_control}}` |  | 7 | Estático | column=Columna, line=Linea, area=Área, bar=Barra, pie=Pastel |
| `cborender{{id_control}}` |  | 16 | Estático | 0=2D, 1=3D |

#### `partials/ctrl-identificacion-gral.hbs`

Parcial incluido en: `persona-moral/add-accionista.hbs`, `persona-moral/add-apoderado-legal.hbs`, `persona-moral/add-beneficiario.hbs`, `persona-moral/add-propietario.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboIdentificacion{{idControl}}` | Tipo | 17 | AJAX | [`cat_identificaciones_by_envio`](#cat_identificaciones_by_envio) — `/ajx/identificaciones` |
| `cboEmision{{idControl}}` | Pais de Emisión | 79 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_paises` |

#### `partials/ctrl-pais-estado-municipio.hbs`

Parcial incluido en: `persona-moral/add-accionista.hbs`, `persona-moral/add-apoderado-legal.hbs`, `persona-moral/add-beneficiario-pm.hbs`, `persona-moral/add-persona-moral.hbs`, `riesgos-pm/add-persona-moral.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoCtrl{{idControl}}` | Tipo | 12 | Estático | N=NACIONAL, I=EXTRANJERO |
| `cboPaisCtrl{{idControl}}` |  | 23 | AJAX | [`cat_paises`](#cat_paises) — `/ajx/paises` |
| `cboEstadoCtrl{{idControl}}` |  | 32 | AJAX | [`cat_estados_spmx`](#cat_estados_spmx) — `/ajx/estados` |
| `cboMunicipioCtrl{{idControl}}` |  | 48 | AJAX | [`cat_municipios_spmx`](#cat_municipios_spmx) — `/ajx/municipios` |

#### `partials/ctrl-parametros-perfil-inicial.hbs`

Parcial incluido en: `perfil-pm/config-perfil.hbs`, `perfil/config-perfil.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoproductoParam` |  | 99 | Servidor | [`vw_producto_empresa_perfil`](#vw_producto_empresa_perfil) — query inline |
| `cboTipoproductoParam` |  | 259 | Servidor | [`vw_producto_empresa_perfil`](#vw_producto_empresa_perfil) — query inline |

#### `partials/ctrl-perfil-inicial.hbs`

Parcial incluido en: `perfil-pm/config-perfil.hbs`, `perfil/config-perfil.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboRiesgo{{id_campo}}` |  | 39 | Servidor | [`vw_producto_empresa_perfil`](#vw_producto_empresa_perfil) + [`operaciones_empresa_perfil_transaccional`](#operaciones_empresa_perfil_transaccional) + [`rangos_empresa_perfil_transaccional`](#rangos_empresa_perfil_transaccional) — `routes/perfiles.js / perfiles-pm.js (arregloCatalogos)` |
| `cboRiesgo{{id_campo}}` |  | 127 | Servidor | [`vw_producto_empresa_perfil`](#vw_producto_empresa_perfil) + [`operaciones_empresa_perfil_transaccional`](#operaciones_empresa_perfil_transaccional) + [`rangos_empresa_perfil_transaccional`](#rangos_empresa_perfil_transaccional) — `routes/perfiles.js / perfiles-pm.js (arregloCatalogos)` |

#### `partials/ctrl-recibo.hbs`

Parcial incluido en: `configuraciones/plantillas-listado.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoRecibo` | Agente Relacionado | 43 | Servidor | [`cat_tipo_recibo`](#cat_tipo_recibo) — `catalogosBD.js.Cat_tipo_recibo` |

#### `partials/ctrl-upload-document.hbs`

Parcial incluido en: `catalogos/add-agente.hbs`, `catalogos/add-corresponsal.hbs`, `catalogos/add-empleado.hbs`, `catalogos/add-empresa.hbs`, `catalogos/add-remesador.hbs`, `persona-moral/add-accionista.hbs`, `persona-moral/add-apoderado-legal.hbs`, `persona-moral/add-beneficiario-pm.hbs`, `persona-moral/add-beneficiario.hbs`, `persona-moral/add-datos-adicionales.hbs`, `persona-moral/add-datos-bancarios.hbs`, `persona-moral/add-persona-moral.hbs`, `persona-moral/add-propietario.hbs`, `persona-moral/add-prospecto.hbs`, `persona-moral/prospecto-carga-documentos.hbs`, `pld/add-nueva-persona.hbs`, `pld/buzon-ReporteDetalle.hbs`, `pld/cliente-detalle.hbs`, `pld/remesa-detalle-envios.hbs`, `pld/remesa-detalle-pm.hbs`, `pld/remesa-detalle.hbs`, `remesas-pm/consulta-ordenes-detalle-envio.hbs`, `remesas-pm/consulta-ordenes-detalle.hbs`, `remesas-pm/new-remesa-paso2.hbs`, `remesas-pm/pago-remesa-paso2.hbs`, `riesgos-pm/add-persona-moral.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboDocumento` | Tipo de Documento | 318 | AJAX | [`cat_carga_tipo_documento`](#cat_carga_tipo_documento) — `/ajx/upload/gettipoDocumento` |

#### `partials/ctrl_campos_adicionales_envio.hbs`

Parcial incluido en: `remesas/new-remesa-paso2.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `{{field}}` |  | 17 | Proveedor | proveedor — `Send.service.consultar_datos_adicionales → handler.campos_adicionales` |

#### `partials/datos-adicionales-ctr.hbs`

Parcial incluido en: `remesas/new-remesa-paso2.hbs`, `remesas/pago-remesa-paso2.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboActividad` | Actividad Económica | 23 | Servidor | [`actividad_empresa`](#actividad_empresa) + [`cat_actividad_economica`](#cat_actividad_economica) — query inline |
| `cboParentesco` | Parentesco con el | 37 | Servidor | [`vw_parentesco_empresa`](#vw_parentesco_empresa) — `catalogosBD.js.Cat_parentesco` |
| `cboOrigen` | Origen de los recursos | 53 | Servidor | [`vw_origen_recursos_empresa`](#vw_origen_recursos_empresa) — query inline<br/>[`vw_propositos_empresa`](#vw_propositos_empresa) — query inline |
| `cboIntencion` | Destino de los recursos | 66 | Servidor | [`vw_origen_recursos_empresa`](#vw_origen_recursos_empresa) — query inline<br/>[`vw_propositos_empresa`](#vw_propositos_empresa) — query inline |
| `cboProposito` | Destino de los recursos | 80 | Servidor | [`vw_origen_recursos_empresa`](#vw_origen_recursos_empresa) — query inline<br/>[`vw_propositos_empresa`](#vw_propositos_empresa) — query inline |
| `cboIntencion` | Destino de los recursos | 97 | Servidor | [`cat_intencion_fondos`](#cat_intencion_fondos) — `catalogosBD.js.Cat_intencion_fondos` |

#### `partials/detalle-catalogo-ctr.hbs`

Parcial incluido en: `riesgos/config-actividad.hbs`, `riesgos/config-agentes.hbs`, `riesgos/config-canal-vinculacion.hbs`, `riesgos/config-divisas.hbs`, `riesgos/config-edades.hbs`, `riesgos/config-estados.hbs`, `riesgos/config-identificaciones.hbs`, `riesgos/config-municipios.hbs`, `riesgos/config-origen.hbs`, `riesgos/config-paises.hbs`, `riesgos/config-parentesco.hbs`, `riesgos/config-perfil.hbs`, `riesgos/config-propositos.hbs`, `riesgos/config-remesadores.hbs`, `riesgos/config-tipo-accionistas.hbs`, `riesgos/config-tipo-persona.hbs`, `riesgos/config-tipo-servicios.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPlantilla` |  | 482 | Sesión + Servidor | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline<br/>[`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `cboStatus` |  | 492 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboPlantillaAdd` |  | 542 | Sesión + Servidor | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline<br/>[`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `cboPlantillaAdd` |  | 585 | Sesión + Servidor | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline<br/>[`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |

#### `partials/domicilio-destino.hbs`

Parcial incluido en: `remesas/new-remesa.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPais` | País | 25 | AJAX | [`usp_get_paises_envio_by_empresa`](#usp_get_paises_envio_by_empresa) + [`pais_divisa_by_corresponsal`](#pais_divisa_by_corresponsal) — `/ajx/paises-agente` |
| `cboEstado` | Estado | 37 | AJAX | [`agentes_sucursales`](#agentes_sucursales) + [`cat_estados_spmx`](#cat_estados_spmx) — `/ajx/estados-envios` |
| `cboMunicipio` | Municipio | 56 | AJAX | [`agentes_sucursales`](#agentes_sucursales) + [`cat_municipios_spmx`](#cat_municipios_spmx) — `/ajx/municipios_envios` |

#### `partials/domicilio.hbs`

Parcial incluido en: `catalogos/add-agente.hbs`, `catalogos/add-corresponsal.hbs`, `catalogos/add-empleado.hbs`, `catalogos/add-empresa.hbs`, `catalogos/add-sucursal.hbs`, `cliente/detalle-cliente-envios.hbs`, `cliente/detalle-cliente.hbs`, `remesas/new-remesa-paso2.hbs`, `remesas/pago-remesa-paso2.hbs`, `riesgos/detalleCliente.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPais` | País | 59 | AJAX | [`cat_paises`](#cat_paises) — `/ajx/paises` |
| `cboEstado` | Estado | 72 | AJAX | [`cat_estados_spmx`](#cat_estados_spmx) — `/ajx/estados`<br/>[`vw_asentamientos_spmx`](#vw_asentamientos_spmx) — `/ajx/cp` |
| `cboMunicipio` | Municipio | 90 | AJAX | [`cat_municipios_spmx`](#cat_municipios_spmx) — `/ajx/municipios`<br/>[`vw_asentamientos_spmx`](#vw_asentamientos_spmx) — `/ajx/cp` |
| `cboColonia` | Colonia | 107 | AJAX | [`cat_asentamientos_spmx`](#cat_asentamientos_spmx) — `/ajx/colonias`<br/>[`vw_asentamientos_spmx`](#vw_asentamientos_spmx) — `/ajx/cp` |

#### `partials/domicilio_dos.hbs`

Parcial incluido en: `persona-moral/add-accionista.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPais{{idControl}}` | País | 59 | AJAX | [`cat_paises`](#cat_paises) — `/ajx/paises` |
| `cboEstado{{idControl}}` | Estado | 72 | AJAX | [`cat_estados_spmx`](#cat_estados_spmx) — `/ajx/estados`<br/>[`vw_asentamientos_spmx`](#vw_asentamientos_spmx) — `/ajx/cp` |
| `cboMunicipio{{idControl}}` | Municipio | 90 | AJAX | [`cat_municipios_spmx`](#cat_municipios_spmx) — `/ajx/municipios`<br/>[`vw_asentamientos_spmx`](#vw_asentamientos_spmx) — `/ajx/cp` |
| `cboColonia{{idControl}}` | Colonia | 106 | AJAX | [`cat_asentamientos_spmx`](#cat_asentamientos_spmx) — `/ajx/colonias`<br/>[`vw_asentamientos_spmx`](#vw_asentamientos_spmx) — `/ajx/cp` |

#### `partials/domicilio_pm.hbs`

Parcial incluido en: `persona-moral/add-accionista.hbs`, `persona-moral/add-apoderado-legal.hbs`, `persona-moral/add-beneficiario-pm.hbs`, `persona-moral/add-beneficiario.hbs`, `persona-moral/add-persona-moral.hbs`, `persona-moral/add-propietario.hbs`, `riesgos-pm/add-persona-moral.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPais{{idControl}}` | País | 59 | AJAX | [`cat_paises`](#cat_paises) — `/ajx/paises` |
| `cboEstado{{idControl}}` | Estado | 72 | AJAX | [`cat_estados_spmx`](#cat_estados_spmx) — `/ajx/estados`<br/>[`vw_asentamientos_spmx`](#vw_asentamientos_spmx) — `/ajx/cp` |
| `cboMunicipio{{idControl}}` | Municipio | 90 | AJAX | [`cat_municipios_spmx`](#cat_municipios_spmx) — `/ajx/municipios`<br/>[`vw_asentamientos_spmx`](#vw_asentamientos_spmx) — `/ajx/cp` |
| `cboColonia{{idControl}}` | Colonia | 106 | AJAX | [`cat_asentamientos_spmx`](#cat_asentamientos_spmx) — `/ajx/colonias`<br/>[`vw_asentamientos_spmx`](#vw_asentamientos_spmx) — `/ajx/cp` |

#### `partials/identificacionCte-ctr.hbs`

Parcial incluido en: `remesas/new-remesa-paso2.hbs`, `remesas/pago-remesa-paso2.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboIdentificacion` | Tipo | 7 | AJAX | [`cat_identificaciones_by_envio`](#cat_identificaciones_by_envio) — `/ajx/identificaciones` |
| `cboEmision` | País de Emisión | 55 | Servidor | [`cat_paises`](#cat_paises) — query inline |

#### `partials/persona-moral/ctrl-datos-generales.hbs`

Parcial incluido en: `persona-moral/add-persona-moral.hbs`, `riesgos-pm/add-persona-moral.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatus` | Estatus | 28 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboActividad` | Actividad Mercantil | 57 | Servidor | [`cat_actividad_economica`](#cat_actividad_economica) — `catalogosBD.js.Cat_actividad_economica` |
| `cboNacionalidad` | Nacionalidad | 113 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_nacionalidad` |
| `cboNoEmpleados` | # de Empleados | 143 | Servidor | [`cat_numero_empleados`](#cat_numero_empleados) — `catalogosBD.js.Cat_numero_empleados` |

#### `partials/upload-ctr-pm-envios.hbs`

Parcial incluido en: `persona-moral/generacion-envios.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPM` | Cliente Persona Moral | 49 | Servidor | [`pm_datos_generales`](#pm_datos_generales) — `catalogosBD.js.Cat_clientes_pm` |
| `cboProposito` | Propósito | 62 | Servidor | [`vw_propositos_empresa`](#vw_propositos_empresa) — `catalogosBD.js.Cat_propositos` |
| `cboSucursal` | Sucursal | 75 | Servidor | [`vw_agentes_sucursales`](#vw_agentes_sucursales) — `catalogosBD.js.Cat_sucursales_empresa`<br/>[`agentes_sucursales`](#agentes_sucursales) + [`cat_municipios_spmx`](#cat_municipios_spmx) — `catalogosBD_pld.js.ReportesReg_Cat_sucursales` |

#### `partials/upload-ctr-pm.hbs`

Parcial incluido en: `persona-moral/beneficiarios.hbs`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPM` | Cliente Persona Moral | 41 | Servidor | [`pm_datos_generales`](#pm_datos_generales) — `catalogosBD.js.Cat_clientes_pm` |

### perfil-pm

#### `perfil-pm/config-perfil.hbs`

Rutas: `GET /perfil-pm/configurador`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPeriodoEjecucion` | Periodo seleccionado: | 115 | Servidor | [`cat_periodos_validacion_perfil`](#cat_periodos_validacion_perfil) — query inline |

#### `perfil-pm/config-productos.hbs`

Rutas: `GET /perfil-pm/catalogos/productos`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `optPagoNacionalCuenta` |  | 42 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoNacionalVentanilla` |  | 56 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |

#### `perfil-pm/config-transacciones.hbs`

Rutas: `GET /perfil-pm/catalogos/transacciones`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboDivisaProducto` |  | 16 | Estático | USD=DOLARES, MXN=PESOS MEXICANOS |

### perfil

#### `perfil/config-perfil.hbs`

Rutas: `GET /perfil/configurador`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPeriodoEjecucion` | Periodo seleccionado: | 114 | Servidor | [`cat_periodos_validacion_perfil`](#cat_periodos_validacion_perfil) — query inline |

#### `perfil/config-productos.hbs`

Rutas: `GET /perfil/catalogos/productos`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `optPagoNacionalCuenta` |  | 42 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoNacionalVentanilla` |  | 56 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |

#### `perfil/config-transacciones.hbs`

Rutas: `GET /perfil/catalogos/transacciones`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboDivisaProducto` |  | 16 | Estático | USD=DOLARES, MXN=PESOS MEXICANOS |

### persona-moral

#### `persona-moral/add-accionista.hbs`

Rutas: `ALL /mantenimiento/persona-moral/add-accionista`, `POST /mantenimiento/persona-moral/addAccionistaPFProcess`, `POST /mantenimiento/persona-moral/addAccionistaPMProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisNacimiento` | Pais de Nacimiento | 120 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_paises` |
| `cboNacionalidad` | Nacionalidad | 133 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_nacionalidad` |
| `cboActividad` | Actividad Mercantil | 146 | Servidor | [`cat_actividad_economica`](#cat_actividad_economica) — `catalogosBD.js.Cat_actividad_economica` |
| `cboPatrimonio` | Fuente de su Patrimonio o ingresos | 159 | Servidor | [`pm_cat_origen_patrimonio`](#pm_cat_origen_patrimonio) — `catalogosBD.js.Cat_origen_patrimonio_pm` |
| `cboStatus` | Estatus | 175 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboStatus` | Estatus | 259 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboActividad` | Actividad Mercantil | 288 | Servidor | [`cat_actividad_economica`](#cat_actividad_economica) — `catalogosBD.js.Cat_actividad_economica` |
| `cboNacionalidad` | Nacionalidad | 333 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_nacionalidad` |

#### `persona-moral/add-accionistas.hbs`

Rutas: `ALL /mantenimiento/persona-moral/accionistas`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoPersona` | Tipo de persona | 136 | Estático | PF=PERSONA FISICA, PM=PERSONA MORAL |

#### `persona-moral/add-apoderado-legal.hbs`

Rutas: `ALL /mantenimiento/persona-moral/apoderado-legal`, `POST /mantenimiento/persona-moral/addapoderadoProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboNacionalidadApoderado` | Nacionalidad | 110 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_nacionalidad` |
| `cboOrigenRecursosApoderado` | Origen de los recursos | 137 | Servidor | [`cat_origen_recursos_rsk`](#cat_origen_recursos_rsk) — `catalogosBD.js.Cat_origen_recursos_pm_pf` |

#### `persona-moral/add-beneficiario-pm.hbs`

Rutas: `ALL /mantenimiento/persona-moral/add-beneficiario-pm`, `ALL /mantenimiento/persona-moral/edit-beneficiario-pm`, `POST /mantenimiento/persona-moral/AddbeneficiarioPMProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPM` | Cliente Persona Moral | 139 | Servidor | [`pm_datos_generales`](#pm_datos_generales) — `catalogosBD.js.Cat_clientes_pm` |
| `cboStatus` | Estatus | 166 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboActividad` | Actividad Mercantil | 195 | Servidor | [`cat_actividad_economica`](#cat_actividad_economica) — `catalogosBD.js.Cat_actividad_economica` |
| `cboNacionalidad` | Nacionalidad | 251 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_nacionalidad` |
| `cboNoEmpleados` | # de Empleados | 281 | Servidor | [`cat_numero_empleados`](#cat_numero_empleados) — `catalogosBD.js.Cat_numero_empleados` |
| `cboPaisOrigenCuenta` | País origen de la cuenta | 326 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_paises` |
| `cboBanco` | Banco | 337 | AJAX | [`catalogo_bancos`](#catalogo_bancos) — `/ajx/get_bancos_by_pais` |
| `cboDivisaCuenta` | Divísa de la cuenta | 354 | Servidor | [`cat_divisas`](#cat_divisas) — `catalogosBD.js.Cat_divisas` |

#### `persona-moral/add-beneficiario.hbs`

Rutas: `ALL /mantenimiento/persona-moral/add-beneficiario`, `ALL /mantenimiento/persona-moral/edit-beneficiario`, `ALL /mantenimiento/persona-moral/beneficiariosProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPM` | Cliente Persona Moral | 141 | Servidor | [`pm_datos_generales`](#pm_datos_generales) — `catalogosBD.js.Cat_clientes_pm` |
| `cboPaisNacimiento` | Pais de Nacimiento | 199 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboNacionalidad` | Nacionalidad | 212 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboGenero` | Género | 227 | Servidor | [`cat_genero`](#cat_genero) — `catalogosBD.js.Cat_genero` |
| `cboStatus` | Status | 246 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboPaisOrigenCuenta` | País origen de la cuenta | 280 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_paises` |
| `cboBanco` | Banco | 291 | AJAX | [`catalogo_bancos`](#catalogo_bancos) — `/ajx/get_bancos_by_pais` |
| `cboDivisaCuenta` | Divísa de la cuenta | 308 | Servidor | [`cat_divisas`](#cat_divisas) — `catalogosBD.js.Cat_divisas` |
| `cboEmision` |  | 439 | Servidor | [`cat_paises`](#cat_paises) — query inline |

#### `persona-moral/add-datos-adicionales.hbs`

Rutas: `ALL /mantenimiento/persona-moral/datos-adicionales`, `POST /mantenimiento/persona-moral/addadicionalesProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboDivisa` | Divisa | 86 | Estático | USD=DOLARES, MXN=PESOS MEXICANOS |
| `cboPlantillaAdd` | Nivel de Riesgo | 98 | Servidor | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — `catalogosBD.js.Cat_nivel_riesgo_empresa` |
| `cboDivisaComision` | Divisa de Comisión | 119 | Estático | USD=DOLARES, MXN=PESOS MEXICANOS, EUR=EUROS |

#### `persona-moral/add-datos-bancarios.hbs`

Rutas: `ALL /mantenimiento/persona-moral/datos-bancarios`, `POST /mantenimiento/persona-moral/addDatosbancariosProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisOrigenCuenta` | País origen de la cuenta | 126 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_paises` |
| `cboBanco` | Banco | 137 | AJAX | [`catalogo_bancos`](#catalogo_bancos) — `/ajx/get_bancos_by_pais` |
| `cboDivisaCuenta` | Divísa de la cuenta | 154 | Servidor | [`cat_divisas`](#cat_divisas) — `catalogosBD.js.Cat_divisas` |

#### `persona-moral/add-perfil-transaccional.hbs`

Rutas: `ALL /mantenimiento/persona-moral/perfil-transaccional`, `POST /mantenimiento/persona-moral/addperfilProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboManejaEfectivo` | ¿Maneja efectivo en la operacion diaria? | 71 | Estático | S=SI, N=NO |
| `cboExportaciones` | ¿Realiza Exportaciones? | 88 | Estático | S=SI, N=NO |
| `cboImportaciones` | ¿Realiza Importaciones? | 101 | Estático | S=SI, N=NO |
| `cboTienePep` | ¿Tiene vínculos patrimoniales con Personas Políticamente expuestas? | 117 | Estático | S=SI, N=NO |

#### `persona-moral/add-propietario.hbs`

Rutas: `ALL /mantenimiento/persona-moral/add-propietario`, `POST /mantenimiento/persona-moral/addPropietarioProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisNacimiento` | Pais de Nacimiento | 100 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_paises` |
| `cboNacionalidad` | Nacionalidad | 113 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_nacionalidad` |
| `cboStatus` | Estatus | 126 | Estático | 1=ACTIVO, 0=INACTIVO |
| `cboActividad` | Actividad Mercantil | 140 | Servidor | [`cat_actividad_economica`](#cat_actividad_economica) — `catalogosBD.js.Cat_actividad_economica` |
| `cboPatrimonio` | Fuente de su Patrimonio o ingresos | 153 | Servidor | [`pm_cat_origen_patrimonio`](#pm_cat_origen_patrimonio) — `catalogosBD.js.Cat_origen_patrimonio_pm` |

#### `persona-moral/beneficiarios-by-cliente-pm.hbs`

Rutas: `GET /mantenimiento/persona-moral/beneficiarios-pm`, `POST /mantenimiento/persona-moral/beneficiarios-pm`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoBeneficiario` | Selecciona el tipo de beneficiario que deseas agregar | 154 | Estático | PF=PERSONA FISICA, PM=PERSONA MORAL |

#### `persona-moral/busqueda-beneficiario.hbs`

Rutas: `GET /mantenimiento/persona-moral/beneficiarios`, `POST /mantenimiento/persona-moral/beneficiarios`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPM` | Cliente Persona Moral | 59 | Servidor | [`pm_datos_generales`](#pm_datos_generales) — `catalogosBD.js.Cat_clientes_pm` |
| `cboTipoBeneficiario` | Selecciona el tipo de beneficiario que deseas agregar | 174 | Estático | PF=PERSONA FISICA, PM=PERSONA MORAL |

#### `persona-moral/envio-individual.hbs`

Rutas: `GET /persona-moral/envio-individual`, `POST /persona-moral/envioindividualProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPM` | Empresa | 21 | Servidor | [`pm_datos_generales`](#pm_datos_generales) — `catalogosBD.js.Cat_clientes_pm` |
| `cboTipoPersona` | Tipo | 61 | Estático | PF=PERSONA FISICA, PM=PERSONA MORAL |
| `cboProducto` | Producto | 72 | Estático | 02=VENTANILLA, 03=DEPOSITO A CUENTA |
| `cboBeneficiario` | Nombre ó Razón Social | 97 | AJAX | [`vw_clientes_pm_all`](#vw_clientes_pm_all) — `/ajx/get_datos_cliente_pm` |
| `cboSucursalDestino` | Sucursal Destino | 130 | AJAX | [`vw_agentes_sucursales`](#vw_agentes_sucursales) — `/ajx/get-sucursales-cb` |
| `cboProposito` | Propósito de los fondos | 145 | Servidor | [`vw_propositos_empresa`](#vw_propositos_empresa) — `catalogosBD.js.Cat_propositos` |

#### `persona-moral/envio-masivo.hbs`

Rutas: `GET /persona-moral/envio-masivo`, `POST /persona-moral/envio-masivo`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPM` | Cliente Persona Moral | 52 | Servidor | [`pm_datos_generales`](#pm_datos_generales) — `catalogosBD.js.Cat_clientes_pm` |

### pld

#### `pld/add-nueva-persona.hbs`

Rutas: `ALL /pld/add-person-list/add`, `ALL /pld/add-person-list/edit`, `POST /pld/add-person-list/process`, `ALL /pld/add-person-list/cambiostatus`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoPersona` | Tipo de Persona. | 379 | Servidor | [`reportreg_cat_tipo_persona`](#reportreg_cat_tipo_persona) — `catalogosBD_pld.js.ReportesReg_Cat_tipo_persona` |
| `cboTipoPersona` |  | 389 | Servidor | [`reportreg_cat_tipo_persona`](#reportreg_cat_tipo_persona) — `catalogosBD_pld.js.ReportesReg_Cat_tipo_persona` |
| `cboTipoLista` | Tipo de Lista. | 461 | Servidor | [`cat_tipo_lista_interna`](#cat_tipo_lista_interna) — `catalogosBD_pld.js.Cat_tipo_lista_interna` |
| `cboGenero` | Género. | 528 | Estático | M=MASCULINO, F=FEMENINO |
| `cboPais` | País. | 578 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD.js.Cat_paises` |
| `cboTipoC` | Status | 703 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

#### `pld/add-registro-reporteregulatorio.hbs`

Rutas: `GET /pld/reporte-regulatorio/newreg`, `GET /pld/reporte-regulatorio/editreg`, `POST /pld/reporte-regulatorio/newreg/process`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboSucursal` | 6 -7. Sucursal | 754 | Servidor | [`agentes_sucursales`](#agentes_sucursales) + [`cat_municipios_spmx`](#cat_municipios_spmx) — `catalogosBD_pld.js.ReportesReg_Cat_sucursales` |
| `cboTipoOperacion` | 8. Tipo de Operación | 773 | Servidor | [`reportreg_cat_tipo_operacion`](#reportreg_cat_tipo_operacion) — `catalogosBD_pld.js.ReportesReg_Cat_tipo_operacion` |
| `cboInstrumento` | 9. Instrumento Monetario | 784 | Servidor | [`reportreg_cat_instrumento`](#reportreg_cat_instrumento) — `catalogosBD_pld.js.ReportesReg_Cat_instrumento` |
| `cboDivisa` | 12. Moneda | 820 | Servidor | [`reportreg_cat_tipo_moneda`](#reportreg_cat_tipo_moneda) — `catalogosBD_pld.js.ReportesReg_Cat_divisa` |
| `cboTipoNacionalidad` | 15. Pais de Nacionalidad | 870 | Servidor | [`cat_paises`](#cat_paises) — `catalogosBD_pld.js.ReportesReg_Cat_tipo_nacionalidad` |
| `cboTipoPersona` | 16. Tipo de Persona | 883 | Servidor | [`reportreg_cat_tipo_persona`](#reportreg_cat_tipo_persona) — `catalogosBD_pld.js.ReportesReg_Cat_tipo_persona` |
| `cboEstado` | 26. Estado | 963 | Servidor | [`cat_estados_spmx`](#cat_estados_spmx) — `catalogosBD.js.Cat_estados` |
| `cboMunicipio` | 26. Ciudad o Población | 979 | AJAX | [`cat_municipios_spmx`](#cat_municipios_spmx) + [`cat_municipios_cnbv`](#cat_municipios_cnbv) — `/ajx/reportreg-municipios` |
| `cboActividad` | 28. Actividad Económica | 998 | Servidor | [`vw_cat_actividad_economica`](#vw_cat_actividad_economica) — `catalogosBD_pld.js.ReportesReg_Cat_actividad_economica` |
| `cbocuentaconAgentes` | ¿Cuenta con agentes, Apoderados de Seguros y Fianzas y/o Agentes Relacionados? | 1024 | Estático | S=SI, N=NO |
| `cboTipoPersonaAgente` | Tipo de Persona | 1035 | Servidor | [`reportreg_cat_tipo_persona`](#reportreg_cat_tipo_persona) — `catalogosBD_pld.js.ReportesReg_Cat_tipo_persona` |
| `cboRelacionacuentas` | ¿Estan relacionadas cuentas o personas? | 1097 | Estático | S=SI, N=NO |

#### `pld/add-reporte-regulatorio.hbs`

Rutas: `GET /pld/reporte-regulatorio/add`, `ALL /pld/reporte-regulatorio/addProcess`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoReporte` | Tipo de reporte | 42 | Servidor | [`reportreg_cat_tipo_reporte`](#reportreg_cat_tipo_reporte) — `catalogosBD_pld.js.ReportesReg_Cat_tipo_reporte` |
| `cboPeriodoMes` |  | 60 | Servidor | [`reportreg_cat_periodo`](#reportreg_cat_periodo) — `catalogosBD_pld.js.ReportesReg_Cat_periodo` |
| `cboOrgano` | Órgano Supervisor | 84 | Servidor | [`reportreg_organo_supervisor`](#reportreg_organo_supervisor) — `catalogosBD_pld.js.ReportesReg_Cat_organo_supervisor` |

#### `pld/bloqueos-clientes-pm.hbs`

Rutas: `GET /pld/bloqueos-cliente-pm`, `POST /pld/bloqueos-cliente-pm`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusPLD` | Status PLD | 38 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |

#### `pld/bloqueos-clientes.hbs`

Rutas: `GET /pld/bloqueos-cliente`, `POST /pld/bloqueos-cliente`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusPLD` | Status PLD | 44 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |

#### `pld/bloqueos-listado-envios.hbs`

Rutas: `GET /pld/bloqueos-envios`, `POST /pld/bloqueos-envios`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusPLD` | Status PLD | 44 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |

#### `pld/bloqueos-listado-pm.hbs`

Rutas: `GET /pld/bloqueos-remesas-pm`, `POST /pld/bloqueos-remesas-pm`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusPLD` | Status PLD | 38 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |

#### `pld/bloqueos-listado.hbs`

Rutas: `GET /pld/bloqueos`, `POST /pld/bloqueos`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusPLD` | Status PLD | 44 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |

#### `pld/buzon-ReporteDetalle.hbs`

Rutas: `ALL /pld/revisionReporte`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboCategoria` | Categoria | 85 | Servidor | [`cat_tipo_operacion_pld`](#cat_tipo_operacion_pld) — query inline |
| `cboStatus` | Status | 97 | Servidor | [`cat_status_buzon`](#cat_status_buzon) — query inline |

#### `pld/buzon-busqueda.hbs`

Rutas: `GET /pld/buzon`, `POST /pld/buzon`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboCategoria` | Categoria | 26 | Servidor | [`cat_tipo_operacion_pld`](#cat_tipo_operacion_pld) — query inline |
| `cboStatus` | Status | 38 | Servidor | [`cat_status_buzon`](#cat_status_buzon) — query inline |
| `cboAgente` | Agente Relacionado | 55 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — query inline |
| `cboSucursal` | Sucursal | 67 | AJAX | [`agentes_sucursales`](#agentes_sucursales) — `/mantenimiento/empleados/ajx/loadSucursales` |

#### `pld/cliente-detalle-pm.hbs`

Rutas: `ALL /pld/bloqueo/detalle-cliente-pm`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusP` | Estatus | 199 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |
| `cboEsPEP` | ¿El cliente es PEP confirmado? | 211 | Estático | NO=NO, SI=SI |

#### `pld/cliente-detalle.hbs`

Rutas: `ALL /pld/bloqueo/detalle-cliente`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusP` | Estatus | 163 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |
| `cboEsPEP` | ¿El cliente es PEP confirmado? | 175 | Estático | NO=NO, SI=SI |
| `cboTipoC` | Tipo | 250 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

#### `pld/consulta-manual.hbs`

Rutas: `GET /pld/consulta-manual`, `POST /pld/consulta-manual`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoPersona` | Tipo de Persona a consultar | 36 | Estático | PF=PERSONA FISICA, PM=PERSONA MORAL |

#### `pld/consulta-persona-bloqueada.hbs`

Rutas: `GET /pld/find-pbloq`, `POST /pld/find-pbloq`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoPersona` | Tipo de Persona. | 114 | Servidor | [`reportreg_cat_tipo_persona`](#reportreg_cat_tipo_persona) — `catalogosBD_pld.js.ReportesReg_Cat_tipo_persona` |
| `cboTipoLista` | Tipo de Lista. | 133 | Servidor | [`cat_tipo_lista_interna`](#cat_tipo_lista_interna) — `catalogosBD_pld.js.Cat_tipo_lista_interna` |
| `cboStatus` | Status | 166 | Estático | 1=ACTIVO, 0=INACTIVO |

#### `pld/listado-reglas.hbs`

Rutas: `GET /pld/configuracion`, `POST /pld/configuracion`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoPersona` | Tipo de Persona | 146 | Estático | F=PERSONA FISICA, M=PERSONA MORAL |
| `cboTipoOperacion` | Tipo de Operación | 158 | Estático | P=PAGOS DE REMESAS, E=ENVIOS DE REMESAS, C=ALTA DE CLIENTE |
| `cboTipoRegla` | Tipo de Regla | 171 | Servidor | [`cat_tipo_regla_pld`](#cat_tipo_regla_pld) — query inline |
| `cboMomento` | Momento de Validación | 185 | AJAX | [`cat_momentovalidacion`](#cat_momentovalidacion) — `/ajx/GetMomentoValidacion` |
| `cboStatus` | Status | 201 | Servidor | [`cat_status_pld`](#cat_status_pld) — query inline |

#### `pld/modificacion-regla.hbs`

Rutas: `ALL /pld/regla/edit`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoRegla` | Tipo de Regla | 28 | Servidor | [`cat_tipo_regla_pld`](#cat_tipo_regla_pld) — query inline |
| `cboMomento` | Momento de Validación | 41 | Servidor | [`cat_momentovalidacion`](#cat_momentovalidacion) — `catalogosBD_pld.js.Cat_momento_validacion` |
| `cboStatus` | Status | 53 | Servidor | [`cat_status_pld`](#cat_status_pld) — query inline |
| `cboAplica` | Acción | 65 | Estático | 1=APLICA BLOQUEO, 0=NO APLICA BLOQUEO |
| `cboNotificaEmail` | Notifica por correo | 82 | Estático | 0=NO, 1=SI |
| `cboPlantillaAdd` | Catálogo | 167 | Servidor | [`usp_getCatalogosParaReglas`](#usp_getcatalogosparareglas) — query inline |

#### `pld/remesa-detalle-envios.hbs`

Rutas: `ALL /pld/bloqueo/detalle-envios`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusP` | Estatus | 283 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |
| `cboEsPEP` | ¿El remitente es PEP confirmado? | 295 | Estático | NO=NO, SI=SI |
| `cboTipoC` | Tipo | 372 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

#### `pld/remesa-detalle-pm.hbs`

Rutas: `ALL /pld/bloqueo/detalle-pm`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusP` | Estatus | 285 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |
| `cboEsPEP` | ¿El beneficiario es PEP confirmado? | 297 | Estático | NO=NO, SI=SI |
| `cboTipoC` | Tipo | 374 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

#### `pld/remesa-detalle.hbs`

Rutas: `ALL /pld/bloqueo/detalle`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatusP` | Estatus | 283 | Servidor | [`vw_status_pld`](#vw_status_pld) — `catalogosBD_pld.js.Cat_StatusPLD` |
| `cboEsPEP` | ¿El beneficiario es PEP confirmado? | 295 | Estático | NO=NO, SI=SI |
| `cboTipoC` | Tipo | 372 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

#### `pld/reporte-agentes-relacionados.hbs`

Rutas: `GET /pld/reporte-agente`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboOrgano` | Órgano Supervisor | 44 | Servidor | [`reportreg_organo_supervisor`](#reportreg_organo_supervisor) — `catalogosBD_pld.js.ReportesReg_Cat_organo_supervisor_for_agentes` |
| `cboFormato` | Formato de Archivo | 55 | Estático | ART=.ART, xml=.XML |

#### `pld/reporte-regulatorio.hbs`

Rutas: `GET /pld/reporte-regulatorio`, `POST /pld/reporte-regulatorio`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoReporte` | Tipo de reporte | 24 | Servidor | [`reportreg_cat_tipo_reporte`](#reportreg_cat_tipo_reporte) — `catalogosBD_pld.js.ReportesReg_Cat_tipo_reporte` |
| `cboStatus` | Status | 39 | Estático | G=GENERADO, C=CAPTURADO |

### remesas-pm

#### `remesas-pm/consulta-ordenes-detalle-envio.hbs`

Rutas: `ALL /remesas-pm/consulta-ordenes/detalle-envio`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoC` | Tipo | 227 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

#### `remesas-pm/consulta-ordenes-detalle.hbs`

Rutas: `ALL /remesas-pm/consulta-ordenes/detalle`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoC` | Tipo | 126 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

#### `remesas-pm/consultas-ordenes-enviadas.hbs`

Rutas: `GET /remesas-pm/consultas-ordenes-enviadas`, `POST /remesas-pm/consultas-ordenes-enviadas`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatus` | Status | 106 | Servidor | [`cat_status_remesas`](#cat_status_remesas) — `catalogosBD.js.Cat_Status` |
| `cboTransmisor` | Transmisor | 132 | Servidor | [`empresa_remesadores`](#empresa_remesadores) — `catalogosBD.js.Cat_remesadores` |
| `cboAgente` | Agente Relacionado | 144 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — `catalogosBD.js.Cat_agentes_relacionados` |
| `cboProduto` | Producto | 155 | Estático | 02=VENTANILLA, 03=DEPOSITO A CUENTA |

#### `remesas-pm/consultas-ordenes.hbs`

Rutas: `GET /remesas-pm/consultas-ordenes`, `POST /remesas-pm/consultas-ordenes`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatus` | Status | 40 | Servidor | [`cat_status_remesas`](#cat_status_remesas) — `catalogosBD.js.Cat_Status` |
| `cboTransmisor` | Transmisor | 66 | Servidor | [`empresa_remesadores`](#empresa_remesadores) — `catalogosBD.js.Cat_remesadores` |
| `cboAgente` | Agente Relacionado | 78 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — `catalogosBD.js.Cat_agentes_relacionados` |

#### `remesas-pm/new-remesa-paso2.hbs`

Rutas: `POST /remesas-pm/new-busqueda`, `POST /remesas-pm/new-confirmacion`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPM` | Remitente | 85 | Servidor | [`pm_datos_generales`](#pm_datos_generales) — `catalogosBD.js.Cat_clientes_pm` |
| `cboBeneficiario` | Beneficiario | 103 | AJAX | [`vw_clientes_pm_all`](#vw_clientes_pm_all) — `/ajx/get_datos_cliente_pm` |
| `cboProposito` | Propósito de los fondos | 122 | Servidor | [`vw_riesgos_cat_destino_recursos_empresa`](#vw_riesgos_cat_destino_recursos_empresa) — `catalogosBD.js.Cat_propositos_pm` |
| `cboParentesco` | Relación con el remitente | 136 | Servidor | [`vw_riesgos_cat_parentesco_empresa`](#vw_riesgos_cat_parentesco_empresa) — `catalogosBD.js.Cat_relacion_empresas` |

#### `remesas-pm/reimpresion-recibo.hbs`

Rutas: `POST /remesas-pm/reimpresion`, `GET /remesas-pm/reimpresion`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipo` | Tipo | 28 | Servidor | [`cat_tipo_recibo`](#cat_tipo_recibo) — `catalogosBD.js.Cat_tipo_recibo` |

#### `remesas-pm/reverso-consulta-ordenes-detalle.hbs`

Rutas: `ALL /remesas-pm/despago`, `ALL /remesas-pm/Processdespago`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboMotivo` | Motivo de reverso de remesa | 62 | Servidor | [`cat_tipo_reverso_pago`](#cat_tipo_reverso_pago) — `catalogosBD.js.Get_tipo_motivos_reverso_pago` |

### remesas

#### `remesas/cancelacion-consulta-ordenes-detalle.hbs`

Rutas: `ALL /remesas/cancelacionenvio`, `ALL /remesas/Processcancelacionenvio`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboMotivo` | Motivo de cancelación de la remesa | 64 | Servidor | [`cat_tipo_reverso_pago`](#cat_tipo_reverso_pago) — `catalogosBD.js.Get_tipo_motivos_cancelacion_envio` |

#### `remesas/consulta-ordenes-detalle-envio.hbs`

Rutas: `ALL /remesas/consulta-ordenes/detalle-envio`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoC` | Tipo | 223 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

#### `remesas/consulta-ordenes-detalle.hbs`

Rutas: `ALL /remesas/consulta-ordenes/detalle`, `ALL /remesas/cancelacion-gral/detalle`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoC` | Tipo | 120 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

#### `remesas/consultas-ordenes-enviadas.hbs`

Rutas: `GET /remesas/consultas-ordenes-enviadas`, `POST /remesas/consultas-ordenes-enviadas`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatus` | Status | 102 | Servidor | [`cat_status_remesas`](#cat_status_remesas) — `catalogosBD.js.Cat_Status` |
| `cboTransmisor` | Transmisor | 128 | Servidor | [`empresa_remesadores`](#empresa_remesadores) — `catalogosBD.js.Cat_remesadores` |
| `cboAgente` | Agente Relacionado | 140 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — `catalogosBD.js.Cat_agentes_relacionados` |
| `cboProduto` | Producto | 151 | Estático | 02=VENTANILLA, 03=DEPOSITO A CUENTA |

#### `remesas/consultas-ordenes.hbs`

Rutas: `GET /remesas/consultas-ordenes`, `POST /remesas/consultas-ordenes`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboStatus` | Status | 42 | Servidor | [`cat_status_remesas`](#cat_status_remesas) — `catalogosBD.js.Cat_Status` |
| `cboTransmisor` | Transmisor | 68 | Servidor | [`empresa_remesadores`](#empresa_remesadores) — `catalogosBD.js.Cat_remesadores` |
| `cboAgente` | Agente Relacionado | 80 | Servidor | [`agentes_relacionados`](#agentes_relacionados) — `catalogosBD.js.Cat_agentes_relacionados` |

#### `remesas/new-remesa-paso2.hbs`

Rutas: `ALL /mantenimiento/persona-moral/beneficiariosProcess`, `POST /remesas/new-busqueda`, `POST /remesas/new-confirmacion`, `POST /remesas/new-recibo`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisNacimiento` | País de nacimiento | 106 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboNacionalidad` | Nacionalidad | 119 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboGenero` | Género | 132 | Servidor | [`cat_genero`](#cat_genero) — `catalogosBD.js.Cat_genero` |

#### `remesas/new-remesa.hbs`

Rutas: `GET /remesas/new`, `POST /remesas/new-busqueda`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTransmisor` | Selecciona al transmisor con quien deseas realizar el envío | 393 | Servidor | [`vw_transmisores_permitidos_envio`](#vw_transmisores_permitidos_envio) — query inline<br/>[`empresas`](#empresas) — query inline |

#### `remesas/pago-remesa-paso2.hbs`

Rutas: `POST /remesas/pago`, `POST /remesas/pago-confirmacion`, `POST /remesas/pago-recibo`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisNacimiento` | País de nacimiento | 83 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboNacionalidad` | Nacionalidad | 97 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboGenero` | Género | 110 | Servidor | [`cat_genero`](#cat_genero) — `catalogosBD.js.Cat_genero` |

#### `remesas/reimpresion-recibo.hbs`

Rutas: `GET /remesas/reimpresion`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipo` | Tipo | 28 | Servidor | [`cat_tipo_recibo`](#cat_tipo_recibo) — `catalogosBD.js.Cat_tipo_recibo` |

#### `remesas/reverso-consulta-ordenes-detalle.hbs`

Rutas: `ALL /remesas/despago`, `ALL /remesas/Processdespago`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboMotivo` | Motivo de reverso de remesa | 62 | Servidor | [`cat_tipo_reverso_pago`](#cat_tipo_reverso_pago) — `catalogosBD.js.Get_tipo_motivos_reverso_pago` |

#### `remesas/solicitud-cancelacion-detalle.hbs`

Rutas: `ALL /remesas/solicitud-cancelacion/detalle`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoC` | Tipo | 163 | Servidor | [`cat_status_confirmacion`](#cat_status_confirmacion) — `catalogosBD_pld.js.Cat_MotivosCancelacion` |

### riesgos-pm

#### `riesgos-pm/beneficiarios-by-cliente-pm.hbs`

Rutas: `ALL /pld/persona-moral/beneficiarios-pm`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboTipoBeneficiario` | Selecciona el tipo de beneficiario que deseas agregar | 125 | Estático | PF=PERSONA FISICA, PM=PERSONA MORAL |

### riesgos

#### `riesgos/config-niveles.hbs`

Rutas: `GET /riesgos/niveles`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboRiesgo` | Plantilla seleccionada: | 56 | Servidor | [`plantilla_nivel_riesgo`](#plantilla_nivel_riesgo) — query inline |

#### `riesgos/config-pep.hbs`

Rutas: `GET /riesgos/catalogos/pep`, `POST /riesgos/catalogos/updpep`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboNivel` | Selecciona el nivel para clientes PEP | 15 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |

#### `riesgos/config-productos-pm.hbs`

Rutas: `GET /riesgos/catalogos/productos-pm`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `optPagoNacionalCuenta` |  | 61 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoNacionalCuentaN` |  | 75 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoNacionalVentanilla` |  | 90 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoNacionalVentanillaN` |  | 104 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoInternacionalCuenta` |  | 133 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoInternacionalCuentaN` |  | 147 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoInternacionalVentanilla` |  | 162 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoInternacionalVentanillaN` |  | 177 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnvioNacionalCuenta` |  | 223 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnvioNacionalCuentaN` |  | 237 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnvioNacionalVentanilla` |  | 252 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnvioNacionalVentanillaN` |  | 266 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnviosInternacionalCuenta` |  | 295 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnviosInternacionalCuentaN` |  | 309 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnviosInternacionalVentanilla` |  | 324 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnviosInternacionalVentanillaN` |  | 338 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |

#### `riesgos/config-productos.hbs`

Rutas: `GET /riesgos/catalogos/productos`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `optPagoNacionalCuenta` |  | 49 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoNacionalVentanilla` |  | 63 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoInternacionalCuenta` |  | 90 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optPagoInternacionalVentanilla` |  | 104 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnvioNacionalCuenta` |  | 148 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnvioNacionalVentanilla` |  | 162 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnviosInternacionalCuenta` |  | 189 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |
| `optEnviosInternacionalVentanilla` |  | 203 | Sesión | [`plantilla_empresa`](#plantilla_empresa) + [`plantilla_niveles`](#plantilla_niveles) — query inline |

#### `riesgos/config-transacciones.hbs`

Rutas: `GET /riesgos/catalogos/transacciones`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboDivisaProducto` |  | 16 | Estático | USD=DOLARES, MXN=PESOS MEXICANOS |

#### `riesgos/detalleCliente.hbs`

Rutas: `ALL /riesgos/cliente/detalle`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboPaisNacimiento` | Pais de Nacimiento | 395 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboNacionalidad` | Nacionalidad | 408 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboGenero` | Género | 423 | Servidor | [`cat_genero`](#cat_genero) — `catalogosBD.js.Cat_genero` |
| `cboEmision` |  | 579 | Servidor | [`cat_paises`](#cat_paises) — query inline |
| `cboAnioBusqueda` |  | 647 | Código | JS — `catalogosBD.js.Get_anios` |

### (raíz)

#### `seleccion-empresa.hbs`

Rutas: `GET /acceso`

| Combo | Etiqueta | Línea | Carga | Origen |
|---|---|---:|---|---|
| `cboEmpresa` |  | 111 | Servidor | [`empresas`](#empresas) — query inline |
| `cboAgenteDestino` |  | 122 | AJAX | [`agentes_relacionados`](#agentes_relacionados) — `/ajx/agentes` |
| `cboSucursalDestino` |  | 129 | AJAX | [`agentes_sucursales`](#agentes_sucursales) — `/ajx/sucursales_seleccion` |

---

## 5. Combos con opciones fijas en el HTML

Estos combos no consultan nada: sus valores están escritos en el `.hbs`. Se agrupan por conjunto de valores para ver cuáles se repiten (candidatos a centralizar en un catálogo o en un *helper*).

| Valores (valor=texto) | Veces | Dónde |
|---|---:|---|
| 1=ACTIVO, 0=INACTIVO | 17 | catalogos/add-agente `cboStatus` · catalogos/add-agente `cboStatus` · catalogos/add-corresponsal `cboStatus` · catalogos/add-corresponsal `cboStatus` · catalogos/add-empleado `cboStatus` · catalogos/add-empleado `cboStatusUsuario` · catalogos/add-empresa `cboStatus` · catalogos/add-remesador `cboStatus` · catalogos/add-sucursal `cboStatus` · partials/detalle-catalogo-ctr `cboStatus` · partials/persona-moral/ctrl-datos-generales `cboStatus` · persona-moral/add-accionista `cboStatus` · persona-moral/add-accionista `cboStatus` · persona-moral/add-beneficiario-pm `cboStatus` · persona-moral/add-beneficiario `cboStatus` · persona-moral/add-propietario `cboStatus` · pld/consulta-persona-bloqueada `cboStatus` |
| USD=DOLARES, MXN=PESOS MEXICANOS | 8 | catalogos/add-agente `cboDivisa` · catalogos/add-corresponsal `cboDivisa` · catalogos/add-remesador `cboDivisaProducto` · catalogos/add-remesador `cboDivisaComision` · perfil/config-transacciones `cboDivisaProducto` · perfil-pm/config-transacciones `cboDivisaProducto` · persona-moral/add-datos-adicionales `cboDivisa` · riesgos/config-transacciones `cboDivisaProducto` |
| PF=PERSONA FISICA, PM=PERSONA MORAL | 7 | catalogos/add-agente `cboTipoPersona` · persona-moral/add-accionistas `cboTipoPersona` · persona-moral/beneficiarios-by-cliente-pm `cboTipoBeneficiario` · persona-moral/busqueda-beneficiario `cboTipoBeneficiario` · persona-moral/envio-individual `cboTipoPersona` · pld/consulta-manual `cboTipoPersona` · riesgos-pm/beneficiarios-by-cliente-pm `cboTipoBeneficiario` |
| S=SI, N=NO | 6 | persona-moral/add-perfil-transaccional `cboManejaEfectivo` · persona-moral/add-perfil-transaccional `cboExportaciones` · persona-moral/add-perfil-transaccional `cboImportaciones` · persona-moral/add-perfil-transaccional `cboTienePep` · pld/add-registro-reporteregulatorio `cbocuentaconAgentes` · pld/add-registro-reporteregulatorio `cboRelacionacuentas` |
| NO=NO, SI=SI | 5 | pld/cliente-detalle-pm `cboEsPEP` · pld/cliente-detalle `cboEsPEP` · pld/remesa-detalle-envios `cboEsPEP` · pld/remesa-detalle-pm `cboEsPEP` · pld/remesa-detalle `cboEsPEP` |
| 1=SI, 0=NO | 3 | catalogos/add-agente `cboParticipa` · catalogos/add-agente `cboParticipa` · catalogos/add-corresponsal `cboParticipa` |
| 0=NO, 1=SI | 3 | catalogos/add-empleado `cboNotificaEmail` · catalogos/add-sucursal `cboZona` · pld/modificacion-regla `cboNotificaEmail` |
| 1=Activos, 0=Inactivos | 3 | catalogos/empleado `optStatus` · catalogos/sucursales `optStatus` · partials/buscador-ctr `optStatus` |
| 02=VENTANILLA, 03=DEPOSITO A CUENTA | 3 | persona-moral/envio-individual `cboProducto` · remesas/consultas-ordenes-enviadas `cboProduto` · remesas-pm/consultas-ordenes-enviadas `cboProduto` |
| RIF=REGIMEN DE INCORPORACION FISCAL, PFAE=PERSONA FISICA CON ACTIVIDAD EMPRESARIAL | 2 | catalogos/add-agente `cboTipoPersona2` · catalogos/add-corresponsal `cboTipoPersona2` |
| 02=ENTREGA EN EFECTIVO, 03=DEPOSITO | 2 | catalogos/agentes `cboTipoServicioAgente` · catalogos/corresponsales `cboTipoServicioAgente` |
| 0=2D, 1=3D | 2 | partials/ctrl-grafica-perfil `cborender{{id_control}}` · partials/ctrl-grafica `cborender{{id_control}}` |
| N=NO, S=SI | 1 | catalogos/add-empresa `cboOperaPersonaMoral` |
| M=MATRIZ, S=SUCURSAL, T=TERCEROS | 1 | catalogos/add-sucursal `cboTipo` |
| TR=EMPLEADO DE TRANSMISOR (PROPIO), AG=EMPLEADO DE AGENTE RELACIONADO | 1 | catalogos/empleado `cboTipoEmpleado` |
| H=HOMBRE, M=MUJER, X=NO BINARIO | 1 | miscelaneos/consulta-curp `cboGenero` |
| ME=Monto a enviar, MR=Monto a recibir | 1 | partials/Cotizacion/ctrl-cotizacion-online `cboTipoONL` |
| P=POR PORCENTAJE, F=FIJA | 1 | partials/Cotizacion-pm/ctrl-cotizacion-online `cboTipoComision` |
| 1=REPORTE DE OPERACION INUSUAL, 2=REPORTE INTERNA PREOCUPANTE | 1 | partials/buzon-ctr `cboCategoria` |
| column=Columna, line=Linea, area=Área, bar=Barra | 1 | partials/ctrl-grafica-perfil `cbotipografica{{id_control}}` |
| column=Columna, line=Linea, area=Área, bar=Barra, pie=Pastel | 1 | partials/ctrl-grafica `cbotipografica{{id_control}}` |
| N=NACIONAL, I=EXTRANJERO | 1 | partials/ctrl-pais-estado-municipio `cboTipoCtrl{{idControl}}` |
| USD=DOLARES, MXN=PESOS MEXICANOS, EUR=EUROS | 1 | persona-moral/add-datos-adicionales `cboDivisaComision` |
| M=MASCULINO, F=FEMENINO | 1 | pld/add-nueva-persona `cboGenero` |
| F=PERSONA FISICA, M=PERSONA MORAL | 1 | pld/listado-reglas `cboTipoPersona` |
| P=PAGOS DE REMESAS, E=ENVIOS DE REMESAS, C=ALTA DE CLIENTE | 1 | pld/listado-reglas `cboTipoOperacion` |
| 1=APLICA BLOQUEO, 0=NO APLICA BLOQUEO | 1 | pld/modificacion-regla `cboAplica` |
| ART=.ART, xml=.XML | 1 | pld/reporte-agentes-relacionados `cboFormato` |
| G=GENERADO, C=CAPTURADO | 1 | pld/reporte-regulatorio `cboStatus` |


---

## 6. Hallazgos

Detectados durante el levantamiento. Ninguno se corrigió; se dejan como insumo. Salvo que se diga otra cosa, salen de **leer el código** y no se probaron en ejecución.

### 6.1 Posibles defectos

| # | Hallazgo | Evidencia | Impacto |
|---|---|---|---|
| H1 | **Endpoint duplicado `/ajx/get_datos_cliente_pm`.** Está registrado dos veces; Express siempre atiende el primero (devuelve un arreglo) y el segundo (devuelve `{clientes, cuenta, banco}`) nunca se ejecuta. | `src/routes/ajax-petitions.js:530` y `:536` | `EnvioIndividualValidation.js:173` espera `respuesta.clientes` → en `persona-moral/envio-individual` el combo `cboBeneficiario` probablemente queda vacío y no se llenan cuenta ni banco. `remesas-pm/new-remesa-paso2` (usa `EnvioValidationV2-pm.js`) sí espera el arreglo. **Hay que confirmarlo en ejecución.** |
| H2 | **Motivos de cancelación de envío salen de la tabla de reversos.** `Get_tipo_motivos_cancelacion_envio` y `Get_tipo_motivos_reverso_pago` ejecutan la misma consulta sobre `cat_tipo_reverso_pago`. | `src/lib/catalogosBD.js:325-330` | La cancelación de envíos muestra los motivos de reverso de pago. Puede ser intencional; hay que confirmarlo con negocio. |
| H3 | **Los endpoints AJAX de catálogos no usan `isLoggedIn`.** Varios usan `req.user.IdEmpresaCliente`. | `src/routes/ajax-petitions.js` (p. ej. `/ajx/paises`, `/ajx/corresponsales`, `/ajx/sucursales_envios`, `/ajx/get_datos_cliente_pm`) | Sin sesión, los que usan `req.user` fallan con un error no controlado y los que no lo usan responden a cualquiera. Los datos son catálogos de bajo riesgo, pero `get_datos_cliente_pm` devuelve clientes y datos bancarios. |

### 6.2 Código muerto o engañoso

- **`catalogos.result_bancos` nunca se llena.** Los combos `cboBanco` de `persona-moral/add-beneficiario(-pm)` y `add-datos-bancarios` traen un `{{#each}}` que no recibe datos; las opciones llegan por AJAX (`/ajx/get_bancos_by_pais`).
- **`result_documentos` en `partials/ctrl-upload-document.hbs`**: mismo caso; el combo se llena por `/ajx/upload/gettipoDocumento`.
- **`result_sucursales` en `pld/buzon-busqueda.hbs`**: la ruta no lo envía (`routes/operaciones-buzon.js:55`); se llena por AJAX al elegir agente.
- **Parciales con combos que ninguna vista incluye:** `partials/ctrl-cotizacion-online.hbs`, `partials/ctrl-cotizacion-local.hbs` y `partials/Cotizacion-pm/ctrl-cotizacion-local.hbs` (las versiones vigentes están en `partials/Cotizacion/`).
- **`result_tipo_empleado` (combo “Tipo de empleado”)** se llena con `Cat_transmisores_by_perfil` → `usp_get_transmisores_by_perfil`. El nombre no lo sugiere: el SP arma los tipos de empleado a partir de los transmisores PM de la empresa (`routes/catalogos-empleados.js:25`).
- `Cat_sucursales_empresa(req, cod_corresponsal)` recibe `cod_corresponsal` pero no lo usa (`src/lib/catalogosBD.js`).

### 6.3 Duplicación e inconsistencias

- **`cat_paises` alimenta combos con 6 consultas distintas** (con o sin `MEX`, con o sin gentilicio, ordenada o no), además de dos SP que filtran por GAFI/RFP. Hay **28** consultas a `cat_paises` en `routes/` y `lib/`; la de “país + nacionalidad” está copiada **12 veces** inline en las rutas.
- **Sucursales de un agente:** la misma consulta sobre `agentes_sucursales` está copiada inline **13 veces** en `routes/`.
- **Tres codificaciones distintas para SÍ/NO** en combos fijos: `S/N` (6 combos), `SI/NO` (5) y `1/0` (3). También se repiten a mano `ACTIVO/INACTIVO` (17), `USD/MXN` (8) y `PF/PM` (7). Ver [sección 5](#5-combos-con-opciones-fijas-en-el-html).
- **Estados:** `Cat_estados` (servidor, en `pld.js`) trae todos los estados de `cat_estados_spmx` sin filtrar por país, mientras que `/ajx/estados` filtra por `cod_pais`.

### 6.4 Datos en la BD local

Estos objetos existen pero están **vacíos** en local, así que sus combos se verán vacíos hasta sembrar una empresa configurada. Todos son configuración o datos **por empresa**, no catálogos maestros:

`plantilla_empresa`, `plantilla_recibos`, `pais_divisa_by_corresponsal`, `cat_identificaciones_by_envio`, `vw_producto_empresa_perfil`, `operaciones_empresa_perfil_transaccional`, `rangos_empresa_perfil_transaccional`, `vw_parentesco_empresa`, `vw_origen_recursos_empresa`, `vw_propositos_empresa`, `pm_datos_generales`, `vw_clientes_pm_all`, `vw_transmisores_permitidos_envio`, `vw_riesgos_cat_destino_recursos_empresa`, `vw_riesgos_cat_parentesco_empresa`.

> Patrón que conviene conocer: muchos combos “por empresa” son **catálogo maestro + configuración de la empresa + plantilla de riesgo**. Por ejemplo, `vw_propositos_empresa` = `cat_propositos` + `propositos_empresa` + `plantilla_empresa`/`plantilla_niveles`. Sin `plantilla_empresa` asignada, esas vistas no devuelven filas.

---

## 7. Propuesta para documentar el sistema

**Formato.** Markdown versionado en el propio repositorio, en `docs/`, como el análisis que ya existe (`docs/analisis-usuarios-menus-parametrizacion.md`). Ventajas: viaja con el código, se revisa en los mismos *commits*/PR, GitHub lo muestra con tablas y diagramas Mermaid, y se puede exportar a PDF/Word si alguien lo necesita. Para consultas tabulares se acompaña de un CSV (este inventario trae [`inventario-combos.csv`](inventario-combos.csv)).

**Referencias de estructura:** [arc42](https://arc42.org) (plantilla de documentación de arquitectura, con secciones de contexto, bloques, vistas de ejecución y decisiones) y el modelo [C4](https://c4model.com) para los diagramas (contexto → contenedores → componentes). Para BD, el formato clásico de **diccionario de datos** (objeto, propósito, columnas, quién lo llena y quién lo lee).

Estructura sugerida:

```text
docs/
├── README.md                         # índice y cómo mantener la documentación
├── 01-arquitectura/
│   ├── contexto.md                   # C4 nivel 1: usuarios, sistema, servicios externos (listas, SFTP, correo)
│   ├── contenedores.md               # C4 nivel 2: Express, MySQL, SFTP, Google Drive
│   └── decisiones/                   # ADRs: una decisión por archivo
├── 02-modulos/                       # una ficha por módulo funcional (rutas, vistas, SP, reglas)
│   ├── envio-remesas.md
│   ├── pago-remesas.md
│   ├── pld-reglas.md
│   └── ...
├── 03-datos/
│   ├── catalogos-combos.md           # ← este documento (hoy en docs/)
│   ├── inventario-combos.csv         #   (hoy en docs/)
│   ├── diccionario-tablas.md         # tablas y vistas: propósito, quién escribe, quién lee
│   └── stored-procedures.md          # SP usados por el código: parámetros, resultado, quién los llama
├── 04-integraciones/                 # proveedores de remesas, listas negras, SFTP
└── 05-operacion/                     # entorno local (Docker, seeds), variables .env, despliegue
```

**Mantenimiento.** El inventario se generó con scripts de análisis estático (vistas → rutas → `lib` → SQL, y AJAX → endpoint). Si se quiere mantener al día, conviene guardar esos scripts en `docs/tools/` y volver a ejecutarlos cuando cambien las vistas. Las fichas de módulo y las decisiones (ADR) sí se escriben a mano.
