// Actividades Vulnerables: registro de operaciones de Blindaje de vehículos terrestres (PF).
// Flujo: 1 Actividad y cotización → 2 Cliente → 3 Cliente y transacción → 4 Confirmación → Comprobante.
// Alcance y decisiones: docs/actividades-vulnerables/alcance.md y plan-implementacion-blindaje-autos.md
// 2026-11-29 Osiris Quiroz: se reemplaza la copia del envío de remesas por el flujo de blindaje (D1: remesas_out + av_operacion).
const express = require("express");
const router = express.Router();
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");
const configAcceso = require("../lib/config_gral");
// Solo empresas con acceso a la opcion 74 (empresa_modulos_servicios) y perfiles que la tengan (seg_perfil_modulos)
// pueden entrar a /actividades-vulnerables/*, aunque se escriba la URL.
router.use('/actividades-vulnerables', isLoggedIn,
    configAcceso.Valida_acceso_modulo(configAcceso.ID_MODULO_ACTIVIDADES_VULNERABLES),
    configAcceso.Valida_perfil_modulo(configAcceso.ID_MODULO_ACTIVIDADES_VULNERABLES));
const fn = require("../lib/catalogosFunctions");
const fn_pld = require("../lib/reglas_pld_in");
const catalogosBD = require("../lib/catalogosBD");
const catalogosAV = require("../lib/catalogosAV");
const operacionAV = require("../lib/operacionAV");
const listas = require("../lib/Apis/Listas");

const C = catalogosAV.CATALOGOS;
const MSG_EXPIRO = "La operación expiró o no es válida, inicia una nueva operación";

function limpiaSesionAV(req) {
    delete req.session.EnvioCotizacion;
    delete req.session.cte;
    delete req.session.Identificacion;
    delete req.session.remesa;
    delete req.session.avOp;
    delete req.session.avDatos;
    delete req.session.folio_operacion_av;
    delete req.session.fecha_registro_av;
}

function expiro(req, res) {
    req.flash("alert_message", MSG_EXPIRO);
    return res.redirect("/actividades-vulnerables/new");
}

// ---------- Paso 1: actividad y cotización ----------

async function renderPaso1(req, res, extra = {}) {
    const fecha = catalogosAV.fechaRegistro(req);
    const [actividades, tiposOperacion, instrumentos, formasPago, divisas] = await Promise.all([
        catalogosAV.actividadesVigentes(fecha),
        catalogosAV.vigentes(C.TIPO_OPERACION, fecha, operacionAV.FRACCION_BLINDAJE),
        catalogosAV.vigentes(C.INSTRUMENTO, fecha),
        catalogosAV.vigentes(C.FORMA_PAGO, fecha),
        pool.query("select cod_divisa as id, divisa as descripcion from cat_divisas order by cod_divisa <> 'MXN', divisa"),
    ]);
    const iva = await pool.query("select valor from parametros_sistema where parametro = 'IVA'");
    const tc = await pool.query("select tc from tc_empresa where cod_empresa = ?", [req.user.IdEmpresaCliente]);
    const data = extra.data || { cboActividad: (actividades.find(a => a.fraccion === operacionAV.FRACCION_BLINDAJE) || {}).id, cboDivisa: "MXN", optTercero: "0" };
    res.render("actividades-vulnerables/blindaje-paso1", Object.assign({
        folio_operacion: req.session.folio_operacion_av,
        actividades, tiposOperacion, instrumentos, formasPago, divisas, data,
        pct_iva: iva.length ? iva[0].valor : 0,
        tc_usd: tc.length ? tc[0].tc : 0,
    }, extra));
}

router.get('/actividades-vulnerables/new', isLoggedIn, async (req, res) => {
    limpiaSesionAV(req);
    if (!req.user.cod_sucursal) {
        req.flash("alert_message", "Tu usuario no tiene una sucursal asignada; no es posible registrar operaciones");
        return res.redirect('/menu');
    }
    // Folio de operación (901 + AAMMDD + aleatorio seguro) en sesión: los pasos siguientes lo toman de la sesión,
    // nunca del formulario. 2026-11-11 Osiris Quiroz: folio no predecible y sin reutilizar folios existentes
    let folio_operacion = "";
    for (let intento = 0; intento < 5 && folio_operacion == ""; intento++) {
        let candidato = fn.generarFolio_operacion_av();
        let existe = await pool.query("select 1 from remesas_out where cod_empresa = ? and cve_cobro = ? limit 1", [req.user.IdEmpresaCliente, candidato]);
        if (existe.length == 0) folio_operacion = candidato;
    }
    if (folio_operacion == "") {
        req.flash("alert_message", "No fue posible generar el folio de operación, inténtalo nuevamente");
        return res.redirect('/menu');
    }
    req.session.folio_operacion_av = folio_operacion;
    // 2026-11-27 Osiris Quiroz: DB-0002 la fecha de registro decide qué catálogos aplican (vigencias);
    // se fija al generar el folio y se usa igual en todos los pasos y al guardar.
    req.session.fecha_registro_av = catalogosAV.hoy();
    await renderPaso1(req, res);
});

router.post('/actividades-vulnerables/new-operacion', isLoggedIn, async (req, res) => {
    if (!req.session.folio_operacion_av) return expiro(req, res);
    const { errores, operacion } = await operacionAV.validarOperacion(req, req.body);
    if (errores.length) {
        return renderPaso1(req, res, { alert_message: errores.join(" "), data: req.body });
    }
    req.session.avOp = operacion;
    // Las reglas PLD OUT toman transmisor, agente y folio de EnvioCotizacion.
    const k = operacionAV.llaves(req);
    req.session.EnvioCotizacion = {
        folio_operacion: req.session.folio_operacion_av,
        cod_transmisor: k.cod_transmisor,
        cod_agente: k.cod_corresponsal,
        ImporteEnviar: operacion.monto_mxn,
        Importe_validar: operacion.monto_mxn,
    };
    fn_pld.importe_envio = operacion.monto_mxn;
    await fn_pld.aplicacion_reglas_pld_out(req, 6, 0); // Cotización
    if (fn_pld.code != "00") {
        return renderPaso1(req, res, { alert_message: fn_pld.msg || "La operación no cumple con las reglas de cumplimiento", data: req.body });
    }
    res.redirect('/actividades-vulnerables/cliente');
});

// ---------- Paso 2: búsqueda del cliente ----------

async function renderPaso2(req, res, extra = {}) {
    const result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");
    res.render("actividades-vulnerables/blindaje-paso2", Object.assign({
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, result_paisesNac,
    }, extra));
}

router.get('/actividades-vulnerables/cliente', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.folio_operacion_av) return expiro(req, res);
    await renderPaso2(req, res);
});

router.post('/actividades-vulnerables/new-busqueda', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.folio_operacion_av) return expiro(req, res);
    const folio = req.session.folio_operacion_av;
    const ident = {
        identificacion: req.body.cboIdentificacion,
        NumeroIdentificacion: fn.CleanCadena(req.body.txtNumeroIdentificacion || ""),
        fechaExpedicion: req.body.txtFechaExpedicion || "",
        AnioExpedicion: req.body.txtAnioExpedicion || "",
        fechaExpiracion: req.body.txtFechaVigencia || "",
        AnioExpiracion: req.body.txtAnioVigencia || "",
        paisEmision: req.body.cboEmision,
        NombreCte: fn.CleanCadena_incluye_enie(req.body.txtNombreCte || ""),
        ApaternoCte: fn.CleanCadena_incluye_enie(req.body.txtApaterno || ""),
        AmaternoCte: fn.CleanCadena_incluye_enie(req.body.txtAmaterno || ""),
        FechaNacimiento: req.body.txtFechaNacimiento || "",
    };
    ident.FechaNacimientoC = operacionAV.fechaBase(ident.FechaNacimiento);
    ident.fechaExpedicionC = ident.fechaExpedicion ? operacionAV.fechaBase(ident.fechaExpedicion) || null : null;
    ident.fechaExpiracionC = ident.fechaExpiracion ? operacionAV.fechaBase(ident.fechaExpiracion) || null : null;
    ident.AnioExpedicionC = ident.AnioExpedicion || null;
    ident.AnioExpiracionC = ident.AnioExpiracion || null;
    if (!ident.identificacion || !ident.NumeroIdentificacion || !ident.NombreCte || !ident.ApaternoCte || !ident.FechaNacimientoC) {
        return renderPaso2(req, res, { alert_message: "Captura la identificación, el nombre, el apellido paterno y la fecha de nacimiento (dd/mm/aaaa).", data: ident });
    }
    req.session.Identificacion = ident;

    let resultado;
    try {
        resultado = await pool.query("call usp_busquedaCliente (?)", [[req.user.IdEmpresaCliente, ident.NombreCte, ident.ApaternoCte, ident.AmaternoCte,
            ident.FechaNacimientoC, ident.identificacion, ident.NumeroIdentificacion, ident.fechaExpedicionC, ident.fechaExpiracionC,
            ident.AnioExpedicionC, ident.AnioExpiracionC, ident.paisEmision, req.user.IdUser]]);
    } catch (err) {
        console.error("AV busqueda cliente", err);
        return renderPaso2(req, res, { alert_message: "No fue posible buscar al cliente, intenta de nuevo.", data: ident });
    }
    if (resultado.length != 2) {
        return renderPaso2(req, res, { alert_message: "No fue posible identificar al cliente, revisa los datos.", data: ident });
    }
    const r = resultado[0];
    if (r[0].result == "99") return renderPaso2(req, res, { alert_message: r[0].msg, data: ident });
    if (r[0].result == "00") return renderPaso2(req, res, { ShowSeleccion: true, similares: r, data: ident });
    if (r[0].result != "OK") return renderPaso2(req, res, { alert_message: "No fue posible identificar al cliente.", data: ident });

    const dataCliente = await pool.query("Select * from clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, r[0].cod_cliente]);
    const cte = dataCliente[0];
    if (!cte || cte.status == "2") {
        return renderPaso2(req, res, { alert_message: "No es posible realizar operaciones con este cliente, contactar al área correspondiente", data: ident });
    }
    if (cte.bloqueado == "1") {
        return renderPaso2(req, res, { alert_message: "Cliente bloqueado, favor de comunicarse al área de cumplimiento", data: ident });
    }
    req.session.cte = { cod_cliente: cte.cod_cliente, nombre_cliente: cte.nombre_cliente, apaterno_cliente: cte.apaterno_cliente, amaterno_cliente: cte.amaterno_cliente || "" };

    // Preoperación (status F) para que las reglas PLD tengan la operación que evaluar.
    const pre = await operacionAV.registrarPreoperacion(req, folio, req.session.avOp, req.session.cte, ident);
    if (pre.code != "00") return renderPaso2(req, res, { alert_message: pre.message, data: ident });

    fn_pld.importe_envio = req.session.avOp.monto_mxn;
    await fn_pld.aplicacion_reglas_pld_out(req, 4, cte.cod_cliente); // Carga de identificación (incluye listas negras)
    if (fn_pld.code != "00") {
        await operacionAV.cancelarPreoperacion(req, folio);
        return renderPaso2(req, res, { alert_message: fn_pld.msg || "El cliente no cumple con las reglas de cumplimiento", data: ident });
    }
    res.redirect('/actividades-vulnerables/datos');
});

// ---------- Paso 3: cliente y transacción ----------

async function renderPaso3(req, res, extra = {}) {
    const cte = req.session.cte;
    const fecha = catalogosAV.fechaRegistro(req);
    const dataCliente = (await pool.query("Select * from clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cte.cod_cliente]))[0] || {};
    const [result_paisesNac, result_genero, result_actividad, result_origen, result_identificaciones, estadosVehiculo, nivelesBlindaje] = await Promise.all([
        pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises"),
        catalogosBD.Cat_genero(),
        pool.query("select a.cod_actividad as id, b.descripcion as descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? order by b.descripcion", [req.user.IdEmpresaCliente]),
        pool.query("select a.id as id, a.descripcion from vw_origen_recursos_empresa a where a.id_empresa = ? and a.status = 1 and tipo_producto = 'PE'", [req.user.IdEmpresaCliente]),
        catalogosBD.Cat_identificaciones(req),
        catalogosAV.vigentes(C.ESTADO_VEHICULO, fecha),
        catalogosAV.vigentes(C.NIVEL_BLINDAJE, fecha, operacionAV.FRACCION_BLINDAJE),
    ]);
    // Valores: lo capturado (si hubo error) o lo que ya tiene el cliente.
    const b = extra.body || {};
    const val = (campo, def) => (b[campo] !== undefined ? b[campo] : (def === undefined || def === null ? "" : def));
    const tipoDom = val("optTipoDom", dataCliente.tipo_domicilio || "N");
    const data = {
        nombrecompleto: [cte.nombre_cliente, cte.apaterno_cliente, cte.amaterno_cliente].join(" ").trim(),
        fechaNacimiento: req.session.Identificacion.FechaNacimiento,
        paisNacimiento: val("cboPaisNacimiento", dataCliente.pais_nacimiento), nacionalidad: val("cboNacionalidad", dataCliente.nacionalidad),
        genero: val("cboGenero", dataCliente.genero), rfc: val("txtRFC", dataCliente.rfc), curp: val("txtCURP", dataCliente.curp),
        tipoN: tipoDom == "I" ? "" : "checked", tipoI: tipoDom == "I" ? "checked" : "",
        pais: val("cboPais", dataCliente.cod_pais), cp: val("txtCP", dataCliente.cp), cboEstado: val("cboEstado", dataCliente.cod_estado),
        cboMuncipio: val("cboMunicipio", dataCliente.cod_municipio), cboColonia: val("cboColonia", dataCliente.cod_asentamiento ? dataCliente.cod_asentamiento + "|" + dataCliente.cp : ""),
        txtEstado: val("txtEstado", dataCliente.estado), txtMunicipio: val("txtMunicipio", dataCliente.municipio), txtColonia: val("txtColonia", dataCliente.asentamiento),
        ciudad: val("txtCiudad", dataCliente.ciudad), calle: val("txtCalle", dataCliente.calle), noext: val("txtNumExt", dataCliente.no_ext), noint: val("txtNumInt", dataCliente.no_int),
        lada: val("txtLada", dataCliente.lada), telefono: val("txtTelefono", dataCliente.telefono), email: val("txtEmail", dataCliente.email),
        actividad: val("cboActividad", dataCliente.actividadeconomica), origen: val("cboOrigen"),
        optBC: val("optBC", "0"),
        bc: { ident: val("cboBCIdentificacion"), numId: val("txtBCNumId"), anioVenc: val("txtBCAnioVenc"), nombre: val("txtBCNombre"), apaterno: val("txtBCApaterno"),
              amaterno: val("txtBCAmaterno"), fechaNac: val("txtBCFechaNac"), rfc: val("txtBCRFC"), curp: val("txtBCCURP"), domicilio: val("txtBCDomicilio"),
              lada: val("txtBCLada"), telefono: val("txtBCTelefono"), email: val("txtBCEmail") },
        veh: { marca: val("txtMarca"), modelo: val("txtModelo"), anio: val("txtAnio"), vin: val("txtVIN"), repuve: val("txtRepuve"), placas: val("txtPlacas"),
               estado: val("cboEstadoVehiculo"), nivel: val("cboNivelBlindaje") },
    };
    res.render("actividades-vulnerables/blindaje-paso3", Object.assign({
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, data,
        result_paisesNac, result_genero, result_actividad, result_origen, result_identificaciones, estadosVehiculo, nivelesBlindaje,
    }, extra));
}

router.get('/actividades-vulnerables/datos', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.cte || !req.session.folio_operacion_av) return expiro(req, res);
    await renderPaso3(req, res);
});

router.post('/actividades-vulnerables/new-datos', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.cte || !req.session.folio_operacion_av) return expiro(req, res);
    const { errores, datos } = await operacionAV.validarDatos(req, req.body);
    if (errores.length) return renderPaso3(req, res, { alert_message: errores.join(" "), body: req.body });

    // Beneficiario controlador: se valida en listas negras igual que el cliente. Con coincidencia o sin poder
    // validar, no se continúa (duda C3: qué se bloquea cuando el BC tiene coincidencia).
    if (datos.tiene_bc) {
        const bc = datos.bc;
        const resplt = await listas.validaListasNegras({
            busqueda: "GIRO", tipo_persona: "PF", nombre: bc.nombre, apaterno: bc.apaterno, amaterno: bc.amaterno,
            fechanacimientoCon: bc.fec_nacimiento, fechanacimientoyyyyMMdd: bc.fec_nacimiento, fechanacimiento: bc.fec_nacimiento_dmy,
            rfc: bc.rfc, curp: bc.curp, rfcPM: "", nombrePM: "",
        }, req.user.IdEmpresaCliente, 0);
        if (resplt.code == "01") {
            return renderPaso3(req, res, { alert_message: "El beneficiario controlador tiene coincidencia en listas negras. No es posible continuar; comunícate con el área de cumplimiento.", body: req.body });
        }
        if (resplt.code != "00") {
            return renderPaso3(req, res, { alert_message: "No fue posible validar al beneficiario controlador en listas negras: " + (resplt.msg || "intenta de nuevo"), body: req.body });
        }
        bc.resultado_listas = "SIN COINCIDENCIA";
    }
    req.session.avDatos = datos;
    res.redirect('/actividades-vulnerables/confirmacion');
});

// ---------- Paso 4: confirmación ----------

router.get('/actividades-vulnerables/confirmacion', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.cte || !req.session.avDatos || !req.session.folio_operacion_av) return expiro(req, res);
    res.render("actividades-vulnerables/blindaje-confirmacion", {
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, cte: req.session.cte,
        ident: req.session.Identificacion, datos: req.session.avDatos, usuario: req.user,
    });
});

router.post('/actividades-vulnerables/new-confirmar', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.cte || !req.session.avDatos || !req.session.folio_operacion_av) return expiro(req, res);
    if (req.body.chkDeclaracion !== "1") {
        req.flash("alert_message", "Confirma que revisaste los datos con el cliente");
        return res.redirect('/actividades-vulnerables/confirmacion');
    }
    const folio = req.session.folio_operacion_av;
    const op = req.session.avOp;
    const datos = req.session.avDatos;

    // Revalida contra los catálogos vigentes en la fecha de registro (por si un valor se cerró entre pasos).
    const fecha = req.session.fecha_registro_av;
    const vigentes = await Promise.all([
        catalogosAV.actividadVigente(op.actividad.id, fecha),
        catalogosAV.valorVigente(C.TIPO_OPERACION, op.tipo_operacion.id, fecha, operacionAV.FRACCION_BLINDAJE),
        catalogosAV.valorVigente(C.INSTRUMENTO, op.instrumento.id, fecha),
        catalogosAV.valorVigente(C.FORMA_PAGO, op.forma_pago.id, fecha),
        catalogosAV.valorVigente(C.ESTADO_VEHICULO, datos.vehiculo.estado.id, fecha),
        catalogosAV.valorVigente(C.NIVEL_BLINDAJE, datos.vehiculo.nivel.id, fecha, operacionAV.FRACCION_BLINDAJE),
    ]);
    if (vigentes.some(v => !v)) {
        req.flash("alert_message", "Un valor de catálogo de la operación ya no está vigente; inicia una nueva operación");
        return res.redirect('/actividades-vulnerables/new');
    }

    fn_pld.importe_envio = op.monto_mxn;
    fn_pld.nacionalidad = datos.cliente.nacionalidad;
    await fn_pld.aplicacion_reglas_pld_out(req, 5, req.session.cte.cod_cliente); // Envío (registro)
    if (fn_pld.code != "00") {
        req.flash("alert_message", fn_pld.msg || "La operación no cumple con las reglas de cumplimiento");
        return res.redirect('/actividades-vulnerables/confirmacion');
    }

    const rs = await operacionAV.confirmar(req, folio, op, req.session.cte, req.session.Identificacion, datos);
    if (rs.code != "00") {
        req.flash("alert_message", rs.message);
        return res.redirect('/actividades-vulnerables/confirmacion');
    }
    limpiaSesionAV(req);
    res.redirect('/actividades-vulnerables/comprobante/' + encodeURIComponent(folio));
});

router.get('/actividades-vulnerables/cancelar', isLoggedIn, async (req, res) => {
    try {
        await operacionAV.cancelarPreoperacion(req, req.session.folio_operacion_av);
    } catch (err) {
        console.error("AV cancelar", err);
    }
    limpiaSesionAV(req);
    res.redirect('/menu');
});

// ---------- Comprobante y consulta ----------

router.get('/actividades-vulnerables/comprobante/:folio', isLoggedIn, async (req, res) => {
    const operacion = await operacionAV.obtener(req.user.IdEmpresaCliente, String(req.params.folio || "").substring(0, 25));
    if (!operacion) {
        req.flash("alert_message", "No se encontró la operación");
        return res.redirect('/actividades-vulnerables/consulta');
    }
    res.render("actividades-vulnerables/blindaje-comprobante", { operacion });
});

router.get('/actividades-vulnerables/consulta', isLoggedIn, async (req, res) => {
    const hoy = catalogosAV.hoy();
    const desde = operacionAV.fechaBase(req.query.desde) || hoy.substring(0, 8) + "01";
    const hasta = operacionAV.fechaBase(req.query.hasta) || hoy;
    const folio = String(req.query.folio || "").trim().toUpperCase().substring(0, 25);
    const operaciones = await operacionAV.listar(req.user.IdEmpresaCliente, desde, hasta, folio);
    const dmy = f => f.split("-").reverse().join("/");
    res.render("actividades-vulnerables/consulta", { operaciones, filtro: { desde: dmy(desde), hasta: dmy(hasta), folio } });
});

// Valores vigentes de un catálogo AV en la fecha de registro de la operación en curso.
// GET /actividades-vulnerables/catalogos/FORMA_PAGO
// GET /actividades-vulnerables/catalogos/TIPO_OPERACION?fraccion=IX
// GET /actividades-vulnerables/catalogos/ACTIVIDADES
// 2026-11-27 Osiris Quiroz: DB-0002 catálogos con vigencia
router.get('/actividades-vulnerables/catalogos/:catalogo', isLoggedIn, async (req, res) => {
    const catalogo = String(req.params.catalogo || "").toUpperCase();
    const fraccion = String(req.query.fraccion || "");
    const fecha = catalogosAV.fechaRegistro(req);
    try {
        if (catalogo === "ACTIVIDADES") {
            return res.json({ fecha, valores: await catalogosAV.actividadesVigentes(fecha) });
        }
        if (!catalogosAV.CATALOGOS[catalogo]) {
            return res.status(404).json({ error: "Catálogo no encontrado" });
        }
        return res.json({ fecha, valores: await catalogosAV.vigentes(catalogo, fecha, fraccion) });
    } catch (err) {
        console.error("catalogos AV", catalogo, err);
        return res.status(500).json({ error: "No fue posible obtener el catálogo" });
    }
});

module.exports = router;
