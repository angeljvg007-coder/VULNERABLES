#!/usr/bin/env bash
# Exporta de PRODUCCION (solo lectura) las empresas de pruebas -nombre o alias contiene PATRON- con todo su
# arbol: empresa, agentes, sucursales, empleados, usuarios y la configuracion que necesitan para entrar y ver
# el menu. Se carga despues en la BD local con 15_cargar_empresas_pruebas_local.sh.
#
# Produccion solo se LEE: SELECT de consulta y mysqldump --single-transaction (no bloquea ni modifica nada).
#
# Uso:
#   PROD_HOST=... PROD_USER=... ./docker/seed/14_export_empresas_pruebas_prod.sh
#   PROD_HOST=... PROD_USER=... EMPRESAS="EM010,EM011" ./docker/seed/14_export_empresas_pruebas_prod.sh
#
# Variables opcionales: PROD_PORT (25060), PROD_DB (remmitancesystem), PATRON (PRUEBA),
#   EMPRESAS (lista de idEmpresa; si se da, ignora PATRON), PAUSA (segundos entre tablas, 5),
#   OUT_DIR (../db/pruebas_prod, FUERA del repo: el dump trae los passwords de los usuarios).
# El password se pide de forma interactiva (no queda en el historial).
#
# Salida en OUT_DIR:
#   empresas.tsv            idEmpresa, alias y nombre de las empresas exportadas (lo usa el script de carga)
#   resumen_usuarios.csv    un renglon por usuario, para abrir en Excel (SIN passwords)
#   <tabla>.sql             INSERT IGNORE de cada tabla, solo filas de esas empresas
set -euo pipefail

# Tabla -> columna de empresa. El orden es el de carga (padres primero).
TABLAS=(
  "empresas:idEmpresa"
  "empresa_remesadores:cod_empresa"
  "empresa_modulos_servicios:cod_empresa"
  "modulos_empresa:cod_empresa"
  "plantilla_empresa:id_empresa"
  "agentes_relacionados:cod_empresa"
  "agentes_permisos:cod_empresa"
  "agentes_paises:cod_empresa"
  "agentes_sucursales:cod_empresa"
  "agente_recibos:cod_empresa"
  "sucursal_recibos:cod_empresa"
  "empleados:cod_empresa"
  "notificacion_correo_empleado:cod_empresa"
  "usuarios:cod_empresa"
  "pm_usuarios_prospecto:cod_empresa"
)

: "${PROD_HOST:?Define PROD_HOST}"
: "${PROD_USER:?Define PROD_USER}"
PROD_PORT="${PROD_PORT:-25060}"
PROD_DB="${PROD_DB:-remmitancesystem}"
PATRON="${PATRON:-PRUEBA}"
EMPRESAS="${EMPRESAS:-}"
PAUSA="${PAUSA:-5}"
OUT_DIR="${OUT_DIR:-$(cd "$(dirname "$0")/../../.." && pwd)/db/pruebas_prod}"

[[ "$PATRON" =~ ^[A-Za-z0-9\ ]+$ ]] || { echo "PATRON solo admite letras, numeros y espacios"; exit 1; }
if [[ -n "$EMPRESAS" ]]; then
  [[ "$EMPRESAS" =~ ^[A-Za-z0-9]+(,[A-Za-z0-9]+)*$ ]] || { echo "EMPRESAS debe ser una lista como EM010,EM011"; exit 1; }
fi

read -r -s -p "Password de $PROD_USER@$PROD_HOST: " MYSQL_PWD; echo
export MYSQL_PWD

# Usa los clientes locales si existen; si no, los del contenedor compliance-mysql.
if command -v mysqldump >/dev/null 2>&1; then
  DUMP=(mysqldump); CLI=(mysql)
else
  DUMP=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD compliance-mysql mysqldump)
  CLI=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD compliance-mysql mysql)
fi
CONN=(-h "$PROD_HOST" -P "$PROD_PORT" -u "$PROD_USER" --default-character-set=utf8mb4)
consulta() { "${CLI[@]}" "${CONN[@]}" -N -B "$PROD_DB" -e "$1" < /dev/null; }

# 1) Empresas a exportar
if [[ -n "$EMPRESAS" ]]; then
  FILTRO="e.idEmpresa IN ('$(sed "s/,/','/g" <<< "$EMPRESAS")')"
else
  FILTRO="(UPPER(e.nombre) LIKE '%${PATRON^^}%' OR UPPER(IFNULL(e.alias,'')) LIKE '%${PATRON^^}%')"
fi
LISTA=$(consulta "
  SELECT e.idEmpresa, IFNULL(e.alias,''), e.nombre, e.status,
         (SELECT COUNT(*) FROM usuarios u WHERE u.cod_empresa = e.idEmpresa)
  FROM empresas e WHERE $FILTRO ORDER BY e.idEmpresa")
[[ -n "$LISTA" ]] || { echo "No hay empresas que cumplan: $FILTRO"; exit 1; }

echo; echo "Empresas encontradas en $PROD_DB:"
printf "  %-7s %-20s %-45s %-6s %s\n" idEmpresa alias nombre status usuarios
while IFS=$'\t' read -r id al nom st nu; do printf "  %-7s %-20s %-45s %-6s %s\n" "$id" "$al" "$nom" "$st" "$nu"; done <<< "$LISTA"
echo
read -r -p "Exportar estas empresas a $OUT_DIR? [s/N] " r
[[ "$r" == "s" || "$r" == "S" ]] || { echo "Cancelado."; exit 0; }

CODIGOS=$(cut -f1 <<< "$LISTA")
while read -r c; do [[ "$c" =~ ^[A-Za-z0-9]+$ ]] || { echo "idEmpresa inesperado: '$c'"; exit 1; }; done <<< "$CODIGOS"
IN_LISTA="'$(paste -sd, <<< "$CODIGOS" | sed "s/,/','/g")'"

mkdir -p "$OUT_DIR"
chmod 700 "$OUT_DIR"
cut -f1-3 <<< "$LISTA" > "$OUT_DIR/empresas.tsv"

# 2) Resumen para Excel (sin passwords). CSV con BOM UTF-8 para que Excel respete los acentos.
{
  printf '\xEF\xBB\xBF'
  echo '"idEmpresa","alias","empresa","usuario","id_perfil","perfil","status_usuario","cod_sucursal","cod_empleado","nombre_empleado","email","tipo_empleado","cod_agente","fecha_registro"'
  consulta "
    SELECT u.cod_empresa, IFNULL(e.alias,''), e.nombre, u.usuario, u.id_perfil, IFNULL(p.descripcion,''),
           u.status, IFNULL(u.cod_sucursal,''), u.cod_empleado,
           TRIM(CONCAT_WS(' ', em.nombre, em.apaterno, em.amaterno)), IFNULL(em.email,''),
           IFNULL(em.tipo_empleado,''), IFNULL(em.cod_agente,''), u.fecha_registro
    FROM usuarios u
    JOIN empresas e ON e.idEmpresa = u.cod_empresa
    LEFT JOIN empleados em ON em.cod_empresa = u.cod_empresa AND em.cod_empleado = u.cod_empleado
    LEFT JOIN cat_perfiles p ON p.id_perfil = u.id_perfil
    WHERE u.cod_empresa IN ($IN_LISTA)
    ORDER BY u.cod_empresa, u.usuario" |
  awk -F'\t' -v OFS=',' '{ for (i = 1; i <= NF; i++) { gsub(/"/, "\"\"", $i); $i = "\"" $i "\"" } print }'
} > "$OUT_DIR/resumen_usuarios.csv"
echo "  resumen_usuarios.csv: $(($(wc -l < "$OUT_DIR/resumen_usuarios.csv") - 1)) usuarios"

# 3) Datos de cada tabla, solo las filas de esas empresas
for par in "${TABLAS[@]}"; do
  t="${par%%:*}"; col="${par##*:}"; f="$OUT_DIR/$t.sql"
  existe=$(consulta "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$PROD_DB' AND table_name='$t'")
  if [[ "$existe" == "0" ]]; then echo "  ! $t no existe en $PROD_DB, se omite"; rm -f "$f"; continue; fi
  echo -n "  > $t ... "
  "${DUMP[@]}" "${CONN[@]}" \
    --single-transaction --quick --no-create-info --skip-triggers --complete-insert --insert-ignore \
    --set-gtid-purged=OFF --skip-add-locks --no-tablespaces \
    --where="\`$col\` IN ($IN_LISTA)" \
    "$PROD_DB" "$t" < /dev/null > "$f.tmp"
  mv "$f.tmp" "$f"
  echo "ok ($(consulta "SELECT COUNT(*) FROM \`$t\` WHERE \`$col\` IN ($IN_LISTA)") filas)"
  sleep "$PAUSA"
done
chmod 600 "$OUT_DIR"/*

echo
echo "Listo en $OUT_DIR"
echo "Revisar en Excel: $OUT_DIR/resumen_usuarios.csv"
echo "Cargar en local:  ./docker/seed/15_cargar_empresas_pruebas_local.sh"
