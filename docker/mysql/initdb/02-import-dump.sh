#!/bin/bash
# Importa /dump/ComplianceItech.sql corrigiendo al vuelo lo que impide cargarlo en un servidor nuevo:
#  - CREATE DATABASE con comillas dobles ("compliancedb") -> backticks
#  - Bloque SET @@GLOBAL.GTID_PURGED (multilinea) -> se elimina
# El archivo original no se modifica.
set -euo pipefail

DUMP=/dump/ComplianceItech.sql
if [ ! -s "$DUMP" ]; then
  echo "[import] ERROR: no se encontro el dump en $DUMP (revisa LOCAL_DB_DUMP)" >&2
  exit 1
fi

echo "[import] Importando $DUMP ..."
sed -e 's/CREATE DATABASE  *IF NOT EXISTS "\([^"]*\)"/CREATE DATABASE IF NOT EXISTS `\1`/' \
    -e '/SET @@GLOBAL.GTID_PURGED/,/;[[:space:]]*$/d' \
    "$DUMP" \
  | mysql --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" --default-character-set=utf8mb4

echo "[import] Otorgando permisos a '${MYSQL_USER}' ..."
mysql --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" <<SQL
GRANT ALL PRIVILEGES ON \`compliancedb\`.* TO '${MYSQL_USER}'@'%';
FLUSH PRIVILEGES;
SQL
echo "[import] Listo."
