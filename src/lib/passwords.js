// Passwords de usuarios: hash bcrypt, verificación y generación (DB-0015).
// La BD solo guarda el hash (usuarios.password_usuario, pm_usuarios_prospecto.pwd); nunca el password en claro.
// Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-16
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const COSTO = 11;                                   // ~150 ms por hash en el Droplet (1 vCPU)
const MIN_LARGO = 8;
const MAX_BYTES = 72;                               // bcrypt ignora lo que pase de 72 bytes
const RE_HASH = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
const ALFABETO = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O, 1/l/I
// Hash de un valor que nadie conoce: si el usuario no existe se compara contra él para tardar lo mismo
const HASH_FICTICIO = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), COSTO);

function esHash(valor) {
    return typeof valor === "string" && RE_HASH.test(valor);
}

async function cifrar(pwd) {
    return bcrypt.hash(String(pwd), COSTO);
}

// true solo si hash es un bcrypt válido y coincide. Un valor guardado en claro nunca valida.
async function verificar(pwd, hash) {
    if (!esHash(hash)) {
        await bcrypt.compare(String(pwd || ""), HASH_FICTICIO);
        return false;
    }
    return bcrypt.compare(String(pwd || ""), hash);
}

// Regresa "" si el password nuevo es aceptable, o el motivo para mostrarlo al usuario.
function validarNuevo(pwd) {
    const p = String(pwd || "");
    if (p.length < MIN_LARGO) return "El password debe tener al menos " + MIN_LARGO + " caracteres";
    if (Buffer.byteLength(p, "utf8") > MAX_BYTES) return "El password no puede pasar de " + MAX_BYTES + " caracteres";
    return "";
}

function generar(largo = 12) {
    let pwd = "";
    for (let i = 0; i < largo; i++) pwd += ALFABETO[crypto.randomInt(ALFABETO.length)];
    return pwd;
}

module.exports = { esHash, cifrar, verificar, validarNuevo, generar, MIN_LARGO, MAX_BYTES };
