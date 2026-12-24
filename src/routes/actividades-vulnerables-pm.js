// Actividades Vulnerables: registro de operaciones de Blindaje de vehículos terrestres de persona moral (PM).
// Flujo: 1 Actividad y cotización → 2 Persona moral y transacción → 3 Confirmación → Comprobante.
// Opción de menú 76 (DB-0007) en Operaciones PM; datos en av_operacion con tipo_persona 'PM' (DB-0008).
// Decisiones (docs/actividades-vulnerables/alcance.md, 2026-12-06 a 2026-12-08):
//   * La PM se elige de las registradas (pm_datos_generales con nivel de riesgo) y la operación usa una de sus
//     cuentas (pm_datos_bancarios); no se modifica su expediente.
//   * Varios beneficiarios controladores por operación, en una lista con Ver detalle, Editar, Quitar y Agregar;
//     cada uno se captura en las pantallas 9.1 a 9.3 (las mismas vistas que PF) y se valida en listas negras.
//   * Una sola pantalla después del paso 1: PM, cuenta origen, datos de seguridad, BC y vehículo.
//   * Reglas PLD de PM (aplicacion_reglas_pld_out_pm, momento 4) al continuar esa pantalla, como el envío de
//     remesa PM; calificación con usp_califica_remesa_out_pm.
// La consulta y el comprobante son los de PF (/actividades-vulnerables/consulta y /comprobante/:folio).
// Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-08
// 2026-12-15 Osiris Quiroz: fase 3b, la PM puede ser "Registrada" (combo) o "Nueva": se captura por secciones
//   (PM-1 a PM-4, como el BC), se valida en listas negras y se da de alta al continuar (operacionAVPM.js).
// 2026-12-16 Osiris Quiroz: DB-0014, la PM "Nueva" solo si la empresa no exige el permiso 77 o el perfil lo tiene (D2).
// 2026-12-17 Osiris Quiroz: fr. VIII Vehículos (DB-0017..0019): el paso 1 muestra solo las actividades de la empresa,
//   sus tipos de operación y, en la VIII, el tipo de vehículo; el vehículo se captura y valida según la fracción.
const express = require("express");
const router = express.Router();
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");
const configAcceso = require("../lib/config_gral");
const fn = require("../lib/catalogosFunctions");
const fn_pld = require("../lib/reglas_pld_in");
const catalogosBD = require("../lib/catalogosBD");
const catalogosAV = require("../lib/catalogosAV");
const operacionAV = require("../lib/operacionAV");
const telefonoPais = require("../lib/telefonoPais");
const operacionAVPM = require("../lib/operacionAVPM");
const listas = require("../lib/Apis/Listas");

const BASE = "/actividades-vulnerables-pm";
const URL_CANCELAR = BASE + "/cancelar";
const C = catalogosAV.CATALOGOS;
const MSG_EXPIRO = "La operación expiró o no es válida, inicia una nueva operación";

// Acceso: la empresa necesita la 74 (Actividades Vulnerables) y operar persona moral; el perfil, la opción 76.
async function validaOperaPM(req, res, next) {
    const r = await pool.query("select ifnull(operaPersonaMoral, 'N') as opera from empresas where idEmpresa = ?", [req.user.IdEmpresaCliente]);
    if (!r.length || r[0].opera !== "S") {
        req.flash("alert_message", "Sin acceso a este módulo, por favor contacta al administrador");
        return res.redirect('/menu');
    }
    next();
}
router.use(BASE, isLoggedIn,
    configAcceso.Valida_acceso_modulo(configAcceso.ID_MODULO_ACTIVIDADES_VULNERABLES),
    configAcceso.Valida_perfil_modulo(configAcceso.ID_MODULO_AV_PM),
    validaOperaPM,
    (req, res, next) => {
        // Las vistas del paso 1 y del BC son las de PF; toman de aquí la URL base y el número de paso.
        res.locals.avBase = BASE;
        res.locals.avPM = true;
        res.locals.avPasoDatos = 2;
        next();
    });

function limpiaSesionAV(req) {
    ["EnvioCotizacion", "cte", "Identificacion", "remesa", "avOp", "avDatos", "avPaso3", "avBC", "avBCs", "avBCCaptura", "avBCIdx", "avRepListas", "avPMCaptura", "avPMNueva",
     "folio_operacion_av", "fecha_registro_av"].forEach(k => delete req.session[k]);
}

function expiro(req, res) {
    req.flash("alert_message", MSG_EXPIRO);
    return res.redirect(BASE + "/new");
}

// Regla PLD que dejó la operación retenida: se conserva para Cumplimiento y se termina en sesión (igual que PF).
async function terminaSiRetenida(req, res, folio, msg) {
    if (!(await operacionAV.operacionRetenida(req, folio))) return false;
    limpiaSesionAV(req);
    req.flash("alert_message", (msg || "La operación no cumple con las reglas de cumplimiento") +
        ". La operación con folio " + folio + " quedó retenida para revisión de Cumplimiento.");
    res.redirect(BASE + "/new");
    return true;
}

// Campos del partial identificacionCte-ctr (pantalla 9.1 del BC).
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

async function catalogosPersona() {
    const [result_paisesNac, result_genero] = await Promise.all([
        pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises"),
        catalogosBD.Cat_genero(),
    ]);
    return { result_paisesNac, result_genero };
}

function dataDomicilio(b) {
    const tipoDom = b.optTipoDom === "I" ? "I" : "N";
    return {
        tipoN: tipoDom == "I" ? "" : "checked", tipoI: tipoDom == "I" ? "checked" : "",
        pais: b.cboPais || "", cp: b.txtCP || "", cboEstado: b.cboEstado || "", cboMuncipio: b.cboMunicipio || "", cboColonia: b.cboColonia || "",
        txtEstado: b.txtEstado || "", txtMunicipio: b.txtMunicipio || "", txtColonia: b.txtColonia || "",
        ciudad: b.txtCiudad || "", calle: b.txtCalle || "", noext: b.txtNumExt || "", noint: b.txtNumInt || "",
    };
}

// ---------- Paso 1: actividad y cotización (vista de PF) ----------

async function renderPaso1(req, res, extra = {}) {
    const fecha = catalogosAV.fechaRegistro(req);
    // 2026-12-17 Osiris Quiroz: DB-0019 solo las actividades de la empresa, con sus tipos de operación y (VIII) de vehículo.
    const [{ actividades, tiposOperacion, tiposVehiculo }, instrumentos, formasPago, divisas, iva, tc] = await Promise.all([
        operacionAV.catalogosPaso1(req, fecha),
        catalogosAV.vigentes(C.INSTRUMENTO, fecha),
        catalogosAV.vigentes(C.FORMA_PAGO, fecha),
        pool.query("select cod_divisa as id, divisa as descripcion from cat_divisas order by cod_divisa <> 'MXN', divisa"),
        pool.query("select valor from parametros_sistema where parametro = 'IVA'"),
        pool.query("select tc from tc_empresa where cod_empresa = ?", [req.user.IdEmpresaCliente]),
    ]);
    const data = extra.data || { cboActividad: actividades.length === 1 ? actividades[0].id : "", cboDivisa: "MXN", optTercero: "0" };
    res.render("actividades-vulnerables/blindaje-paso1", Object.assign({
        folio_operacion: req.session.folio_operacion_av,
        actividades, tiposOperacion, tiposVehiculo, instrumentos, formasPago, divisas, data,
        actividadUnica: actividades.length === 1,
        pct_iva: iva.length ? iva[0].valor : 0,
        tc_usd: tc.length ? tc[0].tc : 0,
    }, extra));
}

router.get(BASE + '/new', isLoggedIn, async (req, res) => {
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
    // Folio de operación en sesión, igual que PF (901 + AAMMDD + aleatorio seguro, sin reutilizar folios).
    let folio_operacion = "";
    for (let intento = 0; intento < 5 && folio_operacion == ""; intento++) {
        const candidato = fn.generarFolio_operacion_av();
        const existe = await pool.query("select 1 from remesas_out where cod_empresa = ? and cve_cobro = ? limit 1", [req.user.IdEmpresaCliente, candidato]);
        if (existe.length == 0) folio_operacion = candidato;
    }
    if (folio_operacion == "") {
        req.flash("alert_message", "No fue posible generar el folio de operación, inténtalo nuevamente");
        return res.redirect('/menu');
    }
    req.session.folio_operacion_av = folio_operacion;
    req.session.fecha_registro_av = catalogosAV.hoy();
    req.session.avBCs = [];
    await renderPaso1(req, res);
});

router.post(BASE + '/new-operacion', isLoggedIn, async (req, res) => {
    if (!req.session.folio_operacion_av) return expiro(req, res);
    const { errores, operacion } = await operacionAV.validarOperacion(req, req.body);
    if (errores.length) return renderPaso1(req, res, { alert_message: errores.join(" "), data: req.body });
    req.session.avOp = operacion;
    // Las reglas PLD toman el importe de EnvioCotizacion. Las de PM se aplican al elegir la persona moral (paso 2):
    // aplicacion_reglas_pld_out_pm no filtra las reglas externas por momento y la regla de listas pide la PM.
    const k = operacionAV.llaves(req);
    req.session.EnvioCotizacion = {
        folio_operacion: req.session.folio_operacion_av, cod_transmisor: k.cod_transmisor, cod_agente: k.cod_corresponsal,
        ImporteEnviar: operacion.monto_mxn, Importe_validar: operacion.monto_mxn, cod_pais_destino: "MEX",
    };
    res.redirect(BASE + '/datos');
});

// ---------- Paso 2: persona moral y transacción ----------

function sesionPaso2(req) {
    return req.session.avOp && req.session.folio_operacion_av;
}

async function renderDatos(req, res, extra = {}) {
    const fecha = catalogosAV.fechaRegistro(req);
    const b = extra.body || req.session.avPaso3 || {};
    const val = (campo, def) => (b[campo] !== undefined ? b[campo] : (def === undefined || def === null ? "" : def));
    const pideCuenta = await operacionAV.pideCuenta(req.session.avOp);
    // Persona moral "Registrada" (combo) o "Nueva" (capturada en las pantallas PM-1 a PM-4).
    const puedeAltaPM = await configAcceso.Puede_alta_pm_av(req);
    const optPMTipo = puedeAltaPM && val("optPMTipo", req.session.avPMNueva ? "N" : "R") === "N" ? "N" : "R";
    const pmNueva = puedeAltaPM && req.session.avPMNueva ? (await operacionAVPM.armar(req, req.session.avPMNueva, pideCuenta)).pm : null;
    const cod_pm = optPMTipo === "R" ? val("cboPM") : "";
    const [result_pm, cuentas, result_actividad, result_origen, catVehiculo] = await Promise.all([
        catalogosBD.Cat_clientes_pm(req),
        cod_pm && pideCuenta ? operacionAV.cuentasPM(req, cod_pm) : [],
        // 2026-12-16 Osiris Quiroz: DB-0016 catálogo UIF de giro mercantil de PM (antes, la matriz de riesgo PF de la empresa).
        catalogosAV.actividadesPorPersona("PM", fecha),
        pool.query("select a.id as id, a.descripcion from vw_origen_recursos_empresa a where a.id_empresa = ? and a.id <> 0 and a.status = 1 and tipo_producto = 'PE'", [req.user.IdEmpresaCliente]),
        operacionAV.catalogosVehiculo(req.session.avOp, fecha),
    ]);
    const optCuenta = val("optCuenta");
    cuentas.forEach(c => { c.seleccionada = c.id === optCuenta || cuentas.length === 1; });
    // Beneficiarios controladores ya capturados (lista con Ver detalle / Editar / Quitar).
    const bcs = [];
    for (const cap of req.session.avBCs || []) bcs.push((await operacionAV.armarBC(req, cap)).bc);
    bcs.forEach((x, i) => { x.idx = i; x.numero = i + 1; });
    // Representante (D4): lo capturado o, la primera vez, el apoderado del expediente de la PM.
    // 2026-12-18 Osiris Quiroz: si la PM no tiene apoderado, el representante de su última operación registrada.
    let pmInfo = null, rep = null;
    if (optPMTipo === "N" && pmNueva) {
        pmInfo = { exige_bc: pmNueva.naturaleza_clave === "9", faltan_datos_sat: false };
    } else if (cod_pm) {
        const rp = await operacionAV.personaMoral(req, cod_pm);
        pmInfo = rp.pm || null;
        if (b.txtRepNombre === undefined) {
            const apo = await operacionAV.representantePM(req, cod_pm);
            if (apo) rep = { nombre: apo.nombre, apaterno: apo.apaterno, amaterno: apo.amaterno, fecNac: apo.fec_nacimiento, rfc: apo.rfc, curp: apo.curp,
                             fuente: apo.fuente, folio: apo.folio };
        }
    }
    rep = rep || { nombre: val("txtRepNombre"), apaterno: val("txtRepApaterno"), amaterno: val("txtRepAmaterno"), fecNac: val("txtRepFecNac"),
                   rfc: val("txtRepRFC"), curp: val("txtRepCURP") };
    // DB-0016: el giro se precarga del expediente de la PM solo si está en el catálogo de giro mercantil (una PM de remesas
    //   trae claves del catálogo viejo y el cajero lo elige). Se guarda en la operación, no en el expediente.
    const giroPM = await catalogosAV.actividadPorClave("PM", optPMTipo === "N" ? (pmNueva || {}).cod_actividad : (pmInfo || {}).cod_actividad, fecha);
    const data = {
        cboPM: cod_pm, optPMTipo, actividad: val("cboActividad", giroPM ? giroPM.clave : ""), origen: val("cboOrigen"), rep,
        optBC: bcs.length ? val("optBC", "1") : "0", figJuridicas: val("txtFigJuridicas"),
        veh: operacionAV.dataVehiculo(val),
    };
    res.render("actividades-vulnerables/blindaje-pm-datos", Object.assign({
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, data, bcs,
        result_pm, cuentas, pideCuenta, pmInfo, pmNueva, puedeAltaPM, result_actividad, result_origen, urlcancelar: URL_CANCELAR,
    }, catVehiculo, extra));
}

router.get(BASE + '/datos', isLoggedIn, async (req, res) => {
    if (!sesionPaso2(req)) return expiro(req, res);
    await renderDatos(req, res);
});

// Cuentas activas de la PM elegida (la vista las pide al cambiar la persona moral).
router.get(BASE + '/cuentas/:cod_pm', isLoggedIn, async (req, res) => {
    if (!sesionPaso2(req)) return res.status(440).json({ error: MSG_EXPIRO });
    const rp = await operacionAV.personaMoral(req, req.params.cod_pm);
    if (rp.error) return res.json({ error: rp.error, cuentas: [] });
    const pideCuenta = await operacionAV.pideCuenta(req.session.avOp);
    res.json({
        pm: { razon_social: rp.pm.razon_social, rfc: rp.pm.rfc, fecha_constitucion: rp.pm.fecha_constitucion, naturaleza: rp.pm.naturaleza,
              exige_bc: rp.pm.exige_bc, faltan_datos_sat: rp.pm.faltan_datos_sat },
        pideCuenta,
        cuentas: pideCuenta ? await operacionAV.cuentasPM(req, rp.pm.cod_pm) : [],
        apoderado: await operacionAV.representantePM(req, rp.pm.cod_pm),
    });
});

router.post(BASE + '/new-datos', isLoggedIn, async (req, res) => {
    if (!sesionPaso2(req)) return expiro(req, res);
    const folio = req.session.folio_operacion_av;
    req.session.avPaso3 = Object.assign({}, req.body);
    // PM nueva: se valida todo con la captura (sin darla de alta todavía) y solo si la pantalla está completa se
    // da de alta en el expediente, se califica y se continúa como una PM registrada.
    const esNueva = req.body.optPMTipo === "N";
    let pmNueva = null;
    if (esNueva) {
        if (!(await configAcceso.Puede_alta_pm_av(req))) return renderDatos(req, res, { alert_message: "Tu perfil no tiene permiso para dar de alta una persona moral nueva; elige una persona moral registrada.", body: Object.assign({}, req.body, { optPMTipo: "R" }) });
        if (!req.session.avPMNueva) return renderDatos(req, res, { alert_message: "Captura la persona moral nueva (botón \"Capturar persona moral\").", body: req.body });
        const ra = await operacionAVPM.armar(req, req.session.avPMNueva, await operacionAV.pideCuenta(req.session.avOp));
        if (ra.errores.length) return renderDatos(req, res, { alert_message: ra.errores.join(" ") + " Corrígelo con \"Editar\" en la persona moral.", body: req.body });
        if (ra.pm.resultado_listas !== "SIN COINCIDENCIA") return renderDatos(req, res, { alert_message: "Falta validar a la persona moral en listas negras; edítala y termina su captura.", body: req.body });
        pmNueva = ra.pm;
    }
    const { errores, datos } = await operacionAV.validarDatosPM(req, req.body, req.session.avBCs || [], req.session.avOp, pmNueva);
    if (errores.length) return renderDatos(req, res, { alert_message: errores.join(" "), body: req.body });

    // Listas negras del representante (como PF). Con coincidencia o sin poder validar no se continúa (C3).
    // Se valida una vez por persona capturada: si regresa sin cambiarla, no se vuelve a consultar el servicio.
    const r = datos.representante;
    const llaveRep = operacionAV.llaveRepresentante(r);
    if (!req.session.avRepListas || req.session.avRepListas.llave !== llaveRep) {
        const resplt = await listas.validaListasNegras({
            busqueda: "GIRO", tipo_persona: "PF", nombre: r.nombre, apaterno: r.apaterno, amaterno: r.amaterno,
            fechanacimientoCon: r.fec_nacimiento, fechanacimientoyyyyMMdd: r.fec_nacimiento, fechanacimiento: r.fec_nacimiento_dmy,
            rfc: r.rfc, curp: r.curp, rfcPM: "", nombrePM: "",
        }, req.user.IdEmpresaCliente, 0);
        if (resplt.code == "01") {
            return renderDatos(req, res, { alert_message: "El representante que realiza la operación tiene coincidencia en listas negras. No es posible continuar; comunícate con el área de cumplimiento.", body: req.body });
        }
        if (resplt.code != "00") {
            return renderDatos(req, res, { alert_message: "No fue posible validar al representante en listas negras: " + (resplt.msg || "intenta de nuevo"), body: req.body });
        }
        req.session.avRepListas = { llave: llaveRep, resultado: "SIN COINCIDENCIA" };
    }
    r.resultado_listas = req.session.avRepListas.resultado;

    if (esNueva) {
        const alta = await operacionAVPM.darDeAlta(req, pmNueva);
        if (alta.cod_pm) req.session.avPMNueva.cod_pm = alta.cod_pm; // un reintento actualiza la misma PM
        if (alta.code === "PLD") {
            // Cayó en una regla PLD del cliente PM: Cumplimiento ya recibió el aviso; la operación no sigue.
            limpiaSesionAV(req);
            req.flash("alert_message", "La persona moral se registró (código " + alta.cod_pm + ") pero quedó en revisión de Cumplimiento: " +
                alta.message + " No es posible continuar la operación.");
            return res.redirect('/menu');
        }
        if (alta.code !== "00") return renderDatos(req, res, { alert_message: alta.message, body: req.body });
        const rp = await operacionAV.personaMoral(req, alta.cod_pm);
        if (rp.error) return renderDatos(req, res, { alert_message: rp.error, body: req.body });
        datos.pm = rp.pm;
        if (datos.cuenta) {
            const cuentas = await operacionAV.cuentasPM(req, alta.cod_pm);
            datos.cuenta = cuentas.find(c => c.id === datos.cuenta.id) || null;
            if (!datos.cuenta) return renderDatos(req, res, { alert_message: "No se encontró la cuenta registrada de la persona moral; intenta de nuevo.", body: req.body });
        }
    }

    req.session.cte = {
        tipo_persona: "PM", cod_cliente: datos.pm.cod_pm, nombre_cliente: datos.pm.razon_social, apaterno_cliente: "", amaterno_cliente: "",
        rfc: datos.pm.rfc, cuenta: datos.cuenta,
    };
    // Preoperación (status F) y reglas PLD de PM (momento 4: incluye listas negras de la razón social).
    const pre = await operacionAV.registrarPreoperacion(req, folio, req.session.avOp, req.session.cte, null);
    if (pre.code != "00") return renderDatos(req, res, { alert_message: pre.message, body: req.body });
    fn_pld.importe_envio = req.session.avOp.monto_mxn;
    try {
        await fn_pld.aplicacion_reglas_pld_out_pm(req, 4, datos.pm.cod_pm,
            { ImporteEnviar: req.session.avOp.monto_mxn, nombre_beneficiario: "", cod_pais_destino: "MEX" });
    } catch (err) {
        console.error("AV PM reglas PLD", err);
        fn_pld.code = "99";
        fn_pld.msg = "No fue posible validar las reglas de cumplimiento, intenta de nuevo";
    }
    if (fn_pld.code != "00") {
        if (await terminaSiRetenida(req, res, folio, fn_pld.msg)) return;
        return renderDatos(req, res, { alert_message: fn_pld.msg || "La persona moral no cumple con las reglas de cumplimiento", body: req.body });
    }
    // Vehículo, BC y datos de seguridad se guardan ya en la preoperación (si se cancela, se conservan). 2026-12-10 Osiris Quiroz
    const det = await operacionAV.guardarDetallePreoperacion(req, folio, req.session.cte, datos);
    if (det.code != "00") return renderDatos(req, res, { alert_message: det.message, body: req.body });
    req.session.avDatos = datos;
    res.redirect(BASE + '/confirmacion');
});

// ---------- Persona moral nueva (pantallas PM-1 a PM-4) ----------
// "Capturar" o "Editar" mandan la pantalla de la PM tal como va (sin validar) a /pm/iniciar. La captura vive en
// req.session.avPMCaptura; al terminar la última sección (con listas negras) pasa a req.session.avPMNueva.

const PM_SECCIONES = ["identificacion", "constitucion", "domicilio", "cuenta"];

// Sin el permiso de alta (DB-0014) no se entra a la captura; "regresar" y "quitar" siempre se permiten.
router.use(BASE + '/pm', async (req, res, next) => {
    if (["/regresar", "/quitar"].includes(req.path) || await configAcceso.Puede_alta_pm_av(req)) return next();
    req.flash("alert_message", "Tu perfil no tiene permiso para dar de alta una persona moral nueva; elige una persona moral registrada.");
    res.redirect(BASE + '/datos');
});

function capturaPM(req, res) {
    if (!sesionPaso2(req)) { expiro(req, res); return null; }
    if (!req.session.avPMCaptura) { res.redirect(BASE + '/datos'); return null; }
    return req.session.avPMCaptura;
}

async function renderPM(req, res, seccion, extra = {}) {
    const cap = req.session.avPMCaptura || {};
    const pideCuenta = await operacionAV.pideCuenta(req.session.avOp);
    const hoy = catalogosAV.hoy();
    const b = extra.body || cap[{ identificacion: "identBody", constitucion: "constBody", domicilio: "domBody", cuenta: "cuentaBody" }[seccion]] || {};
    const ctx = { data: Object.assign({}, b) };
    if (seccion === "identificacion") {
        // 2026-12-16 Osiris Quiroz: DB-0016 giro mercantil del catálogo UIF de PM (antes, todo cat_actividad_economica).
        Object.assign(ctx, await Promise.all([catalogosBD.Cat_nacionalidad(), catalogosAV.actividadesPorPersona("PM", hoy),
            catalogosAV.vigentes(C.NATURALEZA_JURIDICA, hoy), catalogosAV.vigentes(C.TIPO_PERSONA_MORAL, hoy)])
            .then(([n, a, nat, t]) => ({ result_nacionalidad: n, result_actividad: a, result_naturaleza: nat, result_tipo_pm: t })));
        ctx.data.cboNacionalidad = b.cboNacionalidad || "MEX";
    } else if (seccion === "constitucion") {
        ctx.result_empleados = await catalogosBD.Cat_numero_empleados();
        ctx.dataCtrl = { tipoConstitucion: b.cboTipoCtrl1 || "N", pais: b.cboPaisCtrl1 || "MEX", cboEstado: b.cboEstadoCtrl1 || "",
            cboMunicipio: b.cboMunicipioCtrl1 || "", txtEstado: b.txtEstadoCtrl1 || "", txtMunicipio: b.txtMunicipioCtrl1 || "" };
    } else if (seccion === "domicilio") {
        ctx.result_paises_tel = await telefonoPais.paises();
        ctx.data = Object.assign(dataDomicilio(b), { cboTelClavePais: b.cboTelClavePais || telefonoPais.PAIS_DEFAULT, txtTelefono: b.txtTelefono || "",
            txtEmail: b.txtEmail || "", txtWeb: b.txtWeb || "" });
    } else if (seccion === "cuenta") {
        const pais = b.cboPaisOrigenCuenta || "MEX";
        const [paises, divisas, bancos] = await Promise.all([catalogosBD.Cat_paises(), catalogosBD.Cat_divisas(),
            pool.query("select cod_banco, banco from catalogo_bancos where cod_pais = ? and status = 1 order by banco", [pais])]);
        Object.assign(ctx, { result_paises: paises, result_divisas: divisas, result_bancos: bancos });
        ctx.data.cboPaisOrigenCuenta = pais;
        ctx.data.cboDivisaCuenta = b.cboDivisaCuenta || "MXN";
    }
    const ident = cap.identBody || {};
    res.render("actividades-vulnerables/blindaje-pm-nueva-" + seccion, Object.assign({
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, urlcancelar: URL_CANCELAR,
        sub: PM_SECCIONES.indexOf(seccion) + 1, pideCuenta, editando: !!cap.cod_pm || !!req.session.avPMNueva,
        razonPM: (ident.txtRazonSocial || "").toUpperCase(), rfcPM: (ident.txtRFC || "").toUpperCase(),
    }, ctx, extra));
}

// Al terminar la última sección: revalida todo, valida la razón social en listas negras y regresa al paso 2.
async function terminaPM(req, res, seccion) {
    const cap = req.session.avPMCaptura;
    const pideCuenta = await operacionAV.pideCuenta(req.session.avOp);
    const ra = await operacionAVPM.armar(req, cap, pideCuenta);
    if (ra.errores.length) return renderPM(req, res, seccion, { alert_message: ra.errores.join(" ") });
    const llave = [ra.pm.razon_social, ra.pm.rfc].join("|");
    if (cap.resultado_listas !== "SIN COINCIDENCIA" || cap.llave_listas !== llave) {
        const rl = await operacionAVPM.validarListas(req, ra.pm);
        if (rl.code !== "00") return renderPM(req, res, seccion, { alert_message: rl.message });
        cap.resultado_listas = "SIN COINCIDENCIA";
        cap.llave_listas = llave;
    }
    req.session.avPMNueva = cap;
    delete req.session.avPMCaptura;
    req.session.avPaso3 = Object.assign(req.session.avPaso3 || {}, { optPMTipo: "N" });
    req.flash("success_msg", "Persona moral capturada y validada en listas negras. Se da de alta en el expediente al continuar la operación.");
    res.redirect(BASE + '/datos');
}

router.post(BASE + '/pm/iniciar', isLoggedIn, (req, res) => {
    if (!sesionPaso2(req)) return expiro(req, res);
    req.session.avPaso3 = Object.assign({}, req.body, { optPMTipo: "N" });
    req.session.avPMCaptura = req.session.avPMNueva ? JSON.parse(JSON.stringify(req.session.avPMNueva)) : {};
    res.redirect(BASE + '/pm/identificacion');
});

router.get(BASE + '/pm/regresar', isLoggedIn, (req, res) => {
    if (!sesionPaso2(req)) return expiro(req, res);
    delete req.session.avPMCaptura;
    if (req.session.avPaso3 && !req.session.avPMNueva) req.session.avPaso3.optPMTipo = "R";
    res.redirect(BASE + '/datos');
});

router.post(BASE + '/pm/quitar', isLoggedIn, (req, res) => {
    if (!sesionPaso2(req)) return expiro(req, res);
    const codPm = req.session.avPMNueva && req.session.avPMNueva.cod_pm;
    delete req.session.avPMNueva;
    delete req.session.avPMCaptura;
    req.session.avPaso3 = Object.assign({}, req.body, { optPMTipo: "R" });
    req.flash("success_msg", codPm
        ? "Persona moral quitada de la operación. Ya estaba registrada (código " + codPm + "); si la necesitas, elígela como registrada."
        : "Persona moral quitada de la operación.");
    res.redirect(BASE + '/datos');
});

router.get(BASE + '/pm/:seccion', isLoggedIn, async (req, res) => {
    if (!PM_SECCIONES.includes(req.params.seccion)) return res.redirect(BASE + '/datos');
    const cap = capturaPM(req, res);
    if (!cap) return;
    if (req.params.seccion === "cuenta" && !(await operacionAV.pideCuenta(req.session.avOp))) return res.redirect(BASE + '/pm/domicilio');
    await renderPM(req, res, req.params.seccion);
});

router.post(BASE + '/pm/identificacion', isLoggedIn, async (req, res) => {
    const cap = capturaPM(req, res);
    if (!cap) return;
    const r = await operacionAVPM.validarIdentificacion(req, req.body, cap.cod_pm);
    if (r.errores.length) return renderPM(req, res, "identificacion", { alert_message: r.errores.join(" "), campos_error: r.campos.join(", "), body: req.body });
    cap.identBody = Object.assign({}, req.body);
    res.redirect(BASE + '/pm/constitucion');
});

router.post(BASE + '/pm/constitucion', isLoggedIn, async (req, res) => {
    const cap = capturaPM(req, res);
    if (!cap) return;
    if (!cap.identBody) return res.redirect(BASE + '/pm/identificacion');
    const r = await operacionAVPM.validarConstitucion(req, req.body);
    if (r.errores.length) return renderPM(req, res, "constitucion", { alert_message: r.errores.join(" "), campos_error: r.campos.join(", "), body: req.body });
    cap.constBody = Object.assign({}, req.body);
    res.redirect(BASE + '/pm/domicilio');
});

router.post(BASE + '/pm/domicilio', isLoggedIn, async (req, res) => {
    const cap = capturaPM(req, res);
    if (!cap) return;
    if (!cap.identBody) return res.redirect(BASE + '/pm/identificacion');
    const r = await operacionAVPM.validarDomicilio(req, req.body);
    if (r.errores.length) return renderPM(req, res, "domicilio", { alert_message: r.errores.join(" "), campos_error: r.campos.join(", "), body: req.body });
    cap.domBody = Object.assign({}, req.body);
    if (await operacionAV.pideCuenta(req.session.avOp)) return res.redirect(BASE + '/pm/cuenta');
    await terminaPM(req, res, "domicilio");
});

router.post(BASE + '/pm/cuenta', isLoggedIn, async (req, res) => {
    const cap = capturaPM(req, res);
    if (!cap) return;
    if (!cap.identBody || !cap.domBody) return res.redirect(BASE + '/pm/identificacion');
    const r = await operacionAVPM.validarCuenta(req, req.body);
    if (r.errores.length) return renderPM(req, res, "cuenta", { alert_message: r.errores.join(" "), campos_error: r.campos.join(", "), body: req.body });
    cap.cuentaBody = Object.assign({}, req.body);
    await terminaPM(req, res, "cuenta");
});

// ---------- Beneficiarios controladores (pantallas 9.1 a 9.3, vistas de PF) ----------
// "Agregar" o "Editar" mandan la pantalla de la PM tal como va (sin validar) a /bc/iniciar con hfBCIdx (-1 = nuevo).
// La captura vive en req.session.avBCCaptura; al terminar la 9.3 (con listas negras) entra a req.session.avBCs.

function capturaBC(req, res) {
    if (!sesionPaso2(req)) { expiro(req, res); return null; }
    if (!req.session.avBCCaptura) { res.redirect(BASE + '/datos'); return null; }
    return req.session.avBCCaptura;
}

function indiceBC(req, valor) {
    const i = parseInt(valor, 10);
    return Number.isInteger(i) && i >= 0 && i < (req.session.avBCs || []).length ? i : -1;
}

function renderBC(req, res, vista, extra) {
    const cap = req.session.avBCCaptura || {};
    const ident = cap.ident || {};
    const idx = req.session.avBCIdx;
    res.render("actividades-vulnerables/" + vista, Object.assign({
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, urlcancelar: URL_CANCELAR,
        nombreBC: [ident.NombreCte, ident.ApaternoCte, ident.AmaternoCte].join(" ").trim(),
        fechaNacBC: ident.FechaNacimiento, precargado: operacionAV.textoPrecargaBC(cap),
        numeroBC: (idx >= 0 ? idx : (req.session.avBCs || []).length) + 1,
    }, extra));
}

router.post(BASE + '/bc/iniciar', isLoggedIn, (req, res) => {
    if (!sesionPaso2(req)) return expiro(req, res);
    req.session.avPaso3 = Object.assign({}, req.body, { optBC: "1" });
    const idx = indiceBC(req, req.body.hfBCIdx);
    req.session.avBCIdx = idx;
    req.session.avBCCaptura = idx >= 0 ? JSON.parse(JSON.stringify(req.session.avBCs[idx])) : {};
    res.redirect(BASE + '/bc/identificacion');
});

router.post(BASE + '/bc/quitar', isLoggedIn, (req, res) => {
    if (!sesionPaso2(req)) return expiro(req, res);
    req.session.avPaso3 = Object.assign({}, req.body);
    const idx = indiceBC(req, req.body.hfBCIdx);
    if (idx >= 0) req.session.avBCs.splice(idx, 1);
    if (!req.session.avBCs.length) req.session.avPaso3.optBC = "0";
    req.flash("success_msg", "Beneficiario controlador quitado de la operación.");
    res.redirect(BASE + '/datos');
});

router.get(BASE + '/bc/regresar', isLoggedIn, (req, res) => {
    if (!sesionPaso2(req)) return expiro(req, res);
    delete req.session.avBCCaptura;
    delete req.session.avBCIdx;
    if (!(req.session.avBCs || []).length && req.session.avPaso3) req.session.avPaso3.optBC = "0";
    res.redirect(BASE + '/datos');
});

// 9.1 Identificación y "Buscar cliente" (solo precarga; no da de alta)
async function renderBCIdent(req, res, extra = {}) {
    const { result_paisesNac } = await catalogosPersona();
    const cap = req.session.avBCCaptura || {};
    renderBC(req, res, "blindaje-bc-identificacion", Object.assign({ result_paisesNac, data: cap.ident || {} }, extra));
}

router.get(BASE + '/bc/identificacion', isLoggedIn, async (req, res) => {
    if (!capturaBC(req, res)) return;
    await renderBCIdent(req, res);
});

router.post(BASE + '/bc/new-busqueda', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    const ident = leeIdentificacion(req.body);
    const errores = await operacionAV.validarBCIdentificacion(req, ident);
    // La misma persona no se captura dos veces en la operación.
    const llave = operacionAV.llavePersona(ident);
    if ((req.session.avBCs || []).some((x, i) => i !== req.session.avBCIdx && x.ident && operacionAV.llavePersona(x.ident) === llave)) {
        errores.push("Esa persona ya está capturada como beneficiario controlador de la operación.");
    }
    if (errores.length) return renderBCIdent(req, res, { alert_message: errores.join(" "), data: ident });

    const existente = await operacionAV.buscarClienteBC(req, ident);
    if (existente && existente.status == "2") {
        return renderBCIdent(req, res, { alert_message: "No es posible registrar operaciones con esta persona como beneficiario controlador; comunícate con el área correspondiente.", data: ident });
    }
    if (existente && existente.bloqueado == "1") {
        return renderBCIdent(req, res, { alert_message: "El beneficiario controlador está bloqueado; no es posible continuar. Comunícate con el área de cumplimiento.", data: ident });
    }
    // Si no es cliente, se busca su captura más reciente como BC en una operación registrada.
    const anterior = existente ? null : await operacionAV.buscarBCAnterior(req, ident);
    const mismaPersona = cap.ident && operacionAV.llavePersona(cap.ident) === llave;
    if (!mismaPersona) {
        delete cap.datosBody; delete cap.contactoBody;
        const fuente = existente || anterior;
        if (fuente) Object.assign(cap, operacionAV.precargaBC(fuente));
    }
    cap.ident = ident;
    cap.cod_cliente_origen = existente ? existente.cod_cliente : null;
    cap.precarga_folio = anterior ? anterior.folio : null;
    delete cap.resultado_listas;
    res.redirect(BASE + '/bc/datos');
});

// 9.2 Datos adicionales (con RFC y CURP) y domicilio
async function renderBCDatos(req, res, extra = {}) {
    const { result_paisesNac, result_genero } = await catalogosPersona();
    const cap = req.session.avBCCaptura || {};
    const b = extra.body || cap.datosBody || {};
    const data = Object.assign(dataDomicilio(b), {
        paisNacimiento: b.cboPaisNacimiento || "", nacionalidad: b.cboNacionalidad || "", genero: b.cboGenero || "",
        rfc: b.txtRFC || "", curp: b.txtCURP || "",
    });
    renderBC(req, res, "blindaje-bc-datos", Object.assign({ result_paisesNac, result_genero, data }, extra));
}

router.get(BASE + '/bc/datos', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    if (!cap.ident) return res.redirect(BASE + '/bc/identificacion');
    await renderBCDatos(req, res);
});

router.post(BASE + '/bc/new-datos', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    if (!cap.ident) return res.redirect(BASE + '/bc/identificacion');
    const { errores } = await operacionAV.validarBCDatos(req, req.body, cap.ident.FechaNacimientoC);
    if (errores.length) return renderBCDatos(req, res, { alert_message: errores.join(" "), body: req.body });
    cap.datosBody = Object.assign({}, req.body);
    delete cap.resultado_listas;
    res.redirect(BASE + '/bc/contacto');
});

// 9.3 Contacto; al continuar se valida en listas negras y el BC entra a la lista
async function renderBCContacto(req, res, extra = {}) {
    const cap = req.session.avBCCaptura || {};
    const b = extra.body || cap.contactoBody || {};
    renderBC(req, res, "blindaje-bc-contacto", Object.assign({ result_paises_tel: await telefonoPais.paises(),
        data: { telefono_clave_pais: b.cboTelClavePais || telefonoPais.PAIS_DEFAULT, telefono: b.txtTelefono || "", email: b.txtEmail || "" } }, extra));
}

router.get(BASE + '/bc/contacto', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    if (!cap.ident || !cap.datosBody) return res.redirect(BASE + '/bc/datos');
    await renderBCContacto(req, res);
});

router.post(BASE + '/bc/new-contacto', isLoggedIn, async (req, res) => {
    const cap = capturaBC(req, res);
    if (!cap) return;
    if (!cap.ident || !cap.datosBody) return res.redirect(BASE + '/bc/datos');
    const rc = await operacionAV.validarBCContacto(req.body);
    if (rc.errores.length) return renderBCContacto(req, res, { alert_message: rc.errores.join(" "), body: req.body });
    cap.contactoBody = Object.assign({}, req.body);

    const { errores, bc } = await operacionAV.armarBC(req, cap);
    if (errores.length) return renderBCContacto(req, res, { alert_message: errores.join(" "), body: req.body });

    // Listas negras: con coincidencia o sin poder validar no se continúa (duda C3).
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
    req.session.avBCs = req.session.avBCs || [];
    const idx = indiceBC(req, req.session.avBCIdx);
    if (idx >= 0) req.session.avBCs[idx] = cap; else req.session.avBCs.push(cap);
    delete req.session.avBCCaptura;
    delete req.session.avBCIdx;
    if (req.session.avPaso3) req.session.avPaso3.optBC = "1";
    req.flash("success_msg", "Beneficiario controlador capturado y validado en listas negras.");
    res.redirect(BASE + '/datos');
});

// ---------- Paso 3: confirmación ----------

function sesionConfirmacion(req) {
    return req.session.avOp && req.session.cte && req.session.avDatos && req.session.folio_operacion_av;
}

router.get(BASE + '/confirmacion', isLoggedIn, (req, res) => {
    if (!sesionConfirmacion(req)) return expiro(req, res);
    (req.session.avDatos.bcs || []).forEach((x, i) => { x.numero = i + 1; });
    res.render("actividades-vulnerables/blindaje-pm-confirmacion", {
        folio_operacion: req.session.folio_operacion_av, op: req.session.avOp, cte: req.session.cte,
        datos: req.session.avDatos, usuario: req.user,
    });
});

router.post(BASE + '/new-confirmar', isLoggedIn, async (req, res) => {
    if (!sesionConfirmacion(req)) return expiro(req, res);
    if (req.body.chkDeclaracion !== "1") {
        req.flash("alert_message", "Confirma que revisaste los datos con el representante de la persona moral");
        return res.redirect(BASE + '/confirmacion');
    }
    const folio = req.session.folio_operacion_av;
    const op = req.session.avOp;
    const datos = req.session.avDatos;

    // Revalida catálogos vigentes, la actividad asignada a la empresa (DB-0019) y que la PM siga pudiendo operar.
    if (!(await operacionAV.catalogosSiguenVigentes(req, op, datos))) {
        req.flash("alert_message", "Un valor de catálogo de la operación ya no está vigente; inicia una nueva operación");
        return res.redirect(BASE + '/new');
    }
    const rp = await operacionAV.personaMoral(req, req.session.cte.cod_cliente);
    if (rp.error) {
        req.flash("alert_message", rp.error);
        return res.redirect(BASE + '/datos');
    }

    const rs = await operacionAV.confirmar(req, folio, op, req.session.cte, null, datos);
    if (rs.code != "00") {
        req.flash("alert_message", rs.message);
        return res.redirect(BASE + '/confirmacion');
    }
    limpiaSesionAV(req);
    res.redirect('/actividades-vulnerables/comprobante/' + encodeURIComponent(folio));
});

router.get(BASE + '/cancelar', isLoggedIn, async (req, res) => {
    // Cancelar no borra la preoperación: se queda en status 'F', como en Remesas (/operaciones/cancelacionOperacion),
    // para conservar la información de la transacción. 2026-12-09 Osiris Quiroz
    limpiaSesionAV(req);
    res.redirect('/menu');
});

module.exports = router;
