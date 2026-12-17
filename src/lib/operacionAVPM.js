/*
 * Actividades Vulnerables PM, fase 3b: alta de una persona moral nueva dentro del flujo de la operación.
 *
 * La captura va por secciones, como el beneficiario controlador (pantallas PM-1 a PM-4), y vive en
 * req.session.avPMCaptura = { identBody, constBody, domBody, cuentaBody, resultado_listas, cod_pm }.
 * Al terminar la última sección se valida la razón social en listas negras y pasa a req.session.avPMNueva.
 * La PM se da de alta en el expediente hasta que el usuario continúa el paso 2 (darDeAlta).
 *
 * Decisiones (2026-12-15):
 *   - Se piden todos los campos de Datos Generales de Mantenimiento PM, pero solo son obligatorios los del
 *     aviso del SAT; escritura, folio mercantil, objeto social, empleados, web y lugar de constitución quedan
 *     opcionales y los completa Cumplimiento (D1). origen_alta = 'AV'.
 *   - La cuenta se pide solo si el pago sale de una cuenta (D3, operacionAV.pideCuenta).
 *   - El representante se guarda solo en la operación (rep_*), no como apoderado del expediente.
 *
 * Diseño: docs/actividades-vulnerables/plan-alta-pm-en-flujo-av.md (4.2)
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-15
 */
const pool = require("../database");
const catalogosAV = require("./catalogosAV");
const operacionAV = require("./operacionAV");
const listas = require("./Apis/Listas");

const RE_RFC_PM = /^[A-ZÑ&]{3}\d{6}[A-Z0-9]{3}$/;     // RFC de persona moral mexicana: 12 posiciones
const RE_ID_FISCAL = /^[A-Z0-9Ñ&\-]{1,20}$/;           // PM extranjera: su identificación fiscal
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const P = "Persona moral: ";

function txt(v, max) {
    const s = (v === undefined || v === null) ? "" : String(v).trim();
    return max ? s.substring(0, max) : s;
}
function may(v, max) { return txt(v, max).toUpperCase(); }

async function existe(sql, params) {
    return (await pool.query(sql, params)).length > 0;
}

module.exports = {
    // PM-1 Identificación (datos del aviso). codPm: la PM que ya se dio de alta en esta captura, para no
    // tomar su propio RFC como duplicado al editar.
    validarIdentificacion: async function (req, body, codPm) {
        const errores = [], campos = [];
        const e = (campo, msg) => { errores.push(msg); campos.push(campo); }; // campo: selector que la vista marca en rojo
        body = body || {};
        const d = {
            razon_social: may(body.txtRazonSocial, 150),
            nombre_comercial: may(body.txtNombreComercial, 100),
            nacionalidad: may(body.cboNacionalidad, 3),
            rfc: may(body.txtRFC, 20),
            fecha_constitucion_dmy: txt(body.txtFechaConstitucion),
            fecha_constitucion: operacionAV.fechaBase(body.txtFechaConstitucion),
            cod_actividad: txt(body.cboActividad, 10),
            naturaleza_id: txt(body.cboNaturalezaJuridica),
            tipo_pm_id: txt(body.cboTipoPM),
            otro_tipo_pm: may(body.txtOtroTipoPM, 100),
        };
        if (!d.razon_social) e("#txtRazonSocial", P + "captura la razón social.");
        if (!d.nombre_comercial) d.nombre_comercial = d.razon_social.substring(0, 100);
        if (!d.nacionalidad) e("#cboNacionalidad", P + "selecciona la nacionalidad.");
        else {
            const r = await pool.query("select case when gentilicio = '' then pais else gentilicio end as nacionalidad from cat_paises where cod_pais = ?", [d.nacionalidad]);
            if (!r.length) e("#cboNacionalidad", P + "la nacionalidad no es válida.");
            else d.nacionalidad_desc = r[0].nacionalidad;
        }
        const mexicana = !d.nacionalidad || d.nacionalidad === "MEX";
        if (!d.rfc) e("#txtRFC", P + (mexicana ? "captura el RFC." : "captura la identificación fiscal."));
        else if (mexicana && !RE_RFC_PM.test(d.rfc)) e("#txtRFC", P + "el RFC de una persona moral mexicana debe tener 12 posiciones con formato válido.");
        else if (!mexicana && !RE_ID_FISCAL.test(d.rfc)) e("#txtRFC", P + "la identificación fiscal solo admite letras, números y guiones (hasta 20).");
        if (!d.fecha_constitucion) e("#txtFechaConstitucion", P + "captura la fecha de constitución (dd/mm/aaaa).");
        else if (d.fecha_constitucion > catalogosAV.hoy()) e("#txtFechaConstitucion", P + "la fecha de constitución no puede ser futura.");
        if (mexicana && RE_RFC_PM.test(d.rfc) && d.fecha_constitucion &&
            d.rfc.substring(3, 9) !== d.fecha_constitucion.substring(2).replace(/-/g, "")) {
            e("#txtFechaConstitucion", P + "la fecha de constitución no coincide con la del RFC (posiciones 4 a 9, aammdd).");
        }
        const hoy = catalogosAV.hoy();
        // 2026-12-16 Osiris Quiroz: DB-0016 contra el catálogo UIF de giro mercantil de PM (antes, todo cat_actividad_economica).
        if (!d.cod_actividad) e("#cboActividad", P + "selecciona la actividad mercantil (giro).");
        else {
            const giro = await catalogosAV.actividadPorClave("PM", d.cod_actividad, hoy);
            if (!giro) e("#cboActividad", P + "la actividad mercantil (giro) no está en el catálogo de giro mercantil vigente.");
            else d.actividad_desc = giro.descripcion;
        }
        const nat = d.naturaleza_id ? await catalogosAV.valorVigente(catalogosAV.CATALOGOS.NATURALEZA_JURIDICA, d.naturaleza_id, hoy) : null;
        if (!nat) e("#cboNaturalezaJuridica", P + "selecciona la naturaleza jurídica.");
        else { d.naturaleza_clave = nat.clave; d.naturaleza_desc = nat.descripcion; }
        const tpm = d.tipo_pm_id ? await catalogosAV.valorVigente(catalogosAV.CATALOGOS.TIPO_PERSONA_MORAL, d.tipo_pm_id, hoy) : null;
        if (!tpm) e("#cboTipoPM", P + "selecciona el tipo de persona moral.");
        else { d.tipo_pm_clave = tpm.clave; d.tipo_pm_desc = tpm.descripcion; }
        if (tpm && tpm.clave === "99") {
            if (d.otro_tipo_pm.length < 5) e("#txtOtroTipoPM", P + "indica el otro tipo de persona moral (de 5 a 100 caracteres).");
        } else d.otro_tipo_pm = "";

        // RFC repetido: la PM ya existe; se elige como "Registrada" en lugar de darla de alta otra vez.
        if (d.rfc) {
            const r = await pool.query("select cod_pm, razon_social from pm_datos_generales where cod_empresa = ? and rfc = ? and cod_pm <> ? limit 1",
                [req.user.IdEmpresaCliente, d.rfc, codPm || ""]);
            if (r.length) e("#txtRFC", "Ya existe una persona moral con el RFC " + d.rfc + " (" + r[0].razon_social + "). Elígela como persona moral registrada.");
        }
        return { errores, campos, datos: d };
    },

    // PM-2 Constitución y registro: todo opcional (lo completa Cumplimiento, D1); si se captura, se valida.
    validarConstitucion: async function (req, body) {
        const errores = [], campos = [];
        const e = (campo, msg) => { errores.push(msg); campos.push(campo); }; // campo: selector que la vista marca en rojo
        body = body || {};
        const d = {
            tipo_constitucion: body.cboTipoCtrl1 === "I" ? "I" : "N",
            pais_constitucion: may(body.cboPaisCtrl1, 3),
            cod_estado_constitucion: txt(body.cboEstadoCtrl1, 2),
            cod_municipio_constitucion: txt(body.cboMunicipioCtrl1, 3),
            estado_constitucion: may(body.txtEstadoCtrl1, 50),
            municipio_constitucion: may(body.txtMunicipioCtrl1, 50),
            no_escritura: txt(body.txtEscritura, 15),
            folio_mercantil: txt(body.txtFolioMercantil, 15),
            fecha_inscripcion_dmy: txt(body.txtFechaInscripcion),
            fecha_inscripcion: operacionAV.fechaBase(body.txtFechaInscripcion),
            numero_empleados: txt(body.cboNoEmpleados),
            objeto_social: txt(body.txtDescription1, 3000),
        };
        if (d.tipo_constitucion === "N") {
            d.pais_constitucion = d.pais_constitucion || "MEX";
            d.estado_constitucion = ""; d.municipio_constitucion = "";
        } else {
            d.cod_estado_constitucion = ""; d.cod_municipio_constitucion = "";
        }
        if (d.no_escritura && !/^\d+$/.test(d.no_escritura)) e("#txtEscritura", P + "el número de escritura solo lleva dígitos.");
        if (d.folio_mercantil && !/^\d+$/.test(d.folio_mercantil)) e("#txtFolioMercantil", P + "el folio mercantil solo lleva dígitos.");
        if (d.fecha_inscripcion_dmy && !d.fecha_inscripcion) e("#txtFechaInscripcion", P + "la fecha de inscripción en el RPP debe ser dd/mm/aaaa.");
        if (d.numero_empleados && !(await existe("select 1 from cat_numero_empleados where id_no_empleados = ?", [d.numero_empleados]))) {
            e("#cboNoEmpleados", P + "el número de empleados no es válido.");
        }
        if (d.pais_constitucion && !(await existe("select 1 from cat_paises where cod_pais = ?", [d.pais_constitucion]))) {
            e("#cboPaisCtrl1", P + "el país de constitución no es válido.");
        }
        return { errores, campos, datos: d };
    },

    // PM-3 Domicilio y contacto. El domicilio usa los mismos campos del partial domicilio.hbs que el BC.
    validarDomicilio: async function (req, body) {
        const errores = [], campos = [];
        const e = (campo, msg) => { errores.push(msg); campos.push(campo); }; // campo: selector que la vista marca en rojo
        body = body || {};
        const d = operacionAV.leeAdicionalesDomicilio(body);
        // Del partial solo se usa el domicilio (sin país de nacimiento, nacionalidad, género, RFC ni CURP).
        ["pais_nacimiento", "nacionalidad", "genero", "rfc", "curp"].forEach(k => delete d[k]);
        if (!d.calle || !d.no_ext) e("#txtCalle, #txtNumExt", P + "captura la calle y el número exterior del domicilio.");
        if (d.tipo_domicilio === "N") {
            d.pais = "MEX";
            if (!d.cp || !d.cod_estado || !d.cod_municipio || !d.cod_asentamiento) {
                e("#txtCP, #cboColonia", P + "captura el código postal y selecciona la colonia del domicilio.");
            } else {
                const r = await pool.query("select estado, municipio, asentamiento, ciudad from vw_asentamientos_spmx where cp = ? and cod_estado = ? and cod_municipio = ? and cod_asentamiento = ? limit 1",
                    [d.cp, d.cod_estado, d.cod_municipio, d.cod_asentamiento]);
                if (!r.length) e("#cboColonia", P + "la colonia no corresponde al código postal.");
                else Object.assign(d, { estado: r[0].estado, municipio: r[0].municipio, asentamiento: r[0].asentamiento, ciudad: d.ciudad || may(r[0].ciudad, 50) });
            }
        } else {
            if (!d.pais || d.pais === "MEX" || !d.estado || !d.ciudad) e("#cboPais, #txtEstado, #txtCiudad", P + "selecciona el país y captura el estado y la ciudad del domicilio en el extranjero.");
            if (d.cp && !/^[A-Z0-9 \-]{4,12}$/i.test(d.cp)) e("#txtCP", P + "el código postal extranjero debe tener de 4 a 12 caracteres.");
            d.cod_estado = ""; d.cod_municipio = ""; d.cod_asentamiento = "";
        }
        const pais = d.pais ? await pool.query("select pais from cat_paises where cod_pais = ?", [d.pais]) : [];
        if (d.pais && !pais.length) e("#cboPais", P + "el país del domicilio no es válido.");
        d.pais_desc = pais.length ? pais[0].pais : "";
        d.domicilio = operacionAV.textoDomicilio(d);

        d.telefono_clave_pais = may(body.cboTelClavePais, 2);
        d.telefono = txt(body.txtTelefono, 13).replace(/[^\d]/g, "");
        d.email = txt(body.txtEmail, 60);
        d.web = txt(body.txtWeb, 45);
        if (!d.telefono_clave_pais || !(await existe("select 1 from cat_paises where cod_iso2 = ?", [d.telefono_clave_pais]))) {
            e("#cboTelClavePais", P + "selecciona la clave de país del teléfono.");
        }
        if (!/^\d{10,12}$/.test(d.telefono)) e("#txtTelefono", P + "el teléfono debe tener de 10 a 12 dígitos, con lada.");
        if (d.email && !RE_EMAIL.test(d.email)) e("#txtEmail", P + "el correo electrónico no es válido.");
        return { errores, campos, datos: d };
    },

    // PM-4 Cuenta origen (solo si el pago sale de una cuenta, D3).
    validarCuenta: async function (req, body) {
        const errores = [], campos = [];
        const e = (campo, msg) => { errores.push(msg); campos.push(campo); }; // campo: selector que la vista marca en rojo
        body = body || {};
        const d = {
            cod_pais_origen_cuenta: may(body.cboPaisOrigenCuenta, 3),
            cod_banco: txt(body.cboBanco, 10),
            num_cuenta: txt(body.txtClabeBanco, 18).replace(/[^\d]/g, ""),
            cod_divisa_cuenta: may(body.cboDivisaCuenta, 3),
        };
        const pais = d.cod_pais_origen_cuenta ? await pool.query("select pais from cat_paises where cod_pais = ?", [d.cod_pais_origen_cuenta]) : [];
        if (!pais.length) e("#cboPaisOrigenCuenta", P + "selecciona el país de la cuenta.");
        else d.pais_origen_cuenta = pais[0].pais;
        const banco = d.cod_banco && pais.length ? await pool.query("select banco from catalogo_bancos where cod_banco = ? and cod_pais = ? and status = 1", [d.cod_banco, d.cod_pais_origen_cuenta]) : [];
        if (!banco.length) e("#cboBanco", P + "selecciona el banco de la cuenta.");
        else d.banco = banco[0].banco;
        if (!/^\d{10,18}$/.test(d.num_cuenta)) e("#txtClabeBanco", P + "el número de cuenta o CLABE debe tener de 10 a 18 dígitos.");
        else if (d.cod_pais_origen_cuenta === "MEX" && d.num_cuenta.length !== 18 && d.num_cuenta.length !== 10 && d.num_cuenta.length !== 11) {
            e("#txtClabeBanco", P + "en México captura la CLABE (18 dígitos) o el número de cuenta (10 u 11).");
        }
        const divisa = d.cod_divisa_cuenta ? await pool.query("select divisa from cat_divisas where cod_divisa = ?", [d.cod_divisa_cuenta]) : [];
        if (!divisa.length) e("#cboDivisaCuenta", P + "selecciona la divisa de la cuenta.");
        else d.divisa_cuenta = divisa[0].divisa;
        return { errores, campos, datos: d };
    },

    // Revalida toda la captura y la regresa como un solo objeto (para la tarjeta, la confirmación y el alta).
    armar: async function (req, cap, pideCuenta) {
        const errores = [];
        cap = cap || {};
        const ri = await module.exports.validarIdentificacion(req, cap.identBody, cap.cod_pm);
        const rc = await module.exports.validarConstitucion(req, cap.constBody);
        const rd = await module.exports.validarDomicilio(req, cap.domBody);
        [ri, rc, rd].forEach(r => r.errores.forEach(e => errores.push(e)));
        let cuenta = null;
        if (pideCuenta) {
            const rq = await module.exports.validarCuenta(req, cap.cuentaBody);
            rq.errores.forEach(e => errores.push(e));
            cuenta = rq.datos;
        }
        const pm = Object.assign({}, ri.datos, rc.datos, rd.datos, {
            cod_pm: cap.cod_pm || null, cuenta, resultado_listas: cap.resultado_listas || null,
        });
        return { errores, pm };
    },

    // Listas negras de la razón social (C3: con coincidencia o sin poder validar no se continúa).
    validarListas: async function (req, pm) {
        const r = await listas.validaListasNegras({
            busqueda: "GIRO", tipo_persona: "PM", nombre: "", apaterno: "", amaterno: "",
            fechanacimientoCon: "", fechanacimientoyyyyMMdd: "", fechanacimiento: "",
            rfc: "", curp: "", rfcPM: pm.rfc, nombrePM: pm.razon_social,
        }, req.user.IdEmpresaCliente, 0);
        if (r.code == "01") return { code: "01", message: "La persona moral tiene coincidencia en listas negras. No es posible continuar; comunícate con el área de cumplimiento." };
        if (r.code != "00") return { code: "99", message: "No fue posible validar a la persona moral en listas negras: " + (r.msg || "intenta de nuevo") };
        return { code: "00" };
    },

    /*
     * Da de alta (o actualiza, si ya se dio de alta en esta operación) la PM en el expediente, registra su cuenta,
     * corre las reglas PLD del cliente PM y la califica, igual que los botones de Mantenimiento PM.
     * Los SPs hacen su propio commit: si algo falla a la mitad, la PM queda con lo guardado (origen_alta 'AV') y
     * al reintentar se actualiza la misma (cod_pm en la captura).
     * Regresa { code: '00', cod_pm } | { code: '99', message, cod_pm } | { code: 'PLD', message, cod_pm, json }.
     */
    darDeAlta: async function (req, pm) {
        const u = req.user;
        const params = [
            pm.cod_pm ? "U" : "I", u.IdEmpresaCliente, pm.cod_pm || "", pm.nombre_comercial, pm.telefono, 1, pm.web || null, pm.email || null,
            pm.cod_actividad, pm.rfc, pm.razon_social, pm.fecha_constitucion, pm.fecha_inscripcion || null, pm.nacionalidad,
            pm.tipo_constitucion, pm.pais_constitucion || null, pm.cod_estado_constitucion || null, pm.cod_municipio_constitucion || null,
            pm.estado_constitucion || null, pm.municipio_constitucion || null,
            pm.no_escritura || null, pm.folio_mercantil || null, pm.objeto_social || null, pm.numero_empleados || null,
            pm.tipo_domicilio, pm.pais, pm.cod_estado || null, pm.cod_municipio || null, pm.cod_asentamiento || null,
            pm.ciudad || null, pm.cp || null, pm.estado || null, pm.municipio || null, pm.asentamiento || null,
            pm.calle, pm.no_ext, pm.no_int || null, u.IdUser, u.IdEmpresa,
            // DB-0012
            pm.naturaleza_id, pm.tipo_pm_id, pm.otro_tipo_pm || null, pm.telefono_clave_pais, "AV",
        ];
        let cod_pm = pm.cod_pm;
        try {
            const rg = (await pool.query("call usp_gestiona_pm_datos_generales(?)", [params]))[0][0];
            if (rg.code != "00") return { code: "99", message: rg.msg, cod_pm };
            cod_pm = rg.cod_pm;
        } catch (err) {
            console.error("operacionAVPM.darDeAlta generales", err);
            return { code: "99", message: "No fue posible dar de alta a la persona moral, intenta de nuevo.", cod_pm };
        }

        if (pm.cuenta) {
            const c = pm.cuenta;
            try {
                const rb = (await pool.query("call usp_gestiona_pm_datos_bancarios_v3(?)",
                    [[u.IdEmpresaCliente, cod_pm, c.cod_banco, c.num_cuenta, u.IdUser, u.IdEmpresa, c.cod_divisa_cuenta, c.cod_pais_origen_cuenta, ""]]))[0][0];
                // '99' = la cuenta ya estaba registrada (reintento): sirve igual.
                if (rb.code != "00" && rb.code != "99") return { code: "99", message: rb.msg, cod_pm };
            } catch (err) {
                console.error("operacionAVPM.darDeAlta cuenta", err);
                return { code: "99", message: "No fue posible registrar la cuenta de la persona moral, intenta de nuevo.", cod_pm };
            }
        }

        // Reglas PLD del cliente PM (llenan status_pld); si cae en una, Cumplimiento recibe el aviso por correo.
        let json;
        try {
            const rs = await pool.query("call usp_validacion_reglaPLD_CTE_PM_API(?)", [[u.IdEmpresaCliente, cod_pm, require("crypto").randomUUID()]]);
            json = JSON.parse(rs[0][0].json_result);
        } catch (err) {
            console.error("operacionAVPM.darDeAlta reglas PLD", err);
            return { code: "99", message: "No fue posible validar las reglas de cumplimiento de la persona moral, intenta de nuevo.", cod_pm };
        }
        if (json.codigo != "00") {
            try {
                const correoPlantilla = require("./plantillas-correo");
                // La plantilla espera una lista de reglas (codigo, mensaje, aplica_bloqueo) con la propiedad cliente.
                const reglas = Array.isArray(json) ? json : (Array.isArray(json.reglas) ? json.reglas : (Array.isArray(json.detalle) ? json.detalle :
                    [{ codigo: json.codigo, mensaje: json.mensaje, aplica_bloqueo: 1 }]));
                reglas.cliente = pm.razon_social;
                await correoPlantilla.correo_cumplimiento_pld_alta_pm({
                    cod_empresa: u.IdEmpresaCliente, cod_cliente: cod_pm, id_usuario: u.IdUser, cod_empresa_usuario: u.IdEmpresaCliente,
                }, reglas);
            } catch (err) {
                console.error("operacionAVPM.darDeAlta correo cumplimiento", err);
            }
            return { code: "PLD", message: json.mensaje || "La persona moral no cumple con las reglas de cumplimiento.", cod_pm, json };
        }

        // Calificación de riesgo (exige status_pld = 2, que dejan las reglas).
        try {
            const rr = (await pool.query("call usp_getRiesgo_clientePM(?)", [[u.IdEmpresaCliente, cod_pm]]))[0][0];
            if (rr.code != "00") return { code: "99", message: "No fue posible calificar a la persona moral: " + rr.msg, cod_pm };
        } catch (err) {
            console.error("operacionAVPM.darDeAlta riesgo", err);
            // Con la matriz de cliente PM sin niveles (catálogos de riesgo PM vacíos o en 0) el SP divide entre 0.
            return { code: "99", cod_pm, message: "La persona moral quedó registrada (código " + cod_pm + ") pero no fue posible " +
                "calificar su riesgo. Avisa a Cumplimiento para que revise la matriz de riesgo de Persona Moral (Riesgos PM → Catálogos)." };
        }
        return { code: "00", cod_pm };
    },
};
