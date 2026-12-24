// Actividades Vulnerables: registro de operaciones de Blindaje de vehículos terrestres (PF).
// Flujo: 1 Actividad y cotización → 2 Cliente → 3 Cliente y transacción → 4 Confirmación → Comprobante.
// Alcance y decisiones: docs/actividades-vulnerables/alcance.md y plan-implementacion-blindaje-autos.md
// 2026-11-29 Osiris Quiroz: se reemplaza la copia del envío de remesas por el flujo de blindaje (D1: remesas_out + av_operacion).
// 2026-12-04 Osiris Quiroz: DB-0005 el beneficiario controlador se captura en sus propias pantallas (9.1 a 9.3 del
//   documento oficial) al marcar "Sí" en el paso 3, y se guarda en av_operacion_bc.
// 2026-12-04 Osiris Quiroz: DB-0006 opción 75 "Consulta de Actividades Vulnerables": la consulta y el comprobante
//   se abren con la 74 o la 75; el registro de operaciones sigue pidiendo la 74.
// 2026-12-05 Osiris Quiroz: si una regla PLD deja la operación retenida, se conserva para Cumplimiento y se termina
//   la operación en sesión (antes se borraba y, con el mismo folio, el reintento pasaba la regla).
// 2026-12-08 Osiris Quiroz: DB-0008 la versión de persona moral vive en actividades-vulnerables-pm.js y reusa las
//   vistas del paso 1 y del BC (URL base en res.locals.avBase).
// 2026-12-17 Osiris Quiroz: fr. VIII Vehículos (DB-0017..0019): el paso 1 muestra solo las actividades de la empresa,
//   sus tipos de operación y, en la VIII, el tipo de vehículo; el vehículo se captura y valida según la fracción.
const express = require("express");
const router = express.Router();
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");
const configAcceso = require("../lib/config_gral");
// Solo empresas con acceso a la opcion 74 (empresa_modulos_servicios) pueden entrar a /actividades-vulnerables/*,
// aunque se escriba la URL. La consulta y el comprobante piden en el perfil (seg_perfil_modulos) la 74 o la 75;
// todo lo demas (registro de la operacion) pide la 74.
const ID_AV = configAcceso.ID_MODULO_ACTIVIDADES_VULNERABLES, ID_CONSULTA_AV = configAcceso.ID_MODULO_CONSULTA_AV;
const validaPerfilRegistro = configAcceso.Valida_perfil_modulo(ID_AV);
router.use('/actividades-vulnerables', isLoggedIn,
    configAcceso.Valida_acceso_modulo(ID_AV),
    configAcceso.Valida_perfil_modulo(ID_AV, ID_CONSULTA_AV),
    (req, res, next) => /^\/(consulta|comprobante\/)/.test(req.path) ? next() : validaPerfilRegistro(req, res, next));
// 2026-12-08 Osiris Quiroz: las vistas del paso 1 y del BC son las mismas para PM (/actividades-vulnerables-pm);
//   toman de aquí la URL base y el número del paso de datos.
router.use('/actividades-vulnerables', (req, res, next) => {
    res.locals.avBase = '/actividades-vulnerables';
    res.locals.avPasoDatos = 3;
    next();
});
const fn = require("../lib/catalogosFunctions");
const fn_pld = require("../lib/reglas_pld_in");
const catalogosBD = require("../lib/catalogosBD");
const catalogosAV = require("../lib/catalogosAV");
const operacionAV = require("../lib/operacionAV");
const telefonoPais = require("../lib/telefonoPais");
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
    delete req.session.avPaso3;
    delete req.session.avBC;
    delete req.session.avBCCaptura;
    delete req.session.folio_operacion_av;
    delete req.session.fecha_registro_av;
}

const URL_CANCELAR = "/actividades-vulnerables/cancelar";

// Regla PLD que detuvo la operación. Si la dejó retenida (bloqueo en remesas_out_bloqueadas), la operación se
// conserva para Cumplimiento, se termina en sesión y se regresa a una operación nueva. Regresa true si la retuvo.
async function terminaSiRetenida(req, res, folio, msg) {
    if (!(await operacionAV.operacionRetenida(req, folio))) return false;
    limpiaSesionAV(req);
    req.flash("alert_message", (msg || "La operación no cumple con las reglas de cumplimiento") +
        ". La operación con folio " + folio + " quedó retenida para revisión de Cumplimiento.");
    res.redirect('/actividades-vulnerables/new');
    return true;
}

// Campos del partial identificacionCte-ctr (cliente en el paso 2 y beneficiario controlador en la pantalla 9.1).
function leeIdentificacion(body) {
    const ident = {
        identificacion: body.cboIdentificacion,
        NumeroIdentificacion: fn.CleanCadena(body.txtNumeroIdentificacion || ""),
        fechaExpedicion: body.txtFechaExpedicion || "",
        AnioExpedicion: body.txtAnioExpedicion || "",
        fechaExpiracion: body.txtFechaVigencia || "",
        AnioExpiracion: body.txtAnioVigencia || "",
        paisEmision: body.cboEmision,
        NombreCte: fn.CleanCadena_incluye_enie(body.txtNombreCte || ""),
        ApaternoCte: fn.CleanCadena_incluye_enie(body.txtApaterno || ""),
        AmaternoCte: fn.CleanCadena_incluye_enie(body.txtAmaterno || ""),
        FechaNacimiento: body.txtFechaNacimiento || "",
    };
    ident.FechaNacimientoC = operacionAV.fechaBase(ident.FechaNacimiento);
    ident.fechaExpedicionC = ident.fechaExpedicion ? operacionAV.fechaBase(ident.fechaExpedicion) || null : null;
    ident.fechaExpiracionC = ident.fechaExpiracion ? operacionAV.fechaBase(ident.fechaExpiracion) || null : null;
    ident.AnioExpedicionC = ident.AnioExpedicion || null;
    ident.AnioExpiracionC = ident.AnioExpiracion || null;
    return ident;
}

async function catalogosPersona(req) {
    const [result_paisesNac, result_genero] = await Promise.all([
        pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises"),
        catalogosBD.Cat_genero(),
    ]);
    return { result_paisesNac, result_genero };
}

// Valores para el partial domicilio.hbs a partir de los campos del formulario.
function dataDomicilio(b) {
    const tipoDom = b.optTipoDom === "I" ? "I" : "N";
    return {
        tipoN: tipoDom == "I" ? "" : "checked", tipoI: tipoDom == "I" ? "checked" : "",
        pais: b.cboPais || "", cp: b.txtCP || "", cboEstado: b.cboEstado || "", cboMuncipio: b.cboMunicipio || "", cboColonia: b.cboColonia || "",
        txtEstado: b.txtEstado || "", txtMunicipio: b.txtMunicipio || "", txtColonia: b.txtColonia || "",
        ciudad: b.txtCiudad || "", calle: b.txtCalle || "", noext: b.txtNumExt || "", noint: b.txtNumInt || "",
    };
}

function expiro(req, res) {
    req.flash("alert_message", MSG_EXPIRO);
    return res.redirect("/actividades-vulnerables/new");
}

// ---------- Paso 1: actividad y cotización ----------

async function renderPaso1(req, res, extra = {}) {
    const fecha = catalogosAV.fechaRegistro(req);
    // 2026-12-17 Osiris Quiroz: DB-0019 solo las actividades de la empresa, con sus tipos de operación y (VIII) de vehículo.
    const [{ actividades, tiposOperacion, tiposVehiculo }, instrumentos, formasPago, divisas] = await Promise.all([
        operacionAV.catalogosPaso1(req, fecha),
        catalogosAV.vigentes(C.INSTRUMENTO, fecha),
        catalogosAV.vigentes(C.FORMA_PAGO, fecha),
        pool.query("select cod_divisa as id, divisa as descripcion from cat_divisas order by cod_divisa <> 'MXN', divisa"),
    ]);
    const iva = await pool.query("select valor from parametros_sistema where parametro = 'IVA'");
    const tc = await pool.query("select tc from tc_empresa where cod_empresa = ?", [req.user.IdEmpresaCliente]);
    const data = extra.data || { cboActividad: actividades.length === 1 ? actividades[0].id : "", cboDivisa: "MXN", optTercero: "0" };
    res.render("actividades-vulnerables/blindaje-paso1", Object.assign({
        folio_operacion: req.session.folio_operacion_av,
        actividades, tiposOperacion, tiposVehiculo, instrumentos, formasPago, divisas, data,
        actividadUnica: actividades.length === 1,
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
    // DB-0019: sin actividades asignadas no hay qué registrar. 2026-12-17 Osiris Quiroz
    if (!(await catalogosAV.actividadesEmpresa(req.user.IdEmpresaCliente, catalogosAV.hoy())).length) {
        req.flash("alert_message", "Tu empresa no tiene actividades vulnerables asignadas; comunícate con el administrador del sistema");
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
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, result_paisesNac, urlcancelar: URL_CANCELAR,
    }, extra));
}

router.get('/actividades-vulnerables/cliente', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.folio_operacion_av) return expiro(req, res);
    await renderPaso2(req, res);
});

router.post('/actividades-vulnerables/new-busqueda', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.folio_operacion_av) return expiro(req, res);
    const folio = req.session.folio_operacion_av;
    const ident = leeIdentificacion(req.body);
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
        if (await terminaSiRetenida(req, res, folio, fn_pld.msg)) return;
        return renderPaso2(req, res, { alert_message: fn_pld.msg || "El cliente no cumple con las reglas de cumplimiento", data: ident });
    }
    res.redirect('/actividades-vulnerables/datos');
});

// ---------- Paso 3: cliente y transacción ----------

async function renderPaso3(req, res, extra = {}) {
    const cte = req.session.cte;
    const fecha = catalogosAV.fechaRegistro(req);
    const dataCliente = (await pool.query("Select * from clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cte.cod_cliente]))[0] || {};
    const [persona, result_actividad, result_origen, catVehiculo] = await Promise.all([
        catalogosPersona(req),
        // 2026-12-16 Osiris Quiroz: DB-0016 catálogo UIF de actividad económica de PF (antes, la matriz de riesgo de la empresa).
        catalogosAV.actividadesPorPersona("PF", fecha),
        pool.query("select a.id as id, a.descripcion from vw_origen_recursos_empresa a where a.id_empresa = ? and a.id <> 0 and a.status = 1 and tipo_producto = 'PE'", [req.user.IdEmpresaCliente]),
        operacionAV.catalogosVehiculo(req.session.avOp, fecha),
    ]);
    // Valores: lo capturado (con error, o guardado al ir a las pantallas del BC) o lo que ya tiene el cliente.
    const b = extra.body || req.session.avPaso3 || {};
    const val = (campo, def) => (b[campo] !== undefined ? b[campo] : (def === undefined || def === null ? "" : def));
    const tipoDom = val("optTipoDom", dataCliente.tipo_domicilio || "N");
    // DB-0016: la actividad del expediente se precarga solo si está en el catálogo de PF (un cliente de remesas trae claves
    //   del catálogo viejo). Antes se leía dataCliente.actividadeconomica, que no existe (la columna es actividadEconomica).
    const actCliente = await catalogosAV.actividadPorClave("PF", dataCliente.actividadEconomica, fecha);
    // Beneficiario controlador ya capturado: resumen para el "+" (punto 10 del documento).
    let bc = null;
    if (req.session.avBC) bc = (await operacionAV.armarBC(req, req.session.avBC)).bc;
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
        // DB-0021: número completo; un cliente anterior trae la lada aparte y sin país (se propone México)
        telefono_clave_pais: val("cboTelClavePais", dataCliente.telefono_clave_pais || telefonoPais.PAIS_DEFAULT), telefono: val("txtTelefono", telefonoPais.numeroCompleto(dataCliente)), email: val("txtEmail", dataCliente.email),
        actividad: val("cboActividad", actCliente ? actCliente.clave : ""), origen: val("cboOrigen"),
        // Sin BC capturado la respuesta solo puede ser "No": el "Sí" abre su captura.
        optBC: bc ? val("optBC", "1") : "0",
        bc, figJuridicas: val("txtFigJuridicas"),
        veh: operacionAV.dataVehiculo(val),
    };
    res.render("actividades-vulnerables/blindaje-paso3", Object.assign({
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, data, result_paises_tel: await telefonoPais.paises(),
        result_paisesNac: persona.result_paisesNac, result_genero: persona.result_genero, result_actividad, result_origen,
    }, catVehiculo, extra));
}

router.get('/actividades-vulnerables/datos', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.cte || !req.session.folio_operacion_av) return expiro(req, res);
    await renderPaso3(req, res);
});

router.post('/actividades-vulnerables/new-datos', isLoggedIn, async (req, res) => {
    if (!req.session.avOp || !req.session.cte || !req.session.folio_operacion_av) return expiro(req, res);
    // Se guarda lo capturado para regresar al paso 3 desde la confirmación sin perderlo.
    req.session.avPaso3 = Object.assign({}, req.body);
    const { errores, datos } = await operacionAV.validarDatos(req, req.body);
    if (errores.length) return renderPaso3(req, res, { alert_message: errores.join(" "), body: req.body });
    // Domicilio, vehículo, BC y datos de seguridad se guardan ya en la preoperación (si se cancela, se conservan). 2026-12-10 Osiris Quiroz
    const det = await operacionAV.guardarDetallePreoperacion(req, req.session.folio_operacion_av, req.session.cte, datos);
    if (det.code != "00") return renderPaso3(req, res, { alert_message: det.message, body: req.body });
    if (!datos.tiene_bc) delete req.session.avBC;
    req.session.avDatos = datos;
    res.redirect('/actividades-vulnerables/confirmacion');
});

// ---------- Paso 3: beneficiario controlador (pantallas 9.1 a 9.3) ----------
// Al marcar "Sí" el paso 3 se guarda tal como va (sin validar) y se abren las pantallas del BC. Lo que se captura
// vive en req.session.avBCCaptura; al terminar la 9.3 (con listas negras) pasa a req.session.avBC y se regresa al
// paso 3. "Regresar" descarta la captura en curso y deja el BC anterior, si lo había.

function sesionPaso3(req) {
    return req.session.avOp && req.session.cte && req.session.folio_operacion_av;
}

function capturaBC(req, res) {
    if (!sesionPaso3(req)) { expiro(req, res); return null; }
    if (!req.session.avBCCaptura) { res.redirect('/actividades-vulnerables/datos'); return null; }
    return req.session.avBCCaptura;
}

function renderBC(req, res, vista, extra) {
    const cap = req.session.avBCCaptura || {};
    const ident = cap.ident || {};
    res.render("actividades-vulnerables/" + vista, Object.assign({
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, urlcancelar: URL_CANCELAR,
        nombreBC: [ident.NombreCte, ident.ApaternoCte, ident.AmaternoCte].join(" ").trim(),
        fechaNacBC: ident.FechaNacimiento, precargado: operacionAV.textoPrecargaBC(cap),
    }, extra));
}

router.post('/actividades-vulnerables/bc/iniciar', isLoggedIn, async (req, res) => {
    if (!sesionPaso3(req)) return expiro(req, res);
    req.session.avPaso3 = Object.assign({}, req.body, { optBC: "1" });
    // Editar un BC ya capturado parte de sus datos; si no hay, se empieza en blanco.
    req.session.avBCCaptura = req.session.avBC ? JSON.parse(JSON.stringify(req.session.avBC)) : {};
    res.redirect('/actividades-vulnerables/bc/identificacion');
});

router.get('/actividades-vulnerables/bc/regresar', isLoggedIn, (req, res) => {
    if (!sesionPaso3(req)) return expiro(req, res);
    delete req.session.avBCCaptura;
    if (!req.session.avBC && req.session.avPaso3) req.session.avPaso3.optBC = "0";
    res.redirect('/actividades-vulnerables/datos');
});

// 9.1 Identificación y "Buscar cliente"
async function renderBCIdent(req, res, extra = {}) {
    const { result_paisesNac } = await catalogosPersona(req);
    const cap = req.session.avBCCaptura || {};
    renderBC(req, res, "blindaje-bc-identificacion", Object.assign({ result_paisesNac, data: cap.ident || {} }, extra));
}

router.get('/actividades-vulnerables/bc/identificacion', isLoggedIn, async (req, res) => {
    if (!capturaBC(req, res)) return;
    await renderBCIdent(req, res);
});

router.post('/actividades-vulnerables/bc/new-busqueda', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    const ident = leeIdentificacion(req.body);
    const errores = await operacionAV.validarBCIdentificacion(req, ident);
    if (errores.length) return renderBCIdent(req, res, { alert_message: errores.join(" "), data: ident });

    // Solo lectura: si la persona ya es cliente se precargan sus datos; nunca se da de alta (N6 simulada).
    const existente = await operacionAV.buscarClienteBC(req, ident);
    if (existente && existente.cod_cliente == req.session.cte.cod_cliente) {
        return renderBCIdent(req, res, { alert_message: "El beneficiario controlador debe ser una persona distinta al cliente.", data: ident });
    }
    if (existente && existente.status == "2") {
        return renderBCIdent(req, res, { alert_message: "No es posible registrar operaciones con esta persona como beneficiario controlador; comunícate con el área correspondiente.", data: ident });
    }
    if (existente && existente.bloqueado == "1") {
        return renderBCIdent(req, res, { alert_message: "El beneficiario controlador está bloqueado; no es posible continuar. Comunícate con el área de cumplimiento.", data: ident });
    }
    const codOrigen = existente ? existente.cod_cliente : null;
    // Si no es cliente, se busca su captura más reciente como BC en una operación registrada. 2026-12-15 Osiris Quiroz
    const anterior = existente ? null : await operacionAV.buscarBCAnterior(req, ident);
    const mismaPersona = cap.ident && cap.ident.NombreCte === ident.NombreCte && cap.ident.ApaternoCte === ident.ApaternoCte &&
        cap.ident.AmaternoCte === ident.AmaternoCte && cap.ident.FechaNacimientoC === ident.FechaNacimientoC;
    if (!mismaPersona) {
        // Otra persona: se descarta lo capturado antes y, si existe como cliente o como BC anterior, se precargan sus datos.
        delete cap.datosBody; delete cap.contactoBody; delete cap.resultado_listas;
        const fuente = existente || anterior;
        if (fuente) Object.assign(cap, operacionAV.precargaBC(fuente));
    }
    cap.ident = ident;
    cap.cod_cliente_origen = codOrigen;
    cap.precarga_folio = anterior ? anterior.folio : null;
    delete cap.resultado_listas; // cambió la identificación: se vuelve a validar en listas al terminar
    res.redirect('/actividades-vulnerables/bc/datos');
});

// 9.2 Datos adicionales y domicilio
async function renderBCDatos(req, res, extra = {}) {
    const { result_paisesNac, result_genero } = await catalogosPersona(req);
    const cap = req.session.avBCCaptura || {};
    const b = extra.body || cap.datosBody || {};
    const data = Object.assign(dataDomicilio(b), {
        paisNacimiento: b.cboPaisNacimiento || "", nacionalidad: b.cboNacionalidad || "", genero: b.cboGenero || "",
        rfc: b.txtRFC || "", curp: b.txtCURP || "",
    });
    renderBC(req, res, "blindaje-bc-datos", Object.assign({ result_paisesNac, result_genero, data }, extra));
}

router.get('/actividades-vulnerables/bc/datos', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    if (!cap.ident) return res.redirect('/actividades-vulnerables/bc/identificacion');
    await renderBCDatos(req, res);
});

router.post('/actividades-vulnerables/bc/new-datos', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    if (!cap.ident) return res.redirect('/actividades-vulnerables/bc/identificacion');
    const { errores } = await operacionAV.validarBCDatos(req, req.body, cap.ident.FechaNacimientoC);
    if (errores.length) return renderBCDatos(req, res, { alert_message: errores.join(" "), body: req.body });
    cap.datosBody = Object.assign({}, req.body);
    delete cap.resultado_listas;
    res.redirect('/actividades-vulnerables/bc/contacto');
});

// 9.3 Contacto; al continuar se valida en listas negras y se regresa al paso 3
async function renderBCContacto(req, res, extra = {}) {
    const cap = req.session.avBCCaptura || {};
    const b = extra.body || cap.contactoBody || {};
    renderBC(req, res, "blindaje-bc-contacto", Object.assign({ result_paises_tel: await telefonoPais.paises(),
        data: { telefono_clave_pais: b.cboTelClavePais || telefonoPais.PAIS_DEFAULT, telefono: b.txtTelefono || "", email: b.txtEmail || "" } }, extra));
}

router.get('/actividades-vulnerables/bc/contacto', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    if (!cap.ident || !cap.datosBody) return res.redirect('/actividades-vulnerables/bc/datos');
    await renderBCContacto(req, res);
});

router.post('/actividades-vulnerables/bc/new-contacto', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    if (!cap.ident || !cap.datosBody) return res.redirect('/actividades-vulnerables/bc/datos');
    const rc = await operacionAV.validarBCContacto(req.body);
    if (rc.errores.length) return renderBCContacto(req, res, { alert_message: rc.errores.join(" "), body: req.body });
    cap.contactoBody = Object.assign({}, req.body);

    // Revalida todo junto antes de consultar listas.
    const { errores, bc } = await operacionAV.armarBC(req, cap);
    if (errores.length) return renderBCContacto(req, res, { alert_message: errores.join(" "), body: req.body });

    // Listas negras: con coincidencia o sin poder validar no se continúa (duda C3: qué se bloquea con el BC).
    const resplt = await listas.validaListasNegras({
        busqueda: "GIRO", tipo_persona: "PF", nombre: bc.nombre, apaterno: bc.apaterno, amaterno: bc.amaterno,
        fechanacimientoCon: bc.fec_nacimiento, fechanacimientoyyyyMMdd: bc.fec_nacimiento, fechanacimiento: bc.fec_nacimiento_dmy,
        rfc: bc.rfc, curp: bc.curp, rfcPM: "", nombrePM: "",
    }, req.user.IdEmpresaCliente, 0);
    if (resplt.code == "01") {
        return renderBCContacto(req, res, { alert_message: "El beneficiario controlador tiene coincidencia en listas negras. No es posible continuar; comunícate con el área de cumplimiento.", body: req.body });
    }
    if (resplt.code != "00") {
        return renderBCContacto(req, res, { alert_message: "No fue posible validar al beneficiario controlador en listas negras: " + (resplt.msg || "intenta de nuevo"), body: req.body });
    }
    cap.resultado_listas = "SIN COINCIDENCIA";
    req.session.avBC = cap;
    delete req.session.avBCCaptura;
    if (req.session.avPaso3) req.session.avPaso3.optBC = "1";
    req.flash("success_msg", "Beneficiario controlador capturado y validado en listas negras.");
    res.redirect('/actividades-vulnerables/datos');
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

    // Revalida contra los catálogos vigentes en la fecha de registro (por si un valor se cerró entre pasos) y que la
    // actividad siga asignada a la empresa (DB-0019).
    if (!(await operacionAV.catalogosSiguenVigentes(req, op, datos))) {
        req.flash("alert_message", "Un valor de catálogo de la operación ya no está vigente; inicia una nueva operación");
        return res.redirect('/actividades-vulnerables/new');
    }

    fn_pld.importe_envio = op.monto_mxn;
    fn_pld.nacionalidad = datos.cliente.nacionalidad;
    await fn_pld.aplicacion_reglas_pld_out(req, 5, req.session.cte.cod_cliente); // Envío (registro)
    if (fn_pld.code != "00") {
        if (await terminaSiRetenida(req, res, folio, fn_pld.msg)) return;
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
    // Cancelar no borra la preoperación: se queda en status 'F', como en Remesas (/operaciones/cancelacionOperacion),
    // para conservar la información de la transacción. 2026-12-09 Osiris Quiroz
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
