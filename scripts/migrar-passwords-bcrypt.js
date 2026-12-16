#!/usr/bin/env node
// DB-0015 | Convierte a hash bcrypt los passwords que siguen en claro en usuarios y pm_usuarios_prospecto.
// Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
// Fecha: 2026-12-16
//
// Se corre una vez por ambiente, DESPUÉS de DB/0015_passwords_bcrypt.sql (las columnas deben medir 100) y con el código
// que valida con bcrypt. Usa la conexión de la App (.env de la raíz del proyecto). Es idempotente: lo que ya es hash
// no se toca. Nunca imprime passwords.
//
// Uso (desde la raíz del proyecto):
//   node scripts/migrar-passwords-bcrypt.js            # solo cuenta lo que falta (no cambia nada)
//   node scripts/migrar-passwords-bcrypt.js --aplicar  # convierte
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const pool = require("../src/database");
const passwords = require("../src/lib/passwords");

const APLICAR = process.argv.includes("--aplicar");

const TABLAS = [
    { tabla: "usuarios", columna: "password_usuario", llaves: ["cod_empresa", "cod_empleado", "cod_usuario"], etiqueta: "usuario" },
    { tabla: "pm_usuarios_prospecto", columna: "pwd", llaves: ["cod_empresa", "cod_pm", "usr"], etiqueta: "usr" },
];

async function largoColumna(tabla, columna) {
    const r = await pool.query(
        "SELECT CHARACTER_MAXIMUM_LENGTH AS largo FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
        [tabla, columna]);
    return r.length ? Number(r[0].largo) : 0;
}

async function migrar({ tabla, columna, llaves, etiqueta }) {
    const filas = await pool.query(`SELECT ${llaves.join(", ")}, ${columna} AS pwd FROM ${tabla}`);
    const pendientes = filas.filter(f => !passwords.esHash(f.pwd));
    const vacios = pendientes.filter(f => (f.pwd || "") === "");
    let convertidos = 0;
    if (APLICAR) {
        for (const f of pendientes) {
            if ((f.pwd || "") === "") continue;
            const hash = await passwords.cifrar(f.pwd);
            // Solo si el valor no cambió mientras tanto (BINARY: la collation ai_ci no distingue mayúsculas)
            const r = await pool.query(
                `UPDATE ${tabla} SET ${columna} = ? WHERE ${llaves.map(l => l + " = ?").join(" AND ")} AND BINARY ${columna} = BINARY ?`,
                [hash, ...llaves.map(l => f[l]), f.pwd]);
            convertidos += r.affectedRows;
        }
    }
    console.log(`${tabla}: ${filas.length} registros, ${filas.length - pendientes.length} ya cifrados, ` +
        `${pendientes.length - vacios.length} en claro` + (APLICAR ? `, ${convertidos} convertidos ahora` : ""));
    for (const f of vacios) {
        console.log(`  ATENCIÓN: ${f.cod_empresa} ${f[etiqueta]} no tiene password: no podrá entrar hasta que se le asigne uno`);
    }
    return pendientes.length - vacios.length - convertidos;
}

(async () => {
    let faltan = 0;
    try {
        for (const t of TABLAS) {
            const largo = await largoColumna(t.tabla, t.columna);
            if (largo < 60) {
                console.error(`${t.tabla}.${t.columna} mide ${largo}: aplica primero DB/0015_passwords_bcrypt.sql`);
                process.exitCode = 1;
                return;
            }
        }
        for (const t of TABLAS) faltan += await migrar(t);
        if (!APLICAR) console.log("Modo revisión: no se cambió nada. Para convertir: node scripts/migrar-passwords-bcrypt.js --aplicar");
        else console.log(faltan === 0 ? "Listo: todos los passwords están cifrados." : `Quedaron ${faltan} sin convertir; vuelve a correrlo.`);
        if (APLICAR && faltan !== 0) process.exitCode = 1;
    } catch (e) {
        console.error("Error:", e.message);
        process.exitCode = 1;
    } finally {
        pool.end();
    }
})();
