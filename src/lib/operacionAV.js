/*
 * Operación de Actividades Vulnerables (Blindaje): validaciones y guardado.
 *
 * Decisión D1 (2026-11-29): cada operación es una fila en remesas_out (folio en cve_cobro, tipo_servicio 'AV')
 * más una fila en av_operacion (DB-0004) con los datos propios. El alta se hace desde Node, sin
 * usp_genera_remesa_app (es propio de remesas: corresponsal, beneficiario, recibo de envío).
 *
 *   1. registrarPreoperacion(): remesas_out status 'F' + av_operacion status 'F', para que las reglas
 *      PLD OUT (usp_validacion_reglasPLD_OUT_V2) tengan la operación que evaluar.
 *   2. confirmar(): en una transacción actualiza el cliente y deja remesas_out en 'R' / av_operacion en 'A';
 *      después registra el movimiento y califica el riesgo con los SPs que ya existen.
 *
 * remesas_out.cod_transmisor = la empresa, cod_corresponsal = el agente del usuario (donde se realizó),
 * cod_sucursal = la sucursal del usuario.
 *
 * Diseño: docs/actividades-vulnerables/plan-implementacion-blindaje-autos.md
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-11-29
 * 2026-12-04 Osiris Quiroz: DB-0005 el beneficiario controlador se captura en pantallas propias y se guarda en av_operacion_bc.
 * 2026-12-05 Osiris Quiroz: operacionRetenida(): una operación que una regla PLD dejó bloqueada se conserva para Cumplimiento.
 * 2026-12-08 Osiris Quiroz: DB-0008 operaciones de persona moral (PM elegida de pm_datos_generales, cuenta origen,
 *   varios BC, calificación con usp_califica_remesa_out_pm); comprobante y consulta para PF y PM.
 * 2026-12-15 Osiris Quiroz: fase 3a, representante de la PM (rep_* de DB-0013), cuenta origen solo si se paga con cuenta (D3)
 *   y BC obligatorio si la naturaleza jurídica de la PM es 9 "Ninguna de las anteriores".
 * 2026-12-17 Osiris Quiroz: fr. VIII Vehículos (DB-0017..0019): actividades asignadas a la empresa, tipos de operación
 *   por fracción, tipo de vehículo (terrestre, marítimo, aéreo) y sus datos; formatos del SAT en el vehículo.
 *   Decisiones en docs/actividades-vulnerables/vehiculos-viii-vs-sistema.md.
 * 2026-12-21 Osiris Quiroz: observaciones del 18-dic (observaciones-18dic26-vs-instructivo.md): email opcional en PF y BC;
 *   domicilio y teléfono del BC opcionales; fecha de nacimiento, RFC y CURP deben coincidir también en PF y BC.
 * 2026-12-24 Osiris Quiroz: DB-0021 teléfono con país (telefonoPais.js): número completo en telefono, lada vacía en lo nuevo.
 */
const pool = require("../database");
const catalogosAV = require("./catalogosAV");
const telefonoPais = require("./telefonoPais");

const TIPO_SERVICIO_AV = "AV";
const FRACCION_BLINDAJE = "IX";
const FRACCION_VEHICULOS = "VIII";
// Tipos de operación que ya se registran, por fracción. Los demás del catálogo salen deshabilitados ("próximamente").
// 2026-12-17 Osiris Quiroz: fr. VIII (decisiones Q1-Q7 en docs/actividades-vulnerables/vehiculos-viii-vs-sistema.md).
const TIPOS_HABILITADOS = Object.freeze({ IX: ["901"], VIII: ["801", "802", "803"] });
// Claves de TIPO_VEHICULO (DB-0017): 1 terrestre (VIN, REPUVE, placas); 2 marítimo y 3 aéreo (serie, bandera, matrícula).
const VEHICULO_TERRESTRE = "1";
// Instructivo SAT (MATRIZ_VEHICULOS_OCT26.xlsx / Anexo 9): marca y modelo 1-40 con A-Z, Ñ, 0-9, espacio , . : /;
// REPUVE 8; placas, matrícula 1-12 y número de serie 1-20 con A-Z, 0-9, _ y -.
const RE_TEXTO_SAT = /^[A-ZÑ0-9 ,.:/]{1,40}$/;
const RE_REPUVE = /^[A-Z0-9]{8}$/;
const RE_PLACAS = /^[A-Z0-9_-]{1,12}$/;
const RE_SERIE = /^[A-Z0-9_-]{1,20}$/;
const DIVISAS_PERMITIDAS = ["MXN", "USD"]; // N3: solo hay tipo de cambio dólar → peso (tc_empresa)
// D3: la PM captura cuenta origen solo si paga desde una cuenta: cheque nominativo (5), cheque de caja (6) y
// transferencias (8 interbancaria, 9 misma institución, 10 internacional). Claves del catálogo INSTRUMENTO.
const INSTRUMENTOS_CON_CUENTA = ["5", "6", "8", "9", "10"];
// Naturaleza jurídica 9 "Ninguna de las anteriores": la PM debe reportar al menos un BC (instructivo del aviso).
const NATURALEZA_EXIGE_BC = "9";

const RE_VIN = /^[A-HJ-NPR-Z0-9]{17}$/;            // 17 caracteres, sin I, O ni Q
const RE_RFC_PF = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;
const RE_CURP = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RE_FECHA_DMY = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function txt(v, max) {
    let s = (v === undefined || v === null) ? "" : String(v).trim();
    return max ? s.substring(0, max) : s;
}
function may(v, max) { return txt(v, max).toUpperCase(); }
// Mayúsculas sin acentos ni diéresis, conservando la Ñ (como pide el aviso del SAT).
function sinAcentos(v, max) {
    return may(v, max).replace(/Ñ/g, "\u0001").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\u0001/g, "Ñ");
}
function redondea(n) { return Math.round(Number(n) * 100) / 100; }

// dd/mm/aaaa → aaaa-mm-dd (o "" si no es válida)
function fechaBase(dmy) {
    const m = RE_FECHA_DMY.exec(txt(dmy));
    if (!m) return "";
    const f = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    if (f.getFullYear() != m[3] || f.getMonth() != Number(m[2]) - 1 || f.getDate() != m[1]) return "";
    return m[3] + "-" + m[2] + "-" + m[1];
}

async function parametroIVA() {
    const r = await pool.query("select valor from parametros_sistema where parametro = 'IVA'");
    return r.length ? Number(r[0].valor) : 0;
}

async function tipoCambioEmpresa(cod_empresa) {
    const r = await pool.query("select tc from tc_empresa where cod_empresa = ?", [cod_empresa]);
    return r.length ? Number(r[0].tc) : 0;
}

// Datos adicionales y domicilio: mismos campos (y nombres del partial domicilio.hbs) para el cliente y el BC.
function leeAdicionalesDomicilio(body) {
    return {
        pais_nacimiento: may(body.cboPaisNacimiento, 3),
        nacionalidad: may(body.cboNacionalidad, 3),
        genero: may(body.cboGenero, 1),
        rfc: may(body.txtRFC, 13),
        curp: may(body.txtCURP, 18),
        tipo_domicilio: body.optTipoDom === "I" ? "I" : "N",
        pais: may(body.cboPais, 3) || "MEX",
        cod_estado: txt(body.cboEstado, 2),
        cod_municipio: txt(body.cboMunicipio, 3),
        cod_asentamiento: txt(body.cboColonia).split("|")[0].substring(0, 4),
        cp: txt(body.txtCP, 10),
        estado: may(body.txtEstado, 50),
        municipio: may(body.txtMunicipio, 50),
        asentamiento: may(body.txtColonia, 50),
        ciudad: may(body.txtCiudad, 50),
        calle: may(body.txtCalle, 80),
        no_ext: may(body.txtNumExt, 30),
        no_int: may(body.txtNumInt, 30),
    };
}

// Formato correcto que muestran los avisos de RFC y CURP (mismo texto que AVFormulario.js).
const FORMATO_RFC = "13 caracteres: 4 letras, fecha de nacimiento (AAMMDD) y 3 de homoclave.";
const FORMATO_CURP = "18 caracteres: 4 letras, fecha de nacimiento (AAMMDD), sexo (H, M o X), 2 letras del estado, 3 consonantes y 2 caracteres finales.";

// La fecha de nacimiento (aaaa-mm-dd) y las posiciones 5-10 (aammdd) del RFC y de la CURP deben ser la misma. Solo se
// comparan los datos que traen fecha, aunque el resto del formato esté mal (instructivo SAT VC35114R4, VC35115R2, VC35116R2).
// Regresa "" si coinciden o el mensaje con la fecha que trae cada dato (mismo texto que AVForm.diferenciaFechas).
function diferenciaFechas(fecNac, rfc, curp) {
    const datos = [];
    if (fecNac) {
        const [a, m, d] = String(fecNac).substring(0, 10).split("-");
        datos.push({ aammdd: a.substring(2) + m + d, texto: "fecha de nacimiento " + d + "/" + m + "/" + a });
    }
    const agrega = (nombre, x) => datos.push({ aammdd: x, texto: nombre + " " + x.substring(4) + "/" + x.substring(2, 4) + "/" + x.substring(0, 2) });
    if (/^.{4}\d{6}/.test(rfc)) agrega("RFC", rfc.substring(4, 10));
    if (/^.{4}\d{6}/.test(curp)) agrega("CURP", curp.substring(4, 10));
    if (datos.every(x => x.aammdd === datos[0].aammdd)) return "";
    return "Las fechas no coinciden: " + datos.map(x => x.texto).join(", ") + ".";
}

// ¿Se capturó algo del domicilio? El país no cuenta en el nacional (siempre es México).
function hayDomicilio(d) {
    const campos = d.tipo_domicilio === "I"
        ? [d.pais === "MEX" ? "" : d.pais, d.cp, d.estado, d.municipio, d.asentamiento, d.ciudad, d.calle, d.no_ext, d.no_int]
        : [d.cp, d.cod_estado, d.cod_municipio, d.cod_asentamiento, d.ciudad, d.calle, d.no_ext, d.no_int];
    return campos.some(x => x);
}

// fecNac: fecha de nacimiento de la persona (aaaa-mm-dd). domicilioOpcional (BC): vacío se acepta; si se captura algo, completo.
function validaAdicionalesDomicilio(d, prefijo, errores, fecNac, domicilioOpcional) {
    if (!d.pais_nacimiento) errores.push(prefijo + "Selecciona el país de nacimiento.");
    if (!d.nacionalidad) errores.push(prefijo + "Selecciona la nacionalidad.");
    if (!d.genero) errores.push(prefijo + "Selecciona el género.");
    if (!RE_RFC_PF.test(d.rfc)) errores.push(prefijo + "El RFC debe tener " + FORMATO_RFC);
    if (!RE_CURP.test(d.curp)) errores.push(prefijo + "La CURP debe tener " + FORMATO_CURP);
    const difFechas = diferenciaFechas(fecNac, d.rfc, d.curp);
    if (difFechas) errores.push(prefijo + difFechas);
    if (domicilioOpcional && !hayDomicilio(d)) return;
    if (!d.calle || !d.no_ext) errores.push(prefijo + "Captura la calle y el número exterior del domicilio.");
    if (d.tipo_domicilio === "N" && (!d.cp || !d.cod_estado || !d.cod_municipio || !d.cod_asentamiento)) {
        errores.push(prefijo + "Captura el código postal y selecciona la colonia del domicilio.");
    }
    if (d.tipo_domicilio === "I" && (!d.pais || d.pais === "MEX" || !d.estado || !d.ciudad)) {
        errores.push(prefijo + "Selecciona el país y captura el estado y la ciudad del domicilio en el extranjero.");
    }
}

function leeContacto(body) {
    return Object.assign(telefonoPais.lee(body), { email: txt(body.txtEmail, 100) });
}

// telefonoOpcional (BC): se acepta sin teléfono. El email es opcional para todos; si se captura, debe ser válido.
async function validaContacto(c, prefijo, errores, telefonoOpcional) {
    const e = await telefonoPais.valida(c, telefonoOpcional);
    if (e) errores.push(prefijo ? prefijo + e : e.charAt(0).toUpperCase() + e.substring(1));
    if (c.email && !RE_EMAIL.test(c.email)) errores.push(prefijo + "Captura un email válido.");
}

function textoDomicilio(d) {
    const partes = [d.calle, d.no_ext, d.no_int ? "INT " + d.no_int : "", d.asentamiento, d.ciudad || d.municipio, d.estado,
                    d.cp ? "CP " + d.cp : "", d.tipo_domicilio === "I" ? d.pais_desc || d.pais : ""];
    // Sin repetir partes iguales (p. ej. ciudad y estado "CIUDAD DE MÉXICO" / "CIUDAD DE MEXICO")
    const base = x => x.normalize("NFD").replace(/[̀-ͯ]/g, "");
    const vistas = new Set();
    return partes.filter(x => x && !vistas.has(base(x)) && vistas.add(base(x))).join(", ").substring(0, 300);
}

/*
 * Escribe en la preoperación (status 'F') lo capturado después del cliente: vehículo, BC y datos de seguridad
 * (en PF también el domicilio y contacto del remitente en remesas_out). No cambia el status ni el expediente
 * del cliente. Se usa al continuar la captura y al confirmar, para que una operación cancelada conserve lo
 * capturado (decisión de Negocio: no se borra la información de la transacción). 2026-12-10 Osiris Quiroz
 */
/*
 * DB-0013: "¿Cuántas figuras jurídicas hay antes del beneficiario controlador?" (<total_fig_juridicas>, 1 a 4
 * dígitos). Un dato por aviso, obligatorio solo si hay BC; sin BC se guarda NULL. 2026-12-15 Osiris Quiroz
 */
function validaFigurasJuridicas(body, tieneBC, errores) {
    if (!tieneBC) return null;
    const v = String(body.txtFigJuridicas === undefined ? "" : body.txtFigJuridicas).trim();
    if (!/^\d{1,4}$/.test(v)) {
        errores.push("Indica cuántas figuras jurídicas hay antes del beneficiario controlador (número de 0 a 9999).");
        return null;
    }
    return Number(v);
}

// Representante o persona que realiza la operación de la PM (DB-0013, rep_*). Mismas reglas que la PF del aviso:
// nombre y apellido paterno, y al menos uno de fecha de nacimiento, RFC de 13 o CURP de 18, coherentes entre sí.
function leeRepresentante(body) {
    return {
        nombre: may(body.txtRepNombre, 50), apaterno: may(body.txtRepApaterno, 50), amaterno: may(body.txtRepAmaterno, 50),
        fec_nacimiento_dmy: txt(body.txtRepFecNac), fec_nacimiento: fechaBase(body.txtRepFecNac),
        rfc: may(body.txtRepRFC, 13), curp: may(body.txtRepCURP, 18),
    };
}

function validaRepresentante(r, errores) {
    const P = "Representante: ";
    if (!r.nombre || !r.apaterno) errores.push(P + "captura el nombre y el apellido paterno.");
    if (r.fec_nacimiento_dmy && !r.fec_nacimiento) errores.push(P + "la fecha de nacimiento debe ser dd/mm/aaaa.");
    if (r.rfc && !RE_RFC_PF.test(r.rfc)) errores.push(P + "el RFC debe tener " + FORMATO_RFC);
    if (r.curp && !RE_CURP.test(r.curp)) errores.push(P + "la CURP debe tener " + FORMATO_CURP);
    if (!r.fec_nacimiento_dmy && !r.rfc && !r.curp) errores.push(P + "captura al menos la fecha de nacimiento, el RFC o la CURP.");
    const difFechas = diferenciaFechas(r.fec_nacimiento, r.rfc, r.curp);
    if (difFechas) errores.push(P + difFechas);
}

function llaveRepresentante(r) {
    return [r.nombre, r.apaterno, r.amaterno, r.fec_nacimiento, r.rfc, r.curp].join("|");
}

async function escribeDetallePreoperacion(conn, k, folio, esPM, datos) {
    const c = datos.cliente || {}, v = datos.vehiculo;
    // DB-0005 / 2026-12-08: PF lleva un BC (datos.bc); PM, una lista (datos.bcs)
    const bcs = !datos.tiene_bc ? [] : (esPM ? datos.bcs || [] : [datos.bc]);
    if (esPM) {
        // La PM no se modifica desde la operación (su expediente se mantiene en Persona Moral); solo se
        // completan en remesas_out los datos de seguridad de esta operación.
        const s = datos.seguridad;
        await conn.query(
            "update remesas_out set actividadEconomica = ?, origen_recursos = ? " +
            "where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? and status = 'F'",
            [s.actividad_economica, s.origen_recursos, k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio]);
        // DB-0013: copia de quien realizó la operación (el aviso lo reporta aunque después cambie el apoderado).
        const r = datos.representante || {};
        await conn.query(
            "update av_operacion set rep_nombre = ?, rep_apaterno = ?, rep_amaterno = ?, rep_fec_nacimiento = ?, rep_rfc = ?, rep_curp = ?, " +
            " rep_resultado_listas = ? where cod_empresa = ? and folio = ? and status = 'F'",
            [r.nombre || null, r.apaterno || null, r.amaterno || null, r.fec_nacimiento || null, r.rfc || null, r.curp || null,
             r.resultado_listas || null, k.cod_empresa, folio]);
    } else {
        const domicilio = [c.calle, c.no_ext, c.no_int, c.asentamiento, c.ciudad].filter(x => x).join(" ");
        await conn.query(
            "update remesas_out set pais_domicilio_remitente = ?, estado_domicilio_remitente = ?, " +
            " municipio_domicilio_remitente = ?, cp_remitente = ?, domicilio_remitente = ?, telefono_remitente = ?, nacionalidad_remitente = ?, " +
            " pais_nacimiento_remitente = ?, actividadEconomica = ?, origen_recursos = ? " +
            "where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? and status = 'F'",
            [c.pais, c.tipo_domicilio === "N" ? c.cod_estado : c.estado, c.tipo_domicilio === "N" ? c.cod_municipio : c.municipio, c.cp, domicilio.substring(0, 300),
             c.lada + c.telefono, c.nacionalidad, c.pais_nacimiento, c.actividad_economica, c.origen_recursos,
             k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio]);
    }
    // DB-0021: copia del país del teléfono del cliente, para que el aviso no cambie si después se edita el expediente.
    if (esPM) {
        await conn.query(
            "update av_operacion a inner join remesas_out r on (r.cod_empresa = a.cod_empresa and r.cve_cobro = a.folio and r.cod_transmisor = ? and r.cod_corresponsal = ?) " +
            "inner join pm_datos_generales p on (p.cod_empresa = a.cod_empresa and p.cod_pm = a.cod_cliente) " +
            "set a.telefono_clave_pais = p.telefono_clave_pais, r.telefono_remitente = p.telefono " +
            "where a.cod_empresa = ? and a.folio = ? and a.status = 'F' and r.status = 'F'",
            [k.cod_transmisor, k.cod_corresponsal, k.cod_empresa, folio]);
    } else {
        await conn.query("update av_operacion set telefono_clave_pais = ? where cod_empresa = ? and folio = ? and status = 'F'",
            [c.telefono_clave_pais || null, k.cod_empresa, folio]);
    }
    await conn.query(
        // DB-0018 (2026-12-17): datos de la fr. VIII (tipo, número de serie, bandera, matrícula, sin placas/REPUVE).
        "update av_operacion set veh_marca = ?, veh_modelo = ?, veh_anio = ?, veh_vin = ?, veh_repuve = ?, veh_placas = ?, " +
        " veh_tipo_item_id = ?, veh_num_serie = ?, veh_bandera = ?, veh_matricula = ?, veh_sin_placas_repuve = ?, " +
        " veh_estado_item_id = ?, nivel_blindaje_item_id = ?, tiene_bc = ?, total_fig_juridicas = ? " +
        "where cod_empresa = ? and folio = ? and status = 'F'",
        [v.marca, v.modelo, v.anio, v.vin || null, v.repuve || null, v.placas || null,
         v.tipo ? v.tipo.id : null, v.num_serie || null, v.bandera ? v.bandera.clave : null, v.matricula || null, v.sin_placas ? 1 : 0,
         v.estado ? v.estado.id : null, v.nivel.id, bcs.length ? 1 : 0,
         bcs.length && datos.total_fig_juridicas !== undefined ? datos.total_fig_juridicas : null, k.cod_empresa, folio]);
    // DB-0005: los BC van en av_operacion_bc (PF: uno; PM: varios, con consecutivo 1..n)
    await conn.query("delete from av_operacion_bc where cod_empresa = ? and folio = ?", [k.cod_empresa, folio]);
    for (let i = 0; i < bcs.length; i++) {
        const bc = bcs[i];
        await conn.query(
            "insert into av_operacion_bc (cod_empresa, folio, consecutivo, cod_cliente_origen, tipo_identificacion, num_identificacion, fec_expedicion, " +
            " anio_expedicion, fec_vencimiento, anio_vencimiento, pais_emision, nombre, apaterno, amaterno, fec_nacimiento, pais_nacimiento, nacionalidad, " +
            " genero, rfc, curp, tipo_domicilio, pais, cp, cod_estado, cod_municipio, cod_asentamiento, estado, municipio, asentamiento, ciudad, calle, " +
            " no_ext, no_int, domicilio, lada, telefono, telefono_clave_pais, email, resultado_listas) " +
            "values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [k.cod_empresa, folio, i + 1, bc.cod_cliente_origen, bc.tipo_identificacion, bc.num_identificacion, bc.fec_expedicion, bc.anio_expedicion,
             bc.fec_vencimiento, bc.anio_vencimiento, bc.pais_emision, bc.nombre, bc.apaterno, bc.amaterno || null, bc.fec_nacimiento,
             bc.pais_nacimiento, bc.nacionalidad, bc.genero, bc.rfc, bc.curp, bc.tipo_domicilio || null, bc.pais || null, bc.cp || null, bc.cod_estado || null,
             bc.cod_municipio || null, bc.cod_asentamiento || null, bc.estado || null, bc.municipio || null, bc.asentamiento || null, bc.ciudad || null,
             bc.calle || null, bc.no_ext || null, bc.no_int || null, bc.domicilio || null, bc.lada || null, bc.telefono || null, bc.telefono_clave_pais || null, bc.email || null, bc.resultado_listas]);
    }
}

// Bloquea y comprueba la preoperación propia (status 'F' en av_operacion y remesas_out).
async function preoperacionPropia(conn, k, folio, IdUser) {
    const [pre] = await conn.query(
        "select 1 from av_operacion a inner join remesas_out r on (r.cod_empresa = a.cod_empresa and r.cve_cobro = a.folio and r.cod_transmisor = ? and r.cod_corresponsal = ?) " +
        "where a.cod_empresa = ? and a.folio = ? and a.status = 'F' and r.status = 'F' and r.cod_empleado_creacion = ? for update",
        [k.cod_transmisor, k.cod_corresponsal, k.cod_empresa, folio, IdUser]);
    return pre.length > 0;
}

const PREFIJO_BC = "Beneficiario controlador: ";

module.exports = {
    TIPO_SERVICIO_AV,
    FRACCION_BLINDAJE,
    FRACCION_VEHICULOS,
    TIPOS_HABILITADOS,
    VEHICULO_TERRESTRE,
    DIVISAS_PERMITIDAS,

    /*
     * Catálogos del paso 1 (PF y PM): actividades asignadas a la empresa (DB-0019), tipos de operación de esas
     * fracciones (cada uno con su fracción y si ya se registra) y tipos de vehículo de la VIII. 2026-12-17 Osiris Quiroz
     */
    catalogosPaso1: async function (req, fecha) {
        const C = catalogosAV.CATALOGOS;
        const actividades = await catalogosAV.actividadesEmpresa(req.user.IdEmpresaCliente, fecha);
        const fracciones = actividades.map(a => a.fraccion).filter(f => TIPOS_HABILITADOS[f]);
        const tiposOperacion = [];
        for (const f of fracciones) {
            const tipos = await catalogosAV.vigentes(C.TIPO_OPERACION, fecha, f);
            tipos.forEach(t =>tiposOperacion.push(Object.assign({}, t, { fraccion: f, habilitado: TIPOS_HABILITADOS[f].includes(t.clave) })));
        }
        const tiposVehiculo = fracciones.includes(FRACCION_VEHICULOS)
            ? await catalogosAV.vigentes(C.TIPO_VEHICULO, fecha, FRACCION_VEHICULOS) : [];
        return { actividades, tiposOperacion, tiposVehiculo };
    },

    /*
     * Al confirmar: vuelve a revisar que los valores de catálogo de la operación sigan vigentes y la actividad siga
     * asignada a la empresa (por si algo cambió entre pasos). Regresa true si todo sigue válido. 2026-12-17 Osiris Quiroz
     */
    catalogosSiguenVigentes: async function (req, op, datos) {
        const C = catalogosAV.CATALOGOS;
        const fecha = op.fecha_registro, fr = op.fraccion || FRACCION_BLINDAJE, v = datos.vehiculo;
        const valores = await Promise.all([
            catalogosAV.actividadEmpresa(req.user.IdEmpresaCliente, op.actividad.id, fecha),
            catalogosAV.valorVigente(C.TIPO_OPERACION, op.tipo_operacion.id, fecha, fr),
            catalogosAV.valorVigente(C.INSTRUMENTO, op.instrumento.id, fecha),
            catalogosAV.valorVigente(C.FORMA_PAGO, op.forma_pago.id, fecha),
            v.estado ? catalogosAV.valorVigente(C.ESTADO_VEHICULO, v.estado.id, fecha) : true,
            v.tipo ? catalogosAV.valorVigente(C.TIPO_VEHICULO, v.tipo.id, fecha, fr) : true,
            catalogosAV.valorVigente(C.NIVEL_BLINDAJE, v.nivel.id, fecha, fr),
        ]);
        return valores.every(x => x);
    },

    /*
     * Catálogos y banderas del partial av-vehiculo según la operación en curso (PF paso 3, PM paso 2):
     * IX pide estado y nivel A-E; VIII, nivel con "9 No aplica" y, si es marítimo o aéreo, bandera. 2026-12-17 Osiris Quiroz
     */
    catalogosVehiculo: async function (op, fecha) {
        const C = catalogosAV.CATALOGOS;
        const fr = (op && op.fraccion) || FRACCION_BLINDAJE;
        const esVIII = fr === FRACCION_VEHICULOS;
        const tipo = esVIII ? op.tipo_vehiculo : null;
        const terrestre = !tipo || tipo.clave === VEHICULO_TERRESTRE;
        const [estadosVehiculo, nivelesBlindaje, banderas] = await Promise.all([
            esVIII ? [] : catalogosAV.vigentes(C.ESTADO_VEHICULO, fecha),
            catalogosAV.vigentes(C.NIVEL_BLINDAJE, fecha, fr),
            terrestre ? [] : pool.query("select cod_iso2 as id, min(pais) as descripcion from cat_paises where cod_iso2 <> '' group by cod_iso2 order by 2"),
        ]);
        return { estadosVehiculo, nivelesBlindaje, banderas, vehVIII: esVIII, vehTerrestre: terrestre, vehTipo: tipo };
    },

    // Valores del partial av-vehiculo a partir de lo capturado (val = lector de campos de la ruta).
    dataVehiculo: function (val) {
        return {
            marca: val("txtMarca"), modelo: val("txtModelo"), anio: val("txtAnio"), vin: val("txtVIN"), repuve: val("txtRepuve"),
            placas: val("txtPlacas"), sinPlacas: val("chkSinPlacas") === "1", numSerie: val("txtNumSerie"), bandera: val("cboBandera"),
            matricula: val("txtMatricula"), estado: val("cboEstadoVehiculo"), nivel: val("cboNivelBlindaje"),
        };
    },
    fechaBase,
    // Para el alta de PM desde AV (operacionAVPM.js): mismos campos del partial domicilio.hbs. 2026-12-15 Osiris Quiroz
    leeAdicionalesDomicilio,
    textoDomicilio,

    /*
     * Paso 1. Valida la actividad y la liquidación contra los catálogos vigentes en la fecha de registro
     * y calcula la cotización. Regresa { errores: [], operacion }.
     */
    validarOperacion: async function (req, body) {
        const errores = [];
        const fecha = catalogosAV.fechaRegistro(req);
        const C = catalogosAV.CATALOGOS;

        // 2026-12-17 Osiris Quiroz: DB-0019 la actividad debe estar asignada a la empresa; la fracción decide los tipos de
        //   operación (IX: 901; VIII: 801-803) y, en la VIII, se elige el tipo de vehículo.
        const actividad = await catalogosAV.actividadEmpresa(req.user.IdEmpresaCliente, body.cboActividad, fecha);
        const fraccion = actividad ? actividad.fraccion : "";
        if (!actividad) errores.push("Selecciona una actividad vulnerable vigente asignada a tu empresa.");
        else if (!TIPOS_HABILITADOS[fraccion]) errores.push("Esa actividad vulnerable todavía no se puede registrar en el sistema.");

        const tipoOp = actividad ? await catalogosAV.valorVigente(C.TIPO_OPERACION, body.cboTipoOperacion, fecha, fraccion) : null;
        if (!tipoOp) errores.push("Selecciona el tipo de operación de la actividad.");
        else if (!(TIPOS_HABILITADOS[fraccion] || []).includes(tipoOp.clave)) errores.push("Ese tipo de operación todavía no se puede registrar (" + tipoOp.clave + ").");

        let tipoVeh = null;
        if (fraccion === FRACCION_VEHICULOS) {
            tipoVeh = await catalogosAV.valorVigente(C.TIPO_VEHICULO, body.cboTipoVehiculo, fecha, FRACCION_VEHICULOS);
            if (!tipoVeh) errores.push("Selecciona el tipo de vehículo (terrestre, marítimo o aéreo).");
        }

        const instrumento = await catalogosAV.valorVigente(C.INSTRUMENTO, body.cboInstrumento, fecha);
        if (!instrumento) errores.push("Selecciona el instrumento monetario.");
        const formaPago = await catalogosAV.valorVigente(C.FORMA_PAGO, body.cboFormaPago, fecha);
        if (!formaPago) errores.push("Selecciona la forma de pago.");

        const divisa = may(body.cboDivisa, 3) || "MXN";
        if (!DIVISAS_PERMITIDAS.includes(divisa)) {
            errores.push("Por ahora solo se aceptan operaciones en pesos (MXN) o dólares (USD).");
        }
        const monto = redondea(String(body.txtMonto || "").replace(/[^0-9.]/g, ""));
        if (!(monto > 0)) errores.push("Captura un monto de la operación mayor a cero.");
        if (monto > 99999999999) errores.push("El monto de la operación es demasiado grande.");

        const tercero = body.optTercero === "1" ? 1 : (body.optTercero === "0" ? 0 : null);
        if (tercero === null) errores.push("Indica si el pago lo realizó un tercero.");

        let tc = 1;
        if (divisa === "USD") {
            tc = await tipoCambioEmpresa(req.user.IdEmpresaCliente);
            if (!(tc > 0)) errores.push("La empresa no tiene capturado el tipo de cambio del dólar.");
        }
        const pctIva = await parametroIVA();
        const montoMXN = redondea(monto * tc);
        const iva = redondea(montoMXN * pctIva / 100);   // D2 / N2: total = monto + IVA (por confirmar)

        return {
            errores,
            operacion: errores.length ? null : {
                fecha_registro: fecha,
                fecha_registro_dmy: fecha.split("-").reverse().join("/"),
                actividad: { id: actividad.id, descripcion: actividad.descripcion },
                fraccion,
                tipo_operacion: { id: tipoOp.id, clave: tipoOp.clave, descripcion: tipoOp.descripcion },
                tipo_vehiculo: tipoVeh ? { id: tipoVeh.id, clave: tipoVeh.clave, descripcion: tipoVeh.descripcion } : null,
                instrumento: { id: instrumento.id, clave: instrumento.clave, descripcion: instrumento.descripcion },
                forma_pago: { id: formaPago.id, descripcion: formaPago.descripcion },
                divisa, monto, tc, monto_mxn: montoMXN, pct_iva: pctIva, iva,
                importe_total: redondea(montoMXN + iva),
                pago_tercero: tercero,
            },
        };
    },

    /*
     * Paso 3. Valida los datos del cliente, el beneficiario controlador y el vehículo.
     * Regresa { errores: [], datos }.
     */
    validarDatos: async function (req, body) {
        const errores = [];
        const fecha = catalogosAV.fechaRegistro(req);
        const C = catalogosAV.CATALOGOS;

        // Cliente
        const cliente = Object.assign(leeAdicionalesDomicilio(body), leeContacto(body), {
            actividad_economica: txt(body.cboActividad, 7),
            origen_recursos: txt(body.cboOrigen, 10),
        });
        validaAdicionalesDomicilio(cliente, "", errores, (req.session.Identificacion || {}).FechaNacimientoC);
        await validaContacto(cliente, "", errores);
        if (!cliente.actividad_economica) errores.push("Selecciona la actividad económica.");
        if (!cliente.origen_recursos) errores.push("Selecciona el origen de los recursos.");

        // 2026-12-16 Osiris Quiroz: DB-0016 contra el catálogo UIF de actividad económica de PF (antes, la matriz de la empresa).
        if (cliente.actividad_economica) {
            const act = await catalogosAV.actividadPorClave("PF", cliente.actividad_economica, fecha);
            if (!act) errores.push("La actividad económica no está en el catálogo de actividad económica vigente.");
            else cliente.actividad_economica_desc = act.descripcion;
        }
        if (cliente.origen_recursos) {
            const r = await pool.query("select descripcion from vw_origen_recursos_empresa where id_empresa = ? and id = ? and id <> 0 and status = 1 and tipo_producto = 'PE'", [req.user.IdEmpresaCliente, cliente.origen_recursos]);
            if (!r.length) errores.push("El origen de los recursos no es válido.");
            else cliente.origen_recursos_desc = r[0].descripcion;
        }

        // Beneficiario controlador: se captura en sus propias pantallas (req.session.avBC, ver armarBC);
        // aquí solo se revalida completo y se exige que haya pasado por listas negras.
        const tieneBC = body.optBC === "1";
        let bc = null;
        if (body.optBC !== "1" && body.optBC !== "0") errores.push("Indica si existe otro beneficiario controlador.");
        if (tieneBC) {
            if (!req.session.avBC) {
                errores.push("Captura los datos del beneficiario controlador (elige \"Sí\" para abrir su captura).");
            } else {
                const rbc = await module.exports.armarBC(req, req.session.avBC);
                rbc.errores.forEach(e => errores.push(e));
                if (!rbc.errores.length && rbc.bc.resultado_listas !== "SIN COINCIDENCIA") {
                    errores.push(PREFIJO_BC + "falta la validación en listas negras; vuelve a capturar su contacto.");
                }
                bc = rbc.bc;
            }
        }

        const total_fig_juridicas = validaFigurasJuridicas(body, tieneBC, errores);

        const vehiculo = await module.exports.validarVehiculo(req, body, errores);
        return { errores, datos: { cliente, tiene_bc: tieneBC ? 1 : 0, bc, total_fig_juridicas, vehiculo } };
    },

    /*
     * Datos del vehículo, PF y PM. La operación en curso (req.session.avOp) dice la fracción y, en la VIII, el tipo.
     *  - IX (901, blindaje): marca, modelo, año, VIN, estado, nivel A-E; REPUVE y placas si el vehículo es usado (D4).
     *  - VIII terrestre: marca, modelo, año, VIN y nivel (con "9 No aplica"); REPUVE y placas salvo que se marque
     *    "aún no tiene placas ni REPUVE" (Q4). Sin estado: lo da el tipo de operación (801 nuevo, 802 usado).
     *  - VIII marítimo o aéreo: marca, modelo, año, número de serie y nivel; bandera y matrícula si se conocen.
     * Formatos del SAT en las dos fracciones (Q3, Q4): marca y modelo hasta 40 sin acentos, REPUVE de 8, placas hasta 12.
     * 2026-12-17 Osiris Quiroz: fr. VIII (DB-0018).
     */
    validarVehiculo: async function (req, body, errores) {
        const fecha = catalogosAV.fechaRegistro(req);
        const C = catalogosAV.CATALOGOS;
        const op = req.session.avOp || {};
        const fr = op.fraccion || FRACCION_BLINDAJE;
        const esVIII = fr === FRACCION_VEHICULOS;
        const tipo = esVIII ? op.tipo_vehiculo : null;
        const terrestre = !tipo || tipo.clave === VEHICULO_TERRESTRE;
        const nivel = await catalogosAV.valorVigente(C.NIVEL_BLINDAJE, body.cboNivelBlindaje, fecha, fr);
        const estado = esVIII ? null : await catalogosAV.valorVigente(C.ESTADO_VEHICULO, body.cboEstadoVehiculo, fecha);
        const sinPlacas = esVIII && terrestre && body.chkSinPlacas === "1";
        const anioMax = new Date().getFullYear() + 1;
        const vehiculo = {
            tipo: tipo ? { id: tipo.id, clave: tipo.clave, descripcion: tipo.descripcion } : null,
            terrestre,
            marca: sinAcentos(body.txtMarca, 60),
            modelo: sinAcentos(body.txtModelo, 60),
            anio: txt(body.txtAnio, 4),
            vin: terrestre ? may(body.txtVIN, 17) : "",
            repuve: terrestre && !sinPlacas ? may(body.txtRepuve, 20) : "",
            placas: terrestre && !sinPlacas ? may(body.txtPlacas, 15) : "",
            sin_placas: sinPlacas ? 1 : 0,
            num_serie: terrestre ? "" : may(body.txtNumSerie, 25),
            bandera: null,
            matricula: terrestre ? "" : may(body.txtMatricula, 15),
            estado: estado ? { id: estado.id, descripcion: estado.descripcion, clave: estado.clave } : null,
            nivel: nivel ? { id: nivel.id, descripcion: nivel.descripcion } : null,
        };
        const P = "Vehículo: ";
        if (!vehiculo.marca || !vehiculo.modelo) errores.push(P + "captura la marca y el modelo.");
        if ((vehiculo.marca && !RE_TEXTO_SAT.test(vehiculo.marca)) || (vehiculo.modelo && !RE_TEXTO_SAT.test(vehiculo.modelo))) {
            errores.push(P + "la marca y el modelo admiten hasta 40 caracteres: letras, números, espacio y , . : /");
        }
        if (!/^\d{4}$/.test(vehiculo.anio) || Number(vehiculo.anio) < 1900 || Number(vehiculo.anio) > anioMax) {
            errores.push(P + "captura un año válido (1900 a " + anioMax + ").");
        }
        if (!nivel) errores.push(P + "selecciona el nivel de blindaje.");
        if (terrestre) {
            if (!RE_VIN.test(vehiculo.vin)) errores.push(P + "el VIN debe tener 17 caracteres, sin las letras I, O ni Q.");
            if (vehiculo.repuve && !RE_REPUVE.test(vehiculo.repuve)) errores.push(P + "el número de REPUVE debe tener 8 letras o números.");
            if (vehiculo.placas && !RE_PLACAS.test(vehiculo.placas)) errores.push(P + "las placas admiten hasta 12 letras, números, guion o guion bajo.");
        }
        if (!esVIII) {
            if (!estado) errores.push(P + "selecciona el estado del vehículo.");
            const esNuevo = estado && estado.clave === "1";
            if (!esNuevo && (!vehiculo.repuve || !vehiculo.placas)) errores.push("Vehículo usado: captura el número de REPUVE y las placas.");
        } else if (terrestre) {
            if (!sinPlacas && (!vehiculo.repuve || !vehiculo.placas)) {
                errores.push(P + "captura el REPUVE y las placas, o marca que el vehículo aún no los tiene.");
            }
        } else {
            if (!RE_SERIE.test(vehiculo.num_serie)) errores.push(P + "captura el número de serie (hasta 20 letras, números, guion o guion bajo).");
            if (vehiculo.matricula && !RE_PLACAS.test(vehiculo.matricula)) errores.push(P + "la matrícula admite hasta 12 letras, números, guion o guion bajo.");
            const bandera = may(body.cboBandera, 2);
            if (bandera) {
                const r = await pool.query("select cod_iso2, pais from cat_paises where cod_iso2 = ? limit 1", [bandera]);
                if (!r.length) errores.push(P + "la bandera no está en el catálogo de países.");
                else vehiculo.bandera = { clave: r[0].cod_iso2, descripcion: r[0].pais };
            }
        }
        return vehiculo;
    },

    /*
     * Persona moral (DB-0008, 2026-12-08). La PM no se captura en la operación: se elige de las registradas en
     * pm_datos_generales (con nivel de riesgo, como la lista del envío de remesa PM) y la operación usa una de sus
     * cuentas de pm_datos_bancarios.
     */

    // PM con la que se puede operar, o { error }. Bloqueada = registro vigente en clientes_bloqueados_pm (08 o 10,
    // los mismos que usp_reglaPLD_5_OUT_PM toma como retenido).
    personaMoral: async function (req, cod_pm) {
        const r = await pool.query(
            "select p.cod_pm, p.razon_social, p.nombre_comercial, p.rfc, p.status, p.nivel_riesgo, p.cod_actividad, date_format(p.fecha_constitucion, '%d/%m/%Y') as fecha_constitucion, " +
            " nat.clave as naturaleza_clave, nat.descripcion as naturaleza, tpm.descripcion as tipo_pm " +
            "from pm_datos_generales p " +
            "left join cat_av_catalogo_item nat on (nat.id = p.naturaleza_juridica_item_id) " +
            "left join cat_av_catalogo_item tpm on (tpm.id = p.tipo_pm_item_id) " +
            "where p.cod_empresa = ? and p.cod_pm = ?", [req.user.IdEmpresaCliente, txt(cod_pm, 13)]);
        if (!r.length) return { error: "Selecciona una persona moral." };
        const pm = r[0];
        if (pm.status != 1) return { error: "La persona moral no está activa; no es posible realizar operaciones." };
        if (pm.nivel_riesgo === null) return { error: "La persona moral no tiene nivel de riesgo; debe pasar primero por las validaciones de cumplimiento." };
        const b = await pool.query("select 1 from clientes_bloqueados_pm where cod_empresa = ? and cod_cliente = ? and status_bloqueo in ('08', '10') limit 1",
            [req.user.IdEmpresaCliente, pm.cod_pm]);
        if (b.length) return { error: "La persona moral está bloqueada, favor de comunicarse al área de cumplimiento." };
        pm.razon_social = pm.razon_social || pm.nombre_comercial;
        // Sin naturaleza capturada (PM anteriores a DB-0011) se trata como 9: se exige BC, que es lo más estricto.
        pm.exige_bc = !pm.naturaleza_clave || pm.naturaleza_clave === NATURALEZA_EXIGE_BC;
        pm.faltan_datos_sat = !pm.naturaleza_clave || !pm.tipo_pm;
        return { pm };
    },

    // Apoderado legal del expediente, para precargar al representante que realiza la operación (D4).
    apoderadoPM: async function (req, cod_pm) {
        const r = await pool.query(
            "select nombre, apaterno, amaterno, rfc, curp, date_format(fecha_nacimiento, '%d/%m/%Y') as fec_nacimiento " +
            "from pm_datos_apoderado_legal where cod_empresa = ? and cod_pm = ?", [req.user.IdEmpresaCliente, txt(cod_pm, 13)]);
        return r.length ? r[0] : null;
    },

    /*
     * Representante a precargar en la operación de PM: el apoderado del expediente y, si la PM no tiene, quien realizó su
     * última operación AV registrada (status 'A'). No escribe en el expediente (D4: quien opera no siempre es el apoderado).
     * Regresa los campos de apoderadoPM más fuente ('apoderado' | 'ultima_operacion' + folio), o null.
     * 2026-12-18 Osiris Quiroz
     */
    representantePM: async function (req, cod_pm) {
        const apo = await module.exports.apoderadoPM(req, cod_pm);
        if (apo) return Object.assign(apo, { fuente: "apoderado" });
        const r = await pool.query(
            "select rep_nombre as nombre, rep_apaterno as apaterno, rep_amaterno as amaterno, rep_rfc as rfc, rep_curp as curp, " +
            " date_format(rep_fec_nacimiento, '%d/%m/%Y') as fec_nacimiento, folio " +
            "from av_operacion where cod_empresa = ? and tipo_persona = 'PM' and cod_cliente = ? and status = 'A' " +
            " and ifnull(rep_nombre, '') <> '' order by fecha_registro desc, id desc limit 1",
            [req.user.IdEmpresaCliente, txt(cod_pm, 13)]);
        return r.length ? Object.assign(r[0], { fuente: "ultima_operacion" }) : null;
    },

    // D3: ¿la operación se paga desde una cuenta? (op.instrumento.clave; las sesiones anteriores no la traen).
    pideCuenta: async function (op) {
        let clave = op && op.instrumento ? op.instrumento.clave : undefined;
        if (clave === undefined && op && op.instrumento) {
            const r = await pool.query("select clave from cat_av_catalogo_item where id = ?", [op.instrumento.id]);
            clave = r.length ? r[0].clave : "";
        }
        return INSTRUMENTOS_CON_CUENTA.includes(String(clave));
    },

    leeRepresentante,
    validaRepresentante,
    llaveRepresentante,

    // Cuentas activas de la PM (vw_pm_datos_bancarios, la misma vista de la tabla "Cuenta Origen" del envío PM).
    cuentasPM: async function (req, cod_pm) {
        const r = await pool.query(
            "select cod_banco, banco, num_cuenta, cod_divisa_cuenta, divisa_cuenta, cod_pais_origen_cuenta, pais_origen_cuenta " +
            "from vw_pm_datos_bancarios where cod_empresa = ? and cod_pm = ? and status = 1 order by banco, num_cuenta",
            [req.user.IdEmpresaCliente, txt(cod_pm, 13)]);
        return r.map(c => Object.assign(c, { id: [c.cod_banco, c.num_cuenta, c.cod_pais_origen_cuenta].join("|") }));
    },

    /*
     * Pantalla de la PM (después del paso 1): PM, cuenta origen, datos de seguridad, BC (varios) y vehículo.
     * bcs = capturas terminadas de req.session.avBCs; cada una se revalida y debe haber pasado por listas negras.
     * Regresa { errores: [], datos }.
     */
    // pmNueva (fase 3b): PM capturada en la operación y aún sin dar de alta (operacionAVPM.armar); su cuenta viene
    // de la captura. La ruta la da de alta después, solo si esta validación pasa.
    validarDatosPM: async function (req, body, bcs, op, pmNueva) {
        const errores = [];
        const rp = pmNueva
            ? { pm: { cod_pm: pmNueva.cod_pm, razon_social: pmNueva.razon_social, rfc: pmNueva.rfc, naturaleza_clave: pmNueva.naturaleza_clave,
                      naturaleza: pmNueva.naturaleza_desc, exige_bc: pmNueva.naturaleza_clave === NATURALEZA_EXIGE_BC, faltan_datos_sat: false } }
            : await module.exports.personaMoral(req, body.cboPM);
        if (rp.error) errores.push(rp.error);
        let cuenta = null;
        const pideCuenta = await module.exports.pideCuenta(op);
        if (pmNueva && pideCuenta) {
            const c = pmNueva.cuenta || {};
            cuenta = { cod_banco: c.cod_banco, banco: c.banco, num_cuenta: c.num_cuenta, cod_divisa_cuenta: c.cod_divisa_cuenta, divisa_cuenta: c.divisa_cuenta,
                       cod_pais_origen_cuenta: c.cod_pais_origen_cuenta, pais_origen_cuenta: c.pais_origen_cuenta,
                       id: [c.cod_banco, c.num_cuenta, c.cod_pais_origen_cuenta].join("|") };
            if (!c.num_cuenta) errores.push("Captura la cuenta origen de la persona moral nueva.");
        } else if (rp.pm && pideCuenta) {
            const cuentas = await module.exports.cuentasPM(req, rp.pm.cod_pm);
            cuenta = cuentas.find(c => c.id === txt(body.optCuenta)) || null;
            if (!cuentas.length) errores.push("La persona moral no tiene cuentas activas registradas; captúralas en su expediente.");
            else if (!cuenta) errores.push("Selecciona la cuenta origen.");
        }

        // 2026-12-16 Osiris Quiroz: DB-0016 para la PM es el giro mercantil, del catálogo UIF de PM (antes, la matriz PF de la
        //   empresa, que dejaba ocupaciones de persona física). Se guarda en remesas_out.actividadEconomica de la operación.
        const seguridad = { actividad_economica: txt(body.cboActividad, 7), origen_recursos: txt(body.cboOrigen, 10) };
        if (!seguridad.actividad_economica) errores.push("Selecciona el giro mercantil de la persona moral.");
        else {
            const giro = await catalogosAV.actividadPorClave("PM", seguridad.actividad_economica, catalogosAV.fechaRegistro(req));
            if (!giro) errores.push("El giro mercantil no está en el catálogo de giro mercantil vigente.");
            else seguridad.actividad_economica_desc = giro.descripcion;
        }
        if (!seguridad.origen_recursos) errores.push("Selecciona el origen de los recursos.");
        else {
            const r = await pool.query("select descripcion from vw_origen_recursos_empresa where id_empresa = ? and id = ? and id <> 0 and status = 1 and tipo_producto = 'PE'", [req.user.IdEmpresaCliente, seguridad.origen_recursos]);
            if (!r.length) errores.push("El origen de los recursos no es válido.");
            else seguridad.origen_recursos_desc = r[0].descripcion;
        }

        // Representante o persona que realiza la operación (D4: puede ser distinto del apoderado registrado).
        const representante = leeRepresentante(body);
        validaRepresentante(representante, errores);

        // Beneficiarios controladores (2026-12-08: varios por operación PM)
        const tieneBC = body.optBC === "1";
        if (body.optBC !== "1" && body.optBC !== "0") errores.push("Indica si existe otro beneficiario controlador.");
        else if (!tieneBC && rp.pm && rp.pm.exige_bc) {
            errores.push("Por la naturaleza jurídica de la persona moral" + (rp.pm.naturaleza ? " (" + rp.pm.naturaleza + ")" : " (sin capturar)") +
                " el aviso debe llevar al menos un beneficiario controlador; captúralo.");
        }
        const lista = [];
        if (tieneBC) {
            if (!bcs || !bcs.length) errores.push("Captura al menos un beneficiario controlador (botón \"Agregar beneficiario controlador\").");
            for (let i = 0; bcs && i < bcs.length; i++) {
                const rbc = await module.exports.armarBC(req, bcs[i]);
                rbc.errores.forEach(e => errores.push("(" + (i + 1) + ") " + e));
                if (!rbc.errores.length && rbc.bc.resultado_listas !== "SIN COINCIDENCIA") {
                    errores.push("(" + (i + 1) + ") " + PREFIJO_BC + "falta la validación en listas negras; vuelve a capturar su contacto.");
                }
                lista.push(rbc.bc);
            }
        }

        const total_fig_juridicas = validaFigurasJuridicas(body, tieneBC, errores);

        const vehiculo = await module.exports.validarVehiculo(req, body, errores);
        return { errores, datos: { pm: rp.pm || null, cuenta, pide_cuenta: pideCuenta, representante, seguridad, tiene_bc: tieneBC ? 1 : 0, bcs: tieneBC ? lista : [], total_fig_juridicas, vehiculo } };
    },

    // Llave para comparar personas (BC entre sí): nombre completo + fecha de nacimiento.
    llavePersona: function (ident) {
        return [ident.NombreCte, ident.ApaternoCte, ident.AmaternoCte || "", ident.FechaNacimientoC].join("|");
    },

    /*
     * Beneficiario controlador (BC), pantallas 9.1 a 9.3 del documento oficial (págs. 12 a 16).
     * La captura vive en sesión como { ident, cod_cliente_origen, datosBody, contactoBody, resultado_listas };
     * cada pantalla valida lo suyo y armarBC() revalida todo junto (al terminar y al continuar el paso 3).
     * DB-0005: se guarda en av_operacion_bc. 2026-12-04 Osiris Quiroz
     */

    // 9.1 Identificación. ident tiene los mismos campos que la identificación del cliente (paso 2).
    validarBCIdentificacion: async function (req, ident) {
        const errores = [];
        if (!ident.identificacion || !ident.NumeroIdentificacion) errores.push(PREFIJO_BC + "captura el tipo y el número de identificación.");
        if (!ident.NombreCte || !ident.ApaternoCte) errores.push(PREFIJO_BC + "captura el nombre y el apellido paterno.");
        if (!ident.FechaNacimientoC) errores.push(PREFIJO_BC + "captura la fecha de nacimiento (dd/mm/aaaa).");
        if (ident.identificacion) {
            const r = await pool.query("select b.identificacion from identificaciones_empresa a inner join cat_identificaciones b on (b.id_identificacion = a.id_identificacion) where a.cod_empresa = ? and a.id_identificacion = ? and a.status = 1 and b.status = 1", [req.user.IdEmpresaCliente, ident.identificacion]);
            if (!r.length) errores.push(PREFIJO_BC + "el tipo de identificación no es válido.");
            else ident.tipo_identificacion_desc = r[0].identificacion;
        }
        const cte = req.session.cte || {};
        if (ident.NombreCte === cte.nombre_cliente && ident.ApaternoCte === cte.apaterno_cliente &&
            (ident.AmaternoCte || "") === (cte.amaterno_cliente || "") && req.session.Identificacion &&
            ident.FechaNacimientoC === req.session.Identificacion.FechaNacimientoC) {
            errores.push("El beneficiario controlador debe ser una persona distinta al cliente.");
        }
        return errores;
    },

    // "Buscar cliente" de la pantalla 9.1: solo lectura. Nunca da de alta (N6 simulada; D3).
    buscarClienteBC: async function (req, ident) {
        const r = await pool.query(
            "select * from clientes where cod_empresa = ? and nombre_cliente = ? and apaterno_cliente = ? and ifnull(amaterno_cliente, '') = ? " +
            " and fecha_nacimiento = ? order by (status = 2), fec_insert desc limit 1",
            [req.user.IdEmpresaCliente, ident.NombreCte, ident.ApaternoCte, ident.AmaternoCte || "", ident.FechaNacimientoC]);
        return r.length ? r[0] : null;
    },

    // Si no es cliente, el BC puede venir de una operación registrada anterior (av_operacion_bc, status A):
    // se toma la captura más reciente de la misma persona. Solo lectura. 2026-12-15 Osiris Quiroz
    buscarBCAnterior: async function (req, ident) {
        const r = await pool.query(
            "select b.*, b.pais as cod_pais from av_operacion_bc b inner join av_operacion a on (a.cod_empresa = b.cod_empresa and a.folio = b.folio) " +
            " where b.cod_empresa = ? and a.status = 'A' and b.nombre = ? and b.apaterno = ? and ifnull(b.amaterno, '') = ? and b.fec_nacimiento = ? " +
            " order by b.fec_insert desc, b.id desc limit 1",
            [req.user.IdEmpresaCliente, ident.NombreCte, ident.ApaternoCte, ident.AmaternoCte || "", ident.FechaNacimientoC]);
        return r.length ? r[0] : null;
    },

    // Arma lo que se precarga en las pantallas 9.2 y 9.3 a partir de un cliente o de un BC anterior (mismos nombres de columna).
    precargaBC: function (e) {
        return {
            datosBody: {
                cboPaisNacimiento: e.pais_nacimiento, cboNacionalidad: e.nacionalidad, cboGenero: e.genero, txtRFC: e.rfc, txtCURP: e.curp,
                optTipoDom: e.tipo_domicilio === "I" ? "I" : "N", cboPais: e.cod_pais, txtCP: e.cp, cboEstado: e.cod_estado, cboMunicipio: e.cod_municipio,
                cboColonia: e.cod_asentamiento ? e.cod_asentamiento + "|" + e.cp : "", txtEstado: e.estado, txtMunicipio: e.municipio, txtColonia: e.asentamiento,
                txtCiudad: e.ciudad, txtCalle: e.calle, txtNumExt: e.no_ext, txtNumInt: e.no_int,
            },
            contactoBody: { cboTelClavePais: e.telefono_clave_pais || telefonoPais.PAIS_DEFAULT, txtTelefono: telefonoPais.numeroCompleto(e), txtEmail: e.email },
        };
    },

    // Texto del aviso de precarga en el encabezado de las pantallas del BC.
    textoPrecargaBC: function (cap) {
        if (cap.cod_cliente_origen) return "Datos precargados de un cliente existente; revísalos";
        if (cap.precarga_folio) return "Datos precargados de la operación " + cap.precarga_folio + "; revísalos";
        return "";
    },

    // 9.2 Datos adicionales y domicilio. Valida la colonia contra SEPOMEX y toma de ahí los nombres.
    // fecNac: fecha de nacimiento del BC (aaaa-mm-dd), de la pantalla 9.1. El domicilio es opcional (el aviso no lo pide).
    validarBCDatos: async function (req, body, fecNac) {
        const errores = [];
        const d = leeAdicionalesDomicilio(body || {});
        validaAdicionalesDomicilio(d, PREFIJO_BC, errores, fecNac, true);
        if (!hayDomicilio(d)) {
            ["tipo_domicilio", "pais", "cp", "cod_estado", "cod_municipio", "cod_asentamiento", "estado", "municipio", "asentamiento"].forEach(x => { d[x] = ""; });
        } else if (d.tipo_domicilio === "N") {
            d.pais = "MEX";
            if (d.cp && d.cod_asentamiento) {
                const r = await pool.query("select estado, municipio, asentamiento, ciudad from vw_asentamientos_spmx where cp = ? and cod_estado = ? and cod_municipio = ? and cod_asentamiento = ? limit 1",
                    [d.cp, d.cod_estado, d.cod_municipio, d.cod_asentamiento]);
                if (!r.length) errores.push(PREFIJO_BC + "la colonia no corresponde al código postal.");
                else Object.assign(d, { estado: r[0].estado, municipio: r[0].municipio, asentamiento: r[0].asentamiento, ciudad: d.ciudad || may(r[0].ciudad, 50) });
            }
        } else {
            d.cp = d.cp.substring(0, 10); d.cod_estado = ""; d.cod_municipio = ""; d.cod_asentamiento = "";
        }
        const [paisNac, nacion, paisDom, genero] = await Promise.all([
            d.pais_nacimiento ? pool.query("select pais from cat_paises where cod_pais = ?", [d.pais_nacimiento]) : [],
            d.nacionalidad ? pool.query("select case when gentilicio = '' then pais else gentilicio end as nacionalidad from cat_paises where cod_pais = ?", [d.nacionalidad]) : [],
            d.pais ? pool.query("select pais from cat_paises where cod_pais = ?", [d.pais]) : [],
            d.genero ? pool.query("select descripcion from cat_genero where cod_genero = ?", [d.genero]) : [],
        ]);
        if (d.pais_nacimiento && !paisNac.length) errores.push(PREFIJO_BC + "el país de nacimiento no es válido.");
        if (d.nacionalidad && !nacion.length) errores.push(PREFIJO_BC + "la nacionalidad no es válida.");
        if (d.pais && !paisDom.length) errores.push(PREFIJO_BC + "el país del domicilio no es válido.");
        if (d.genero && !genero.length) errores.push(PREFIJO_BC + "el género no es válido.");
        d.pais_nacimiento_desc = paisNac.length ? paisNac[0].pais : "";
        d.nacionalidad_desc = nacion.length ? nacion[0].nacionalidad : "";
        d.pais_desc = paisDom.length ? paisDom[0].pais : "";
        d.genero_desc = genero.length ? genero[0].descripcion : "";
        d.domicilio = textoDomicilio(d);
        return { errores, datos: d };
    },

    // 9.3 Contacto
    validarBCContacto: async function (body) {
        const errores = [];
        const c = leeContacto(body || {});
        await validaContacto(c, PREFIJO_BC, errores, true);
        return { errores, contacto: c };
    },

    // Revalida la captura completa del BC y la regresa como un solo objeto (para mostrar y guardar).
    armarBC: async function (req, captura) {
        const errores = [];
        const ident = Object.assign({}, captura.ident || {});
        (await module.exports.validarBCIdentificacion(req, ident)).forEach(e => errores.push(e));
        const rd = await module.exports.validarBCDatos(req, captura.datosBody, ident.FechaNacimientoC);
        rd.errores.forEach(e => errores.push(e));
        const rc = await module.exports.validarBCContacto(captura.contactoBody);
        rc.errores.forEach(e => errores.push(e));
        const bc = Object.assign({
            cod_cliente_origen: captura.cod_cliente_origen || null,
            tipo_identificacion: ident.identificacion,
            tipo_identificacion_desc: ident.tipo_identificacion_desc || "",
            num_identificacion: may(ident.NumeroIdentificacion, 45),
            fec_expedicion: ident.fechaExpedicionC || null,
            anio_expedicion: ident.AnioExpedicionC || null,
            fec_vencimiento: ident.fechaExpiracionC || null,
            anio_vencimiento: ident.AnioExpiracionC || null,
            vencimiento: ident.fechaExpiracion || ident.AnioExpiracion || "",
            pais_emision: ident.paisEmision || null,
            nombre: may(ident.NombreCte, 50),
            apaterno: may(ident.ApaternoCte, 50),
            amaterno: may(ident.AmaternoCte, 50),
            fec_nacimiento: ident.FechaNacimientoC,
            fec_nacimiento_dmy: ident.FechaNacimiento,
            resultado_listas: captura.resultado_listas || null,
        }, rd.datos, rc.contacto);
        return { errores, bc };
    },

    // Datos fijos de la operación en remesas_out (transmisor = empresa, corresponsal = agente del usuario).
    llaves: function (req) {
        return {
            cod_empresa: req.user.IdEmpresaCliente,
            cod_transmisor: req.user.IdEmpresaCliente,
            cod_corresponsal: (req.user.IdAgenteRelacionado || req.user.IdEmpresaCliente).toString().substring(0, 6),
            cod_sucursal: req.user.cod_sucursal || null,
        };
    },

    /*
     * Registra (o reintenta) la preoperación con status 'F'. Mismas reglas que DB-0001: un folio solo se
     * reutiliza si es una preoperación propia; un folio de otra operación se rechaza.
     * Regresa { code: '00' } o { code: '99', message }.
     */
    registrarPreoperacion: async function (req, folio, op, cte, ident) {
        const k = module.exports.llaves(req);
        const conn = await pool.promise().getConnection();
        try {
            await conn.beginTransaction();
            const [usado] = await conn.query(
                "select 1 from remesas_out where cod_empresa = ? and cve_cobro = ? and not (status <=> 'F' and cod_empleado_creacion <=> ?) limit 1",
                [k.cod_empresa, folio, req.user.IdUser]);
            if (usado.length) {
                await conn.rollback();
                return { code: "99", message: "El folio de operación ya fue utilizado, inicia una nueva operación." };
            }
            // Una operación retenida por una regla PLD no se vuelve a registrar con el mismo folio (ver operacionRetenida).
            if (await module.exports.operacionRetenida(req, folio)) {
                await conn.rollback();
                return { code: "99", message: "La operación con folio " + folio + " quedó retenida para revisión de Cumplimiento; inicia una nueva operación." };
            }
            await conn.query("delete from av_operacion where cod_empresa = ? and folio = ? and status = 'F'", [k.cod_empresa, folio]);
            await conn.query("delete from remesas_out where cod_empresa = ? and cve_cobro = ? and status = 'F' and cod_empleado_creacion = ?", [k.cod_empresa, folio, req.user.IdUser]);

            const tcEmpresa = (await tipoCambioEmpresa(k.cod_empresa)) || 1;
            // DB-0008: en PM, cte = { tipo_persona: 'PM', cod_cliente: cod_pm, nombre_cliente: razón social, cuenta }
            // y no hay identificación. Como el envío PM, remesas_out lleva tipo_remesa 'PM' y el número de cuenta
            // origen en data_1; av_operacion guarda la cuenta completa.
            const esPM = cte.tipo_persona === "PM";
            const cta = esPM ? (cte.cuenta || {}) : {};
            ident = ident || {};
            await conn.query(
                "insert into remesas_out (cod_empresa, cod_transmisor, cod_corresponsal, cve_cobro, fec_envio, pais_origen, divisa_origen, importe_origen, tc, " +
                " pais_destino, divisa_destino, importe_destino, cod_sucursal, status, status_confirmacion, nombre_remitente, apaterno_remitente, amaterno_remitente, " +
                " fec_nac_remitente, tipoId_remitente, num_id_remitente, anio_vigencia_remitente, cod_pais_emision, cod_remitenteAsociado, nombre_beneficiario, " +
                " fec_insert, cod_empleado_creacion, calificacion, cod_sucursal_creacion, comision, iva_comision, fec_status, importe_cobrado, tipo_persona_beneficiario, " +
                " tipo_servicio, tc_aplicado, importe_dls_aplicado, cod_empresa_creacion, tipo_remesa, data_1) " +
                "values (?, ?, ?, ?, fn_getdate(), 'MEX', ?, ?, ?, 'MEX', ?, ?, ?, 'F', '20', ?, ?, ?, ?, ?, ?, ?, ?, ?, '', fn_getdate(), ?, 0, ?, 0, ?, fn_getdate(), ?, 'F', ?, ?, ?, ?, ?, ?)",
                [k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio,
                 op.divisa, op.monto, op.tc, op.divisa, op.monto, k.cod_sucursal,
                 cte.nombre_cliente, cte.apaterno_cliente || "", cte.amaterno_cliente || "",
                 ident.FechaNacimientoC || null, ident.identificacion || null, ident.NumeroIdentificacion || "", ident.AnioExpiracionC || null, ident.paisEmision || null,
                 cte.cod_cliente, req.user.IdUser, k.cod_sucursal || null, op.iva, op.importe_total,
                 TIPO_SERVICIO_AV, tcEmpresa, redondea(op.monto_mxn / tcEmpresa), k.cod_empresa,
                 esPM ? "PM" : null, esPM ? cta.num_cuenta || null : null]);
            await conn.query(
                "insert into av_operacion (cod_empresa, folio, fecha_registro, cod_cliente, tipo_persona, status, actividad_id, tipo_operacion_item_id, instrumento_item_id, " +
                " forma_pago_item_id, divisa, monto, iva, importe_total, tc, pago_tercero, cta_origen_banco, cta_origen_num, cta_origen_divisa, cta_origen_pais, " +
                " cod_empleado_creacion, cod_sucursal_creacion) " +
                "values (?, ?, ?, ?, ?, 'F', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [k.cod_empresa, folio, op.fecha_registro, cte.cod_cliente, esPM ? "PM" : "PF", op.actividad.id, op.tipo_operacion.id, op.instrumento.id,
                 op.forma_pago.id, op.divisa, op.monto, op.iva, op.importe_total, op.tc, op.pago_tercero,
                 esPM ? cta.cod_banco : null, esPM ? cta.num_cuenta : null, esPM ? cta.cod_divisa_cuenta : null, esPM ? cta.cod_pais_origen_cuenta : null,
                 req.user.IdUser, k.cod_sucursal || null]);
            await conn.commit();
            return { code: "00" };
        } catch (err) {
            await conn.rollback().catch(() => {});
            console.error("operacionAV.registrarPreoperacion", err);
            return { code: "99", message: "No fue posible registrar la operación, inicia una nueva operación." };
        } finally {
            conn.release();
        }
    },

    /*
     * Guarda en la preoperación lo capturado después del cliente (vehículo, BC, datos de seguridad), para que
     * si la operación se cancela quede la información de la transacción. Regresa { code: '00' } o { code: '99', message }.
     */
    guardarDetallePreoperacion: async function (req, folio, cte, datos) {
        const k = module.exports.llaves(req);
        const conn = await pool.promise().getConnection();
        try {
            await conn.beginTransaction();
            if (!(await preoperacionPropia(conn, k, folio, req.user.IdUser))) {
                await conn.rollback();
                return { code: "99", message: "La operación ya no está disponible, inicia una nueva operación." };
            }
            await escribeDetallePreoperacion(conn, k, folio, cte.tipo_persona === "PM", datos);
            await conn.commit();
            return { code: "00" };
        } catch (err) {
            await conn.rollback().catch(() => {});
            console.error("operacionAV.guardarDetallePreoperacion", err);
            return { code: "99", message: "No fue posible guardar los datos de la operación, intenta de nuevo." };
        } finally {
            conn.release();
        }
    },

    /*
     * Confirma la operación: actualiza el cliente, completa remesas_out (status 'R') y av_operacion (status 'A').
     * Después registra el movimiento y califica el riesgo (usp_califica_remesa_out maneja su propia lógica).
     */
    confirmar: async function (req, folio, op, cte, ident, datos) {
        const k = module.exports.llaves(req);
        const esPM = cte.tipo_persona === "PM";
        const c = datos.cliente || {};
        const conn = await pool.promise().getConnection();
        try {
            await conn.beginTransaction();
            if (!(await preoperacionPropia(conn, k, folio, req.user.IdUser))) {
                await conn.rollback();
                return { code: "99", message: "La operación ya no está disponible para confirmar, inicia una nueva operación." };
            }
            if (!esPM) {
                await conn.query("call usp_actualizaCliente(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    [k.cod_empresa, cte.cod_cliente, c.lada, c.telefono, c.tipo_domicilio, c.pais, c.cod_estado, c.cod_municipio, c.cod_asentamiento,
                     c.ciudad, c.cp, c.estado, c.municipio, c.asentamiento, c.calle, c.no_ext, c.no_int, c.nacionalidad, c.pais_nacimiento, 0,
                     c.actividad_economica, c.genero]);
                // Email vacío (opcional): se conserva el que ya tenga el expediente. DB-0021: país del teléfono.
                await conn.query("update clientes set email = ifnull(nullif(?, ''), email), rfc = ?, curp = ?, telefono_clave_pais = ? where cod_empresa = ? and cod_cliente = ?",
                    [c.email, c.rfc, c.curp, c.telefono_clave_pais, k.cod_empresa, cte.cod_cliente]);
            }
            // Se vuelve a escribir el detalle (por si cambió desde que se guardó en la preoperación) y se confirma.
            await escribeDetallePreoperacion(conn, k, folio, esPM, datos);
            await conn.query(
                "update remesas_out set status = 'R', fec_status = fn_getdate() " +
                "where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? and status = 'F'",
                [k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio]);
            await conn.query("update av_operacion set status = 'A', fec_status = fn_getdate() where cod_empresa = ? and folio = ? and status = 'F'",
                [k.cod_empresa, folio]);
            await conn.query("call usp_guarda_movimiento_remesa_out(?,?,?,?,?,?,?)",
                [k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio, "Registro de operación AV", req.user.IdUser, req.user.IdEmpresa]);
            await conn.commit();
        } catch (err) {
            await conn.rollback().catch(() => {});
            console.error("operacionAV.confirmar", err);
            return { code: "99", message: "No fue posible guardar la operación, intenta de nuevo." };
        } finally {
            conn.release();
        }
        // Calificación de riesgo: si falla, la operación ya quedó registrada; se deja en bitácora.
        try {
            // PM: mismo SP que el envío de remesa PM (matriz cat_empresa_campos_riesgo_pm)
            await pool.query(esPM ? "call usp_califica_remesa_out_pm(?,?,?,?,?)" : "call usp_califica_remesa_out(?,?,?,?,?)",
                [k.cod_empresa, cte.cod_cliente, k.cod_transmisor, k.cod_corresponsal, folio]);
            await pool.query("call usp_guarda_movimiento_remesa_out(?,?,?,?,?,?,?)",
                [k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio, "Calificación de la operación AV", req.user.IdUser, req.user.IdEmpresa]);
        } catch (err) {
            console.error("operacionAV.confirmar calificación", folio, err);
        }
        return { code: "00" };
    },

    // true si una regla PLD dejó la operación retenida (remesas_out_bloqueadas con status 08 o 10, los mismos que
    // usp_validacion_reglasPLD_OUT_V2 toma como bloqueo vigente). Una operación retenida no se borra: se queda
    // con status 'F' y su bloqueo para que Cumplimiento la revise, y el cajero tiene que iniciar otra con folio nuevo.
    // Si se reintentara con el mismo folio, el SP de la regla regresa '02' y la operación pasaría.
    operacionRetenida: async function (req, folio) {
        if (!folio) return false;
        const k = module.exports.llaves(req);
        const r = await pool.query(
            "select 1 from remesas_out_bloqueadas where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? " +
            " and status_bloqueo in ('08', '10') limit 1", [k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio]);
        return r.length > 0;
    },

    // Datos completos de una operación registrada, para el comprobante y la consulta.
    obtener: async function (cod_empresa, folio) {
        const r = await pool.query(
            "select a.folio, date_format(a.fecha_registro, '%d/%m/%Y') as fecha_registro, date_format(a.fec_status, '%d/%m/%Y %H:%i') as fecha_confirmacion, a.status, " +
            " a.divisa, a.monto, a.iva, a.importe_total, a.tc, a.pago_tercero, a.veh_marca, a.veh_modelo, a.veh_anio, a.veh_vin, a.veh_repuve, a.veh_placas, " +
            // DB-0018: fr. VIII
            " act.fraccion, tveh.clave as tipo_vehiculo_clave, tveh.descripcion as tipo_vehiculo, a.veh_num_serie, a.veh_bandera, pban.pais as bandera, " +
            " a.veh_matricula, a.veh_sin_placas_repuve, " +
            " a.tiene_bc, a.total_fig_juridicas, " +
            " trim(concat(ifnull(a.rep_nombre, ''), ' ', ifnull(a.rep_apaterno, ''), ' ', ifnull(a.rep_amaterno, ''))) as rep_nombre, " +
            " date_format(a.rep_fec_nacimiento, '%d/%m/%Y') as rep_fec_nacimiento, a.rep_rfc, a.rep_curp, a.rep_resultado_listas, " +
            " act.descripcion as actividad, tipo.clave as tipo_operacion_clave, tipo.descripcion as tipo_operacion, ins.descripcion as instrumento, " +
            " fp.descripcion as forma_pago, edo.descripcion as estado_vehiculo, niv.descripcion as nivel_blindaje, " +
            // DB-0008: el cliente es PF (clientes) o PM (pm_datos_generales) según tipo_persona
            " a.cod_cliente, a.tipo_persona, " +
            " case when a.tipo_persona = 'PM' then ifnull(nullif(p.razon_social, ''), p.nombre_comercial) " +
            "      else trim(concat(c.nombre_cliente, ' ', c.apaterno_cliente, ' ', ifnull(c.amaterno_cliente, ''))) end as cliente, " +
            " case when a.tipo_persona = 'PM' then p.rfc else c.rfc end as rfc, c.curp, " +
            " a.cta_origen_num, bco.banco as cta_origen_banco, a.cta_origen_divisa, pcta.pais as cta_origen_pais, " +
            " e.nombre as empresa, u.usuario as usuario, s.nombre as sucursal " +
            "from av_operacion a " +
            "inner join cat_actividades_vulnerables act on (act.id_actividades_vulnerable = a.actividad_id) " +
            "inner join cat_av_catalogo_item tipo on (tipo.id = a.tipo_operacion_item_id) " +
            "inner join cat_av_catalogo_item ins on (ins.id = a.instrumento_item_id) " +
            "inner join cat_av_catalogo_item fp on (fp.id = a.forma_pago_item_id) " +
            "left join cat_av_catalogo_item edo on (edo.id = a.veh_estado_item_id) " +
            "left join cat_av_catalogo_item niv on (niv.id = a.nivel_blindaje_item_id) " +
            "left join cat_av_catalogo_item tveh on (tveh.id = a.veh_tipo_item_id) " +
            "left join (select cod_iso2, min(pais) as pais from cat_paises group by cod_iso2) pban on (pban.cod_iso2 = a.veh_bandera) " +
            "left join clientes c on (a.tipo_persona = 'PF' and c.cod_empresa = a.cod_empresa and c.cod_cliente = a.cod_cliente) " +
            "left join pm_datos_generales p on (a.tipo_persona = 'PM' and p.cod_empresa = a.cod_empresa and p.cod_pm = a.cod_cliente) " +
            "left join catalogo_bancos bco on (bco.cod_banco = a.cta_origen_banco) " +
            "left join cat_paises pcta on (pcta.cod_pais = a.cta_origen_pais) " +
            "left join empresas e on (e.idEmpresa = a.cod_empresa) " +
            "left join usuarios u on (u.cod_empresa = a.cod_empresa and u.cod_usuario = a.cod_empleado_creacion) " +
            "left join remesas_out r on (r.cod_empresa = a.cod_empresa and r.cve_cobro = a.folio and r.tipo_servicio = ?) " +
            "left join agentes_sucursales s on (s.cod_empresa = r.cod_empresa and s.cod_agente = r.cod_corresponsal and s.cod_sucursal = r.cod_sucursal_creacion) " +
            "where a.cod_empresa = ? and a.folio = ? and a.status in ('A','C') limit 1",
            [TIPO_SERVICIO_AV, cod_empresa, folio]);
        if (!r.length) return null;
        const operacion = r[0];
        // Mismo formato que datos.vehiculo de la captura, para el partial av-vehiculo-detalle. 2026-12-17 Osiris Quiroz
        operacion.vehiculo = {
            tipo: operacion.tipo_vehiculo ? { clave: operacion.tipo_vehiculo_clave, descripcion: operacion.tipo_vehiculo } : null,
            terrestre: !operacion.tipo_vehiculo_clave || operacion.tipo_vehiculo_clave === VEHICULO_TERRESTRE,
            marca: operacion.veh_marca, modelo: operacion.veh_modelo, anio: operacion.veh_anio, vin: operacion.veh_vin,
            repuve: operacion.veh_repuve, placas: operacion.veh_placas, sin_placas: operacion.veh_sin_placas_repuve == 1,
            num_serie: operacion.veh_num_serie, matricula: operacion.veh_matricula,
            bandera: operacion.veh_bandera ? { clave: operacion.veh_bandera, descripcion: operacion.bandera || operacion.veh_bandera } : null,
            estado: operacion.estado_vehiculo ? { descripcion: operacion.estado_vehiculo } : null,
            nivel: { descripcion: operacion.nivel_blindaje },
        };
        // DB-0005: beneficiarios controladores de la operación
        operacion.bcs = operacion.tiene_bc == 1 ? await pool.query(
            "select b.consecutivo, trim(concat(b.nombre, ' ', b.apaterno, ' ', ifnull(b.amaterno, ''))) as nombre, " +
            " date_format(b.fec_nacimiento, '%d/%m/%Y') as fec_nacimiento, i.identificacion, b.num_identificacion, b.rfc, b.curp, " +
            " n.pais as pais_nacimiento, case when nac.gentilicio = '' then nac.pais else nac.gentilicio end as nacionalidad, " +
            " b.domicilio, b.lada, b.telefono, b.telefono_clave_pais, ptel.clave_telefonica, b.email, b.resultado_listas " +
            "from av_operacion_bc b " +
            "left join cat_identificaciones i on (i.id_identificacion = b.tipo_identificacion) " +
            "left join cat_paises n on (n.cod_pais = b.pais_nacimiento) " +
            "left join cat_paises nac on (nac.cod_pais = b.nacionalidad) " +
            "left join cat_paises ptel on (ptel.cod_iso2 = b.telefono_clave_pais) " +
            "where b.cod_empresa = ? and b.folio = ? order by b.consecutivo",
            [cod_empresa, folio]) : [];
        operacion.bcs.forEach(b => { b.telefono_texto = telefonoPais.texto(b, b.clave_telefonica); });
        return operacion;
    },

    // Listado para la consulta de operaciones AV por rango de fechas de registro (aaaa-mm-dd).
    listar: async function (cod_empresa, desde, hasta, folio) {
        const params = [cod_empresa, desde, hasta];
        let filtroFolio = "";
        if (folio) { filtroFolio = " and a.folio = ?"; params.push(folio); }
        return pool.query(
            "select a.folio, date_format(a.fecha_registro, '%d/%m/%Y') as fecha_registro, a.status, a.divisa, a.importe_total, " +
            " tipo.clave as tipo_operacion_clave, ifnull(a.veh_vin, a.veh_num_serie) as veh_vin, a.tipo_persona, act.fraccion, " +
            " case when a.tipo_persona = 'PM' then ifnull(nullif(p.razon_social, ''), p.nombre_comercial) " +
            "      else trim(concat(c.nombre_cliente, ' ', c.apaterno_cliente, ' ', ifnull(c.amaterno_cliente, ''))) end as cliente " +
            "from av_operacion a " +
            "inner join cat_av_catalogo_item tipo on (tipo.id = a.tipo_operacion_item_id) " +
            "inner join cat_actividades_vulnerables act on (act.id_actividades_vulnerable = a.actividad_id) " +
            "left join clientes c on (a.tipo_persona = 'PF' and c.cod_empresa = a.cod_empresa and c.cod_cliente = a.cod_cliente) " +
            "left join pm_datos_generales p on (a.tipo_persona = 'PM' and p.cod_empresa = a.cod_empresa and p.cod_pm = a.cod_cliente) " +
            "where a.cod_empresa = ? and a.fecha_registro between ? and ? and a.status in ('A','C')" + filtroFolio +
            " order by a.fecha_registro desc, a.id desc limit 500",
            params);
    },
};
