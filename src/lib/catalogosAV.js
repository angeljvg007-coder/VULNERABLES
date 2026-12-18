/*
 * Catálogos de Actividades Vulnerables con vigencia (DB-0002 / DB-0003).
 *
 * Regla: el valor que aplica a una operación lo decide su FECHA DE REGISTRO (el día en que se genera el
 * folio, guardado en req.session.fecha_registro_av). Un valor está vigente en la fecha F si
 *   vigente_desde <= F AND (vigente_hasta IS NULL OR vigente_hasta >= F)
 * La operación guarda el id del valor (cat_av_catalogo_item.id), no la clave, porque una clave puede
 * cambiar de significado entre versiones.
 *
 * Los catálogos son pequeños y solo cambian en fechas conocidas: se guardan en memoria por
 * (catálogo, fecha, fracción) y la caché se vacía al cambiar el día o con limpiarCache() cuando
 * se edite un catálogo. No hay vistas, SPs ni funciones en la BD.
 *
 * Diseño: docs/actividades-vulnerables/plan-vigencias-catalogos.md
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-11-27
 */
const pool = require("../database");

const CATALOGOS = Object.freeze({
    TIPO_OPERACION: "TIPO_OPERACION",
    INSTRUMENTO: "INSTRUMENTO",
    FORMA_PAGO: "FORMA_PAGO",
    ESTADO_VEHICULO: "ESTADO_VEHICULO",
    NIVEL_BLINDAJE: "NIVEL_BLINDAJE",
    TIPO_INMUEBLE: "TIPO_INMUEBLE",
    PARTE_INMUEBLE: "PARTE_INMUEBLE",
    // DB-0010: datos de la persona moral (Anexo 9)
    NATURALEZA_JURIDICA: "NATURALEZA_JURIDICA",
    TIPO_PERSONA_MORAL: "TIPO_PERSONA_MORAL",
    // DB-0016: actividad del cliente según su tipo de persona (catálogos UIF del instructivo). 2026-12-16 Osiris Quiroz
    ACTIVIDAD_ECONOMICA_PF: "ACTIVIDAD_ECONOMICA_PF",
    GIRO_MERCANTIL_PM: "GIRO_MERCANTIL_PM",
    // DB-0017: fr. VIII, terrestre / marítimo / aéreo. 2026-12-17 Osiris Quiroz
    TIPO_VEHICULO: "TIPO_VEHICULO",
});

const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

let cache = new Map();
let diaCache = "";

// Fecha de hoy en la Ciudad de México (igual que el folio), formato AAAA-MM-DD.
function hoy() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(new Date());
}

function validaFecha(fecha) {
    if (!RE_FECHA.test(fecha || "")) {
        throw new Error("catalogosAV: fecha inválida, se espera AAAA-MM-DD: " + fecha);
    }
}

// DB-0016: PF actividad económica u ocupación; PM actividad económica o giro mercantil u objeto social.
function catalogoActividad(tipoPersona) {
    if (tipoPersona === "PF") return CATALOGOS.ACTIVIDAD_ECONOMICA_PF;
    if (tipoPersona === "PM") return CATALOGOS.GIRO_MERCANTIL_PM;
    throw new Error("catalogosAV: tipo de persona inválido: " + tipoPersona);
}

async function enCache(llave, consulta) {
    const dia = hoy();
    if (dia !== diaCache) {
        cache = new Map();
        diaCache = dia;
    }
    if (!cache.has(llave)) {
        // Se guarda la promesa para que dos peticiones simultáneas hagan una sola consulta.
        const p = consulta().catch(err => { cache.delete(llave); throw err; });
        cache.set(llave, p);
    }
    return cache.get(llave);
}

module.exports = {
    CATALOGOS,
    hoy,

    // Fecha de registro de la operación en curso (la fija GET /actividades-vulnerables/new).
    fechaRegistro: function (req) {
        return (req.session && req.session.fecha_registro_av) || hoy();
    },

    /*
     * Valores vigentes de un catálogo en una fecha.
     * fraccion: 'IX', 'VIII'... Devuelve los valores de esa fracción más los que aplican a todas
     * (clave_padre = ''). Sin fracción, solo los que aplican a todas.
     * Regresa [{ id, clave, descripcion, nombre_corto }] en el orden del catálogo.
     */
    vigentes: async function (catalogo, fecha, fraccion = "") {
        if (!CATALOGOS[catalogo]) throw new Error("catalogosAV: catálogo desconocido: " + catalogo);
        validaFecha(fecha);
        return enCache([catalogo, fecha, fraccion].join("|"), () => pool.query(
            "select id, clave, descripcion, nombre_corto from cat_av_catalogo_item " +
            "where catalogo = ? and status = 1 and clave_padre in ('', ?) " +
            "and vigente_desde <= ? and (vigente_hasta is null or vigente_hasta >= ?) " +
            "order by orden, id",
            [catalogo, fraccion, fecha, fecha]));
    },

    // Actividades vulnerables vigentes en una fecha: [{ id, fraccion, descripcion }].
    actividadesVigentes: async function (fecha) {
        validaFecha(fecha);
        return enCache(["ACTIVIDADES", fecha].join("|"), () => pool.query(
            "select id_actividades_vulnerable as id, fraccion, descripcion from cat_actividades_vulnerables " +
            "where status = '1' and vigente_desde <= ? and (vigente_hasta is null or vigente_hasta >= ?) " +
            "order by id_actividades_vulnerable",
            [fecha, fecha]));
    },

    /*
     * Validación al guardar: regresa el valor si el id existe y está vigente en la fecha (y fracción);
     * si no, regresa null. Evita que se mande desde el navegador un valor vencido o de otro catálogo.
     */
    valorVigente: async function (catalogo, id, fecha, fraccion = "") {
        const lista = await module.exports.vigentes(catalogo, fecha, fraccion);
        return lista.find(v => String(v.id) === String(id)) || null;
    },

    /*
     * DB-0016. Actividad económica (PF) o giro mercantil (PM) vigentes en la fecha, para los combos:
     * [{ id: clave, descripcion }] ordenados por descripción. A diferencia de los demás catálogos AV, el valor que se
     * guarda es la CLAVE de 7 dígitos (remesas_out.actividadEconomica, clientes.actividadEconomica,
     * pm_datos_generales.cod_actividad), porque esas columnas son de remesas y la calificación de riesgo la busca ahí.
     */
    actividadesPorPersona: async function (tipoPersona, fecha) {
        const lista = await module.exports.vigentes(catalogoActividad(tipoPersona), fecha);
        return lista.map(v => ({ id: v.clave, descripcion: v.descripcion }))
            .sort((x, y) => x.descripcion.localeCompare(y.descripcion, "es"));
    },

    // DB-0016. Valor del catálogo de actividad del tipo de persona con esa clave, vigente en la fecha; si no, null.
    actividadPorClave: async function (tipoPersona, clave, fecha) {
        if (!clave) return null;
        const lista = await module.exports.vigentes(catalogoActividad(tipoPersona), fecha);
        return lista.find(v => v.clave === String(clave).trim()) || null;
    },

    // 2026-12-17 Osiris Quiroz: true si la empresa tiene acceso a Actividades Vulnerables (opción 74 del menú).
    empresaTieneAV: async function (codEmpresa) {
        const r = await pool.query(
            "select 1 from empresa_modulos_servicios where cod_empresa = ? and id_opcion = '74' and acceso = 1 limit 1",
            [codEmpresa]);
        return r.length > 0;
    },

    /*
     * 2026-12-17 Osiris Quiroz: combo "Actividad Mercantil" de los datos generales de la PM (Mantenimiento PM y
     * Riesgos > Calif. de riesgos x cliente PM). Empresa con AV: giros UIF vigentes (GIRO_MERCANTIL_PM); sin AV:
     * catálogo de remesas (ambito GEN). Si la PM tiene guardada una clave que no está en la lista, se agrega al
     * inicio marcada, para que se vea qué tiene; al guardar, validaActividadPM pide elegir un giro válido.
     * Regresa [{ id: clave, descripcion }].
     */
    actividadesPMEmpresa: async function (codEmpresa, claveActual) {
        let lista;
        if (await module.exports.empresaTieneAV(codEmpresa)) {
            lista = await module.exports.actividadesPorPersona("PM", hoy());
        } else {
            lista = await pool.query(
                "select cod_actividad as id, descripcion from cat_actividad_economica where status = 1 and ambito = 'GEN'");
        }
        const clave = String(claveActual || "").trim();
        if (clave && !lista.some(v => String(v.id) === clave)) {
            const r = await pool.query("select descripcion from cat_actividad_economica where cod_actividad = ?", [clave]);
            const desc = r.length ? r[0].descripcion : "CLAVE " + clave;
            lista = [{ id: clave, descripcion: desc + " (no es del catálogo vigente: elige otra)" }, ...lista];
        }
        return lista;
    },

    // 2026-12-17 Osiris Quiroz: en empresa con AV, la actividad de la PM debe ser un giro UIF vigente. "" si es válida.
    validaActividadPM: async function (codEmpresa, clave) {
        if (!clave) return "";
        if (!(await module.exports.empresaTieneAV(codEmpresa))) return "";
        return (await module.exports.actividadPorClave("PM", clave, hoy()))
            ? "" : "- La actividad mercantil (giro) no está en el catálogo de giro mercantil vigente";
    },

    actividadVigente: async function (id, fecha) {
        const lista = await module.exports.actividadesVigentes(fecha);
        return lista.find(a => String(a.id) === String(id)) || null;
    },

    /*
     * DB-0019 (decisión N8): actividades vigentes en la fecha que la empresa tiene asignadas en av_empresa_actividad.
     * Sin caché: la asignación se cambia por script y debe verse en la siguiente operación. 2026-12-17 Osiris Quiroz
     * Regresa [{ id, fraccion, descripcion }].
     */
    actividadesEmpresa: async function (codEmpresa, fecha) {
        const vigentes = await module.exports.actividadesVigentes(fecha);
        const asignadas = await pool.query(
            "select actividad_id from av_empresa_actividad where cod_empresa = ? and status = 1", [codEmpresa]);
        const ids = new Set(asignadas.map(a => String(a.actividad_id)));
        return vigentes.filter(a => ids.has(String(a.id)));
    },

    // DB-0019: la actividad si está vigente en la fecha y asignada a la empresa; si no, null.
    actividadEmpresa: async function (codEmpresa, id, fecha) {
        const lista = await module.exports.actividadesEmpresa(codEmpresa, fecha);
        return lista.find(a => String(a.id) === String(id)) || null;
    },

    // Llamar cuando la pantalla de administración agregue o cierre un valor de catálogo.
    limpiarCache: function () {
        cache = new Map();
    },
};
