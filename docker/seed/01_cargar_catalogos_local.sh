#!/usr/bin/env bash
# Carga en la BD LOCAL (contenedor compliance-mysql) los .sql exportados por 00_export_catalogos_prod.sh.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local.
#
# Uso: ./docker/seed/01_cargar_catalogos_local.sh <grupo> [<grupo> ...]
# Los INSERT son INSERT IGNORE, asi que re-cargar un grupo no duplica ni falla.
set -euo pipefail

LOCAL_DB_ROOT_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}"
IN_DIR="${IN_DIR:-$(cd "$(dirname "$0")/../../.." && pwd)/db/catalogos}"
[[ $# -gt 0 ]] || { echo "Uso: $0 <grupo> [...]  (grupos exportados: $(ls "$IN_DIR" 2>/dev/null | tr '\n' ' '))"; exit 1; }

MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="$LOCAL_DB_ROOT_PWD" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

for g in "$@"; do
  [[ "$g" != "recibos" ]] || { echo "El grupo 'recibos' es solo de referencia (cod_empresa de Prod); no se carga."; continue; }
  shopt -s nullglob; archivos=("$IN_DIR/$g"/*.sql); shopt -u nullglob
  [[ ${#archivos[@]} -gt 0 ]] || { echo "Sin archivos en $IN_DIR/$g"; continue; }
  echo "Grupo '$g':"
  for f in "${archivos[@]}"; do
    t=$(basename "$f" .sql)
    # FK desactivadas solo en esta sesion: permite cargar en cualquier orden.
    { echo "SET FOREIGN_KEY_CHECKS=0;"; cat "$f"; echo "SET FOREIGN_KEY_CHECKS=1;"; } | "${MYSQL[@]}"
    echo "  $t: $("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM \`$t\`") filas"
  done
done
