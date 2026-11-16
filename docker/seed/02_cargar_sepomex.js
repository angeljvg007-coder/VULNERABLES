#!/usr/bin/env node
// Llena las tablas de geografia SEPOMEX de la BD LOCAL desde el Excel oficial de Correos de Mexico
// (CPdescarga.xls: una hoja por estado + hoja "Nota"). No toca produccion.
//
// Estados, municipios y asentamientos se guardan como en produccion: MAYUSCULAS, sin acentos, conservando la Ñ.
//   cat_tipoasentamiento_spmx  <- c_tipo_asenta, d_tipo_asenta
//   cat_estados_spmx           <- c_estado, d_estado (cod_pais = 'MEX'; cod_iso/cod_iso_dos quedan NULL)
//   cat_municipios_spmx        <- c_estado, c_mnpio, D_mnpio
//   cat_asentamientos_spmx     <- c_estado, c_mnpio, id_asenta_cpcons, d_asenta, c_tipo_asenta, d_ciudad, d_codigo
//
// Uso (desde la raiz del repo):
//   node docker/seed/02_cargar_sepomex.js [ruta/CPdescarga.xls]
// Variables: SEPOMEX_XLS, OUT_SQL (default ../db/sepomex.sql), LOCAL_DB_ROOT_PWD, SOLO_SQL=1 (no carga).
// Es re-ejecutable: usa INSERT ... ON DUPLICATE KEY UPDATE.
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const XLSX = require("xlsx");

const raiz = path.resolve(__dirname, "../../..");
const xls = process.argv[2] || process.env.SEPOMEX_XLS || path.join(raiz, "SEPOMEX/CPdescargaxls/CPdescarga.xls");
const outSql = process.env.OUT_SQL || path.join(raiz, "db/sepomex.sql");
const LOTE = 1000;
const may = (v) => String(v).trim().toUpperCase()
  .replace(/Ñ/g, "\u0000").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0000/g, "Ñ");

const esc = (v) => (v === null || v === "" ? "NULL" : "'" + String(v).trim().replace(/\\/g, "\\\\").replace(/'/g, "''") + "'");

console.log("Leyendo", xls);
const wb = XLSX.readFile(xls);
const tipos = new Map(), estados = new Map(), municipios = new Map(), asentamientos = [];
for (const hoja of wb.SheetNames) {
  if (hoja === "Nota") continue;
  const filas = XLSX.utils.sheet_to_json(wb.Sheets[hoja], { raw: false, defval: "" });
  for (const r of filas) {
    tipos.set(r.c_tipo_asenta, r.d_tipo_asenta);
    estados.set(r.c_estado, may(r.d_estado));
    municipios.set(r.c_estado + "|" + r.c_mnpio, [r.c_estado, r.c_mnpio, may(r.D_mnpio)]);
    asentamientos.push([r.c_estado, r.c_mnpio, r.id_asenta_cpcons, may(r.d_asenta), r.c_tipo_asenta, r.d_ciudad, r.d_codigo]);
  }
  console.log(`  ${hoja}: ${filas.length}`);
}

function inserts(tabla, columnas, filas, actualizar) {
  const out = [];
  for (let i = 0; i < filas.length; i += LOTE) {
    const valores = filas.slice(i, i + LOTE).map((f) => "(" + f.map(esc).join(",") + ")").join(",\n");
    out.push(`INSERT INTO ${tabla} (${columnas.join(",")}) VALUES\n${valores}\n` +
      `ON DUPLICATE KEY UPDATE ${actualizar.map((c) => `${c}=VALUES(${c})`).join(",")};`);
  }
  return out.join("\n");
}

const sql = [
  "-- Generado por docker/seed/02_cargar_sepomex.js desde " + path.basename(xls),
  "SET NAMES utf8mb4;",
  "SET FOREIGN_KEY_CHECKS=0;", // cat_estados_spmx -> cat_paises('MEX') puede no estar cargado aun
  "START TRANSACTION;",
  inserts("cat_tipoasentamiento_spmx", ["cod_tipoAsentamiento", "tipoAsentamiento"], [...tipos], ["tipoAsentamiento"]),
  inserts("cat_estados_spmx", ["cod_estado", "cod_pais", "estado"], [...estados].map(([c, n]) => [c, "MEX", n]), ["estado"]),
  inserts("cat_municipios_spmx", ["cod_estado", "cod_municipio", "municipio"], [...municipios.values()], ["municipio"]),
  inserts("cat_asentamientos_spmx",
    ["cod_estado", "cod_municipio", "cod_asentamiento", "asentamiento", "cod_tipo_asentamiento", "ciudad", "cp"],
    asentamientos, ["asentamiento", "cod_tipo_asentamiento", "ciudad", "cp"]),
  "COMMIT;",
  "SET FOREIGN_KEY_CHECKS=1;",
  "",
].join("\n");

fs.mkdirSync(path.dirname(outSql), { recursive: true });
fs.writeFileSync(outSql, sql);
console.log(`SQL: ${outSql} (tipos ${tipos.size}, estados ${estados.size}, municipios ${municipios.size}, asentamientos ${asentamientos.length})`);
if (process.env.SOLO_SQL === "1") process.exit(0);

const conteo = "SELECT 'cat_tipoasentamiento_spmx' tabla, COUNT(*) filas FROM cat_tipoasentamiento_spmx " +
  "UNION ALL SELECT 'cat_estados_spmx', COUNT(*) FROM cat_estados_spmx " +
  "UNION ALL SELECT 'cat_municipios_spmx', COUNT(*) FROM cat_municipios_spmx " +
  "UNION ALL SELECT 'cat_asentamientos_spmx', COUNT(*) FROM cat_asentamientos_spmx;\n";
const r = spawnSync("docker",
  ["exec", "-i", "-e", "MYSQL_PWD=" + (process.env.LOCAL_DB_ROOT_PWD || "root_local_2026"), "compliance-mysql",
    "mysql", "-uroot", "--default-character-set=utf8mb4", "-t", "compliancedb"],
  { input: sql + conteo, env: { ...process.env, DOCKER_CONTEXT: "default" }, stdio: ["pipe", "inherit", "inherit"], maxBuffer: 1 << 30 });
process.exit(r.status ?? 1);
