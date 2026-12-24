/*
 * Teléfono con país: catálogo para el selector con bandera, validación y formato.
 *
 * Se guarda el país con 2 letras (telefono_clave_pais = cat_paises.cod_iso2) y el número nacional completo, con lada, en
 * `telefono`; `lada` queda vacía (decisión del 2026-12-24). Los registros anteriores traen la lada aparte y sin país: se
 * leen juntando lada + telefono (numeroCompleto).
 * La clave telefónica y las longitudes salen de cat_paises (DB-0020). La clave no identifica al país: +1 es de varios.
 *
 * Vista: partial telefono-pais.hbs. Navegador: public/js/funciones/telefono-pais.js (repite la validación).
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-24
 */
const pool = require("../database");

const PAIS_DEFAULT = "MX";
// El aviso del SAT acepta hasta 12 dígitos (y desde 10; cómo reportar los países con números más cortos es duda N18).
const MAX_DIGITOS = 12;
// Primeros de la lista; los demás, por nombre.
const SQL_PAISES = "select cod_iso2 as id, pais, clave_telefonica as clave, telefono_long_min as min, least(telefono_long_max, ?) as max " +
    "from cat_paises where clave_telefonica is not null ";

function digitos(v) {
    return String(v === undefined || v === null ? "" : v).replace(/\D/g, "");
}

function rango(p) {
    return p.min === p.max ? String(p.min) : "de " + p.min + " a " + p.max;
}

// "5512345678" -> "55 1234 5678"
function agrupa(numero, pais) {
    if (numero.length === 8) return numero.replace(/^(.{4})/, "$1 ");
    if (numero.length === 9) return numero.replace(/^(.{3})(.{3})/, "$1 $2 ");
    if (numero.length === 10) {
        return (!pais || pais === "MX") && /^(55|56|33|81)/.test(numero)
            ? numero.replace(/^(..)(.{4})/, "$1 $2 ") : numero.replace(/^(.{3})(.{3})/, "$1 $2 ");
    }
    return numero;
}

const telefonoPais = {
    PAIS_DEFAULT,

    // Países para el selector: { id, pais, clave, min, max }.
    paises: async function () {
        return await pool.query(SQL_PAISES + "order by field(cod_iso2, 'AR', 'US', 'MX') desc, pais", [MAX_DIGITOS]);
    },

    // Número con lada de un registro (nuevo: todo en telefono; anterior: lada + telefono).
    numeroCompleto: function (r) {
        return digitos(r && r.lada) + digitos(r && r.telefono);
    },

    // Para las pantallas de remesas, que siguen pidiendo la lada aparte: la separa de un número de México guardado completo.
    separaLada: function (r) {
        const lada = digitos(r && r.lada), telefono = digitos(r && r.telefono), pais = r && r.telefono_clave_pais;
        if (lada || telefono.length !== 10 || (pais && pais !== "MX")) return { lada, telefono };
        const n = /^(55|56|33|81)/.test(telefono) ? 2 : 3;
        return { lada: telefono.substring(0, n), telefono: telefono.substring(n) };
    },

    // Lee cboTelClavePais y txtTelefono (partial telefono-pais.hbs). Sin número no hay teléfono y el país queda vacío.
    lee: function (body) {
        const telefono = digitos(body && body.txtTelefono).substring(0, 15);
        const pais = String((body && body.cboTelClavePais) || "").trim().toUpperCase().substring(0, 2);
        return { telefono_clave_pais: telefono ? pais : "", lada: "", telefono };
    },

    /*
     * Valida lo que regresa lee() y le agrega telefono_texto ("+52 55 1234 5678"). Regresa el mensaje de error, o "".
     * opcional: se acepta sin número.
     */
    valida: async function (t, opcional) {
        t.telefono_texto = "";
        if (!t.telefono) return opcional ? "" : "captura el teléfono.";
        const r = t.telefono_clave_pais ? await pool.query(SQL_PAISES + "and cod_iso2 = ?", [MAX_DIGITOS, t.telefono_clave_pais]) : [];
        if (!r.length) return "selecciona el país del teléfono.";
        const p = r[0];
        if (t.telefono.length < p.min || t.telefono.length > p.max) {
            return "el teléfono de " + p.pais + " debe tener " + rango(p) + " dígitos, con lada (van " + t.telefono.length + ").";
        }
        t.telefono_texto = "+" + p.clave + " " + agrupa(t.telefono, p.id);
        return "";
    },

    // Texto de un teléfono ya guardado. clave: cat_paises.clave_telefonica; vacía en los registros anteriores.
    texto: function (r, clave) {
        const numero = telefonoPais.numeroCompleto(r);
        return numero ? (clave ? "+" + clave + " " : "") + agrupa(numero, r.telefono_clave_pais) : "";
    },
};

module.exports = telefonoPais;
