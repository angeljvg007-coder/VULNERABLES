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
 */
const pool = require("../database");
const catalogosAV = require("./catalogosAV");

const TIPO_SERVICIO_AV = "AV";
const FRACCION_BLINDAJE = "IX";
const DIVISAS_PERMITIDAS = ["MXN", "USD"]; // N3: solo hay tipo de cambio dólar → peso (tc_empresa)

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

module.exports = {
    TIPO_SERVICIO_AV,
    FRACCION_BLINDAJE,
    DIVISAS_PERMITIDAS,
    fechaBase,

    /*
     * Paso 1. Valida la actividad y la liquidación contra los catálogos vigentes en la fecha de registro
     * y calcula la cotización. Regresa { errores: [], operacion }.
     */
    validarOperacion: async function (req, body) {
        const errores = [];
        const fecha = catalogosAV.fechaRegistro(req);
        const C = catalogosAV.CATALOGOS;

        const actividad = await catalogosAV.actividadVigente(body.cboActividad, fecha);
        if (!actividad) errores.push("Selecciona una actividad vulnerable vigente.");
        else if (actividad.fraccion !== FRACCION_BLINDAJE) errores.push("Por ahora solo se registra la actividad de blindaje (fracción IX).");

        const tipoOp = await catalogosAV.valorVigente(C.TIPO_OPERACION, body.cboTipoOperacion, fecha, FRACCION_BLINDAJE);
        if (!tipoOp) errores.push("Selecciona el tipo de operación.");
        else if (tipoOp.clave !== "901") errores.push("Por ahora solo se registra el blindaje de vehículos terrestres (901).");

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
                tipo_operacion: { id: tipoOp.id, clave: tipoOp.clave, descripcion: tipoOp.descripcion },
                instrumento: { id: instrumento.id, descripcion: instrumento.descripcion },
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
        const tipoDom = body.optTipoDom === "I" ? "I" : "N";
        const cliente = {
            pais_nacimiento: may(body.cboPaisNacimiento, 3),
            nacionalidad: may(body.cboNacionalidad, 3),
            genero: may(body.cboGenero, 1),
            rfc: may(body.txtRFC, 13),
            curp: may(body.txtCURP, 18),
            tipo_domicilio: tipoDom,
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
            lada: txt(body.txtLada, 3),
            telefono: txt(body.txtTelefono, 8),
            email: txt(body.txtEmail, 100),
            actividad_economica: txt(body.cboActividad, 7),
            origen_recursos: txt(body.cboOrigen, 10),
        };
        if (!cliente.pais_nacimiento) errores.push("Selecciona el país de nacimiento.");
        if (!cliente.nacionalidad) errores.push("Selecciona la nacionalidad.");
        if (!cliente.genero) errores.push("Selecciona el género.");
        if (!RE_RFC_PF.test(cliente.rfc)) errores.push("El RFC debe tener 13 posiciones con formato válido.");
        if (!RE_CURP.test(cliente.curp)) errores.push("La CURP debe tener 18 posiciones con formato válido.");
        if (!cliente.calle || !cliente.no_ext) errores.push("Captura la calle y el número exterior del domicilio.");
        if (tipoDom === "N" && (!cliente.cp || !cliente.cod_estado || !cliente.cod_municipio || !cliente.cod_asentamiento)) {
            errores.push("Captura el código postal y selecciona la colonia del domicilio.");
        }
        if (tipoDom === "I" && (!cliente.estado || !cliente.ciudad)) errores.push("Captura el estado y la ciudad del domicilio en el extranjero.");
        if (!/^\d{2,3}$/.test(cliente.lada) || !/^\d+$/.test(cliente.telefono) || (cliente.lada + cliente.telefono).length !== 10) {
            errores.push("La lada (2 o 3 dígitos) y el teléfono deben sumar 10 dígitos.");
        }
        if (!RE_EMAIL.test(cliente.email)) errores.push("Captura un email válido.");
        if (!cliente.actividad_economica) errores.push("Selecciona la actividad económica.");
        if (!cliente.origen_recursos) errores.push("Selecciona el origen de los recursos.");

        if (cliente.actividad_economica) {
            const r = await pool.query("select b.descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and a.cod_actividad = ?", [req.user.IdEmpresaCliente, cliente.actividad_economica]);
            if (!r.length) errores.push("La actividad económica no es válida.");
            else cliente.actividad_economica_desc = r[0].descripcion;
        }
        if (cliente.origen_recursos) {
            const r = await pool.query("select descripcion from vw_origen_recursos_empresa where id_empresa = ? and id = ? and status = 1 and tipo_producto = 'PE'", [req.user.IdEmpresaCliente, cliente.origen_recursos]);
            if (!r.length) errores.push("El origen de los recursos no es válido.");
            else cliente.origen_recursos_desc = r[0].descripcion;
        }

        // Beneficiario controlador (decisión D3: dentro de la operación)
        const tieneBC = body.optBC === "1";
        let bc = null;
        if (body.optBC !== "1" && body.optBC !== "0") errores.push("Indica si existe otro beneficiario controlador.");
        if (tieneBC) {
            bc = {
                tipo_identificacion: txt(body.cboBCIdentificacion, 5),
                num_identificacion: may(body.txtBCNumId, 45),
                anio_vencimiento: txt(body.txtBCAnioVenc, 4),
                nombre: may(body.txtBCNombre, 50),
                apaterno: may(body.txtBCApaterno, 50),
                amaterno: may(body.txtBCAmaterno, 50),
                fec_nacimiento: fechaBase(body.txtBCFechaNac),
                fec_nacimiento_dmy: txt(body.txtBCFechaNac, 10),
                rfc: may(body.txtBCRFC, 13),
                curp: may(body.txtBCCURP, 18),
                domicilio: may(body.txtBCDomicilio, 300),
                lada: txt(body.txtBCLada, 3),
                telefono: txt(body.txtBCTelefono, 8),
                email: txt(body.txtBCEmail, 100),
            };
            if (!bc.tipo_identificacion || !bc.num_identificacion) errores.push("Beneficiario controlador: captura el tipo y número de identificación.");
            if (!/^\d{4}$/.test(bc.anio_vencimiento)) errores.push("Beneficiario controlador: captura el año de vencimiento de la identificación.");
            if (!bc.nombre || !bc.apaterno) errores.push("Beneficiario controlador: captura el nombre y el apellido paterno.");
            if (!bc.fec_nacimiento) errores.push("Beneficiario controlador: captura la fecha de nacimiento (dd/mm/aaaa).");
            if (!RE_RFC_PF.test(bc.rfc)) errores.push("Beneficiario controlador: el RFC debe tener 13 posiciones con formato válido.");
            if (!RE_CURP.test(bc.curp)) errores.push("Beneficiario controlador: la CURP debe tener 18 posiciones con formato válido.");
            if (!bc.domicilio) errores.push("Beneficiario controlador: captura el domicilio.");
            if (!/^\d{2,3}$/.test(bc.lada) || !/^\d+$/.test(bc.telefono) || (bc.lada + bc.telefono).length !== 10) {
                errores.push("Beneficiario controlador: la lada y el teléfono deben sumar 10 dígitos.");
            }
            if (!RE_EMAIL.test(bc.email)) errores.push("Beneficiario controlador: captura un email válido.");
            if (bc.tipo_identificacion) {
                const r = await pool.query("select b.identificacion from identificaciones_empresa a inner join cat_identificaciones b on (b.id_identificacion = a.id_identificacion) where a.cod_empresa = ? and a.id_identificacion = ? and a.status = 1 and b.status = 1", [req.user.IdEmpresaCliente, bc.tipo_identificacion]);
                if (!r.length) errores.push("Beneficiario controlador: el tipo de identificación no es válido.");
                else bc.tipo_identificacion_desc = r[0].identificacion;
            }
        }

        // Vehículo (tipo de operación 901). D4: REPUVE y placas opcionales si el vehículo es nuevo.
        const estado = await catalogosAV.valorVigente(C.ESTADO_VEHICULO, body.cboEstadoVehiculo, fecha);
        const nivel = await catalogosAV.valorVigente(C.NIVEL_BLINDAJE, body.cboNivelBlindaje, fecha, FRACCION_BLINDAJE);
        const anioMax = new Date().getFullYear() + 1;
        const vehiculo = {
            marca: may(body.txtMarca, 60),
            modelo: may(body.txtModelo, 60),
            anio: txt(body.txtAnio, 4),
            vin: may(body.txtVIN, 17),
            repuve: may(body.txtRepuve, 20),
            placas: may(body.txtPlacas, 15),
            estado: estado ? { id: estado.id, descripcion: estado.descripcion, clave: estado.clave } : null,
            nivel: nivel ? { id: nivel.id, descripcion: nivel.descripcion } : null,
        };
        if (!vehiculo.marca || !vehiculo.modelo) errores.push("Vehículo: captura la marca y el modelo.");
        if (!/^\d{4}$/.test(vehiculo.anio) || Number(vehiculo.anio) < 1950 || Number(vehiculo.anio) > anioMax) {
            errores.push("Vehículo: captura un año válido (1950 a " + anioMax + ").");
        }
        if (!RE_VIN.test(vehiculo.vin)) errores.push("Vehículo: el VIN debe tener 17 caracteres, sin las letras I, O ni Q.");
        if (!estado) errores.push("Vehículo: selecciona el estado del vehículo.");
        if (!nivel) errores.push("Vehículo: selecciona el nivel de blindaje.");
        const esNuevo = estado && estado.clave === "1";
        if (!esNuevo && (!vehiculo.repuve || !vehiculo.placas)) errores.push("Vehículo usado: captura el número de REPUVE y las placas.");

        return { errores, datos: { cliente, tiene_bc: tieneBC ? 1 : 0, bc, vehiculo } };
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
            await conn.query("delete from av_operacion where cod_empresa = ? and folio = ? and status = 'F'", [k.cod_empresa, folio]);
            await conn.query("delete from remesas_out where cod_empresa = ? and cve_cobro = ? and status = 'F' and cod_empleado_creacion = ?", [k.cod_empresa, folio, req.user.IdUser]);

            const tcEmpresa = (await tipoCambioEmpresa(k.cod_empresa)) || 1;
            await conn.query(
                "insert into remesas_out (cod_empresa, cod_transmisor, cod_corresponsal, cve_cobro, fec_envio, pais_origen, divisa_origen, importe_origen, tc, " +
                " pais_destino, divisa_destino, importe_destino, cod_sucursal, status, status_confirmacion, nombre_remitente, apaterno_remitente, amaterno_remitente, " +
                " fec_nac_remitente, tipoId_remitente, num_id_remitente, anio_vigencia_remitente, cod_pais_emision, cod_remitenteAsociado, nombre_beneficiario, " +
                " fec_insert, cod_empleado_creacion, calificacion, cod_sucursal_creacion, comision, iva_comision, fec_status, importe_cobrado, tipo_persona_beneficiario, " +
                " tipo_servicio, tc_aplicado, importe_dls_aplicado, cod_empresa_creacion) " +
                "values (?, ?, ?, ?, fn_getdate(), 'MEX', ?, ?, ?, 'MEX', ?, ?, ?, 'F', '20', ?, ?, ?, ?, ?, ?, ?, ?, ?, '', fn_getdate(), ?, 0, ?, 0, ?, fn_getdate(), ?, 'F', ?, ?, ?, ?)",
                [k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio,
                 op.divisa, op.monto, op.tc, op.divisa, op.monto, k.cod_sucursal,
                 cte.nombre_cliente, cte.apaterno_cliente, cte.amaterno_cliente || "",
                 ident.FechaNacimientoC || null, ident.identificacion || null, ident.NumeroIdentificacion || "", ident.AnioExpiracionC || null, ident.paisEmision || null,
                 cte.cod_cliente, req.user.IdUser, k.cod_sucursal || null, op.iva, op.importe_total,
                 TIPO_SERVICIO_AV, tcEmpresa, redondea(op.monto_mxn / tcEmpresa), k.cod_empresa]);
            await conn.query(
                "insert into av_operacion (cod_empresa, folio, fecha_registro, cod_cliente, status, actividad_id, tipo_operacion_item_id, instrumento_item_id, " +
                " forma_pago_item_id, divisa, monto, iva, importe_total, tc, pago_tercero, cod_empleado_creacion, cod_sucursal_creacion) " +
                "values (?, ?, ?, ?, 'F', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [k.cod_empresa, folio, op.fecha_registro, cte.cod_cliente, op.actividad.id, op.tipo_operacion.id, op.instrumento.id,
                 op.forma_pago.id, op.divisa, op.monto, op.iva, op.importe_total, op.tc, op.pago_tercero, req.user.IdUser, k.cod_sucursal || null]);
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
     * Confirma la operación: actualiza el cliente, completa remesas_out (status 'R') y av_operacion (status 'A').
     * Después registra el movimiento y califica el riesgo (usp_califica_remesa_out maneja su propia lógica).
     */
    confirmar: async function (req, folio, op, cte, ident, datos) {
        const k = module.exports.llaves(req);
        const c = datos.cliente, v = datos.vehiculo, bc = datos.bc || {};
        const domicilio = [c.calle, c.no_ext, c.no_int, c.asentamiento, c.ciudad].filter(x => x).join(" ");
        const conn = await pool.promise().getConnection();
        try {
            await conn.beginTransaction();
            const [pre] = await conn.query(
                "select 1 from av_operacion a inner join remesas_out r on (r.cod_empresa = a.cod_empresa and r.cve_cobro = a.folio and r.cod_transmisor = ? and r.cod_corresponsal = ?) " +
                "where a.cod_empresa = ? and a.folio = ? and a.status = 'F' and r.status = 'F' and r.cod_empleado_creacion = ? for update",
                [k.cod_transmisor, k.cod_corresponsal, k.cod_empresa, folio, req.user.IdUser]);
            if (!pre.length) {
                await conn.rollback();
                return { code: "99", message: "La operación ya no está disponible para confirmar, inicia una nueva operación." };
            }
            await conn.query("call usp_actualizaCliente(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                [k.cod_empresa, cte.cod_cliente, c.lada, c.telefono, c.tipo_domicilio, c.pais, c.cod_estado, c.cod_municipio, c.cod_asentamiento,
                 c.ciudad, c.cp, c.estado, c.municipio, c.asentamiento, c.calle, c.no_ext, c.no_int, c.nacionalidad, c.pais_nacimiento, 0,
                 c.actividad_economica, c.genero]);
            await conn.query("update clientes set email = ?, rfc = ?, curp = ? where cod_empresa = ? and cod_cliente = ?",
                [c.email, c.rfc, c.curp, k.cod_empresa, cte.cod_cliente]);
            await conn.query(
                "update remesas_out set status = 'R', fec_status = fn_getdate(), pais_domicilio_remitente = ?, estado_domicilio_remitente = ?, " +
                " municipio_domicilio_remitente = ?, cp_remitente = ?, domicilio_remitente = ?, telefono_remitente = ?, nacionalidad_remitente = ?, " +
                " pais_nacimiento_remitente = ?, actividadEconomica = ?, origen_recursos = ? " +
                "where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? and status = 'F'",
                [c.pais, c.tipo_domicilio === "N" ? c.cod_estado : c.estado, c.tipo_domicilio === "N" ? c.cod_municipio : c.municipio, c.cp, domicilio.substring(0, 300),
                 c.lada + c.telefono, c.nacionalidad, c.pais_nacimiento, c.actividad_economica, c.origen_recursos,
                 k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio]);
            await conn.query(
                "update av_operacion set status = 'A', fec_status = fn_getdate(), veh_marca = ?, veh_modelo = ?, veh_anio = ?, veh_vin = ?, veh_repuve = ?, veh_placas = ?, " +
                " veh_estado_item_id = ?, nivel_blindaje_item_id = ?, tiene_bc = ?, bc_tipo_identificacion = ?, bc_num_identificacion = ?, bc_anio_vencimiento = ?, " +
                " bc_nombre = ?, bc_apaterno = ?, bc_amaterno = ?, bc_fec_nacimiento = ?, bc_rfc = ?, bc_curp = ?, bc_domicilio = ?, bc_lada = ?, bc_telefono = ?, " +
                " bc_email = ?, bc_resultado_listas = ? " +
                "where cod_empresa = ? and folio = ? and status = 'F'",
                [v.marca, v.modelo, v.anio, v.vin, v.repuve || null, v.placas || null, v.estado.id, v.nivel.id, datos.tiene_bc,
                 bc.tipo_identificacion || null, bc.num_identificacion || null, bc.anio_vencimiento || null, bc.nombre || null, bc.apaterno || null,
                 bc.amaterno || null, bc.fec_nacimiento || null, bc.rfc || null, bc.curp || null, bc.domicilio || null, bc.lada || null,
                 bc.telefono || null, bc.email || null, bc.resultado_listas || null, k.cod_empresa, folio]);
            await conn.query("call usp_guarda_movimiento_remesa_out(?,?,?,?,?,?,?)",
                [k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio, "Registro de operación AV (blindaje)", req.user.IdUser, req.user.IdEmpresa]);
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
            await pool.query("call usp_califica_remesa_out(?,?,?,?,?)", [k.cod_empresa, cte.cod_cliente, k.cod_transmisor, k.cod_corresponsal, folio]);
            await pool.query("call usp_guarda_movimiento_remesa_out(?,?,?,?,?,?,?)",
                [k.cod_empresa, k.cod_transmisor, k.cod_corresponsal, folio, "Calificación de la operación AV", req.user.IdUser, req.user.IdEmpresa]);
        } catch (err) {
            console.error("operacionAV.confirmar calificación", folio, err);
        }
        return { code: "00" };
    },

    // Quita la preoperación propia (status 'F') al cancelar.
    cancelarPreoperacion: async function (req, folio) {
        if (!folio) return;
        const k = module.exports.llaves(req);
        await pool.query("delete from av_operacion where cod_empresa = ? and folio = ? and status = 'F' and cod_empleado_creacion = ?", [k.cod_empresa, folio, req.user.IdUser]);
        await pool.query("delete from remesas_out where cod_empresa = ? and cve_cobro = ? and status = 'F' and cod_empleado_creacion = ? and tipo_servicio = ?", [k.cod_empresa, folio, req.user.IdUser, TIPO_SERVICIO_AV]);
    },

    // Datos completos de una operación registrada, para el comprobante y la consulta.
    obtener: async function (cod_empresa, folio) {
        const r = await pool.query(
            "select a.folio, date_format(a.fecha_registro, '%d/%m/%Y') as fecha_registro, date_format(a.fec_status, '%d/%m/%Y %H:%i') as fecha_confirmacion, a.status, " +
            " a.divisa, a.monto, a.iva, a.importe_total, a.tc, a.pago_tercero, a.veh_marca, a.veh_modelo, a.veh_anio, a.veh_vin, a.veh_repuve, a.veh_placas, " +
            " a.tiene_bc, a.bc_nombre, a.bc_apaterno, a.bc_amaterno, a.bc_rfc, a.bc_curp, " +
            " act.descripcion as actividad, tipo.clave as tipo_operacion_clave, tipo.descripcion as tipo_operacion, ins.descripcion as instrumento, " +
            " fp.descripcion as forma_pago, edo.descripcion as estado_vehiculo, niv.descripcion as nivel_blindaje, " +
            " c.cod_cliente, trim(concat(c.nombre_cliente, ' ', c.apaterno_cliente, ' ', ifnull(c.amaterno_cliente, ''))) as cliente, c.rfc, c.curp, " +
            " e.nombre as empresa, u.usuario as usuario, s.nombre as sucursal " +
            "from av_operacion a " +
            "inner join cat_actividades_vulnerables act on (act.id_actividades_vulnerable = a.actividad_id) " +
            "inner join cat_av_catalogo_item tipo on (tipo.id = a.tipo_operacion_item_id) " +
            "inner join cat_av_catalogo_item ins on (ins.id = a.instrumento_item_id) " +
            "inner join cat_av_catalogo_item fp on (fp.id = a.forma_pago_item_id) " +
            "left join cat_av_catalogo_item edo on (edo.id = a.veh_estado_item_id) " +
            "left join cat_av_catalogo_item niv on (niv.id = a.nivel_blindaje_item_id) " +
            "inner join clientes c on (c.cod_empresa = a.cod_empresa and c.cod_cliente = a.cod_cliente) " +
            "left join empresas e on (e.idEmpresa = a.cod_empresa) " +
            "left join usuarios u on (u.cod_empresa = a.cod_empresa and u.cod_usuario = a.cod_empleado_creacion) " +
            "left join remesas_out r on (r.cod_empresa = a.cod_empresa and r.cve_cobro = a.folio and r.tipo_servicio = ?) " +
            "left join agentes_sucursales s on (s.cod_empresa = r.cod_empresa and s.cod_agente = r.cod_corresponsal and s.cod_sucursal = r.cod_sucursal_creacion) " +
            "where a.cod_empresa = ? and a.folio = ? and a.status in ('A','C') limit 1",
            [TIPO_SERVICIO_AV, cod_empresa, folio]);
        return r.length ? r[0] : null;
    },

    // Listado para la consulta de operaciones AV por rango de fechas de registro (aaaa-mm-dd).
    listar: async function (cod_empresa, desde, hasta, folio) {
        const params = [cod_empresa, desde, hasta];
        let filtroFolio = "";
        if (folio) { filtroFolio = " and a.folio = ?"; params.push(folio); }
        return pool.query(
            "select a.folio, date_format(a.fecha_registro, '%d/%m/%Y') as fecha_registro, a.status, a.divisa, a.importe_total, " +
            " tipo.clave as tipo_operacion_clave, a.veh_vin, trim(concat(c.nombre_cliente, ' ', c.apaterno_cliente, ' ', ifnull(c.amaterno_cliente, ''))) as cliente " +
            "from av_operacion a " +
            "inner join cat_av_catalogo_item tipo on (tipo.id = a.tipo_operacion_item_id) " +
            "inner join clientes c on (c.cod_empresa = a.cod_empresa and c.cod_cliente = a.cod_cliente) " +
            "where a.cod_empresa = ? and a.fecha_registro between ? and ? and a.status in ('A','C')" + filtroFolio +
            " order by a.fecha_registro desc, a.id desc limit 500",
            params);
    },
};
