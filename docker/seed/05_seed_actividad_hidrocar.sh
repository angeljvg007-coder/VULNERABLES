#!/usr/bin/env bash
# Liga en la BD LOCAL las actividades economicas de PF (catalogo UIF, DB-0016) a EM003 PRUEBAS HIDROCAR (05_actividad_hidrocar.sql).
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/05_seed_actividad_hidrocar.sh            # cargar
#       ./docker/seed/05_seed_actividad_hidrocar.sh --rollback # quitar
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/05_rollback_actividad_hidrocar.sql"
  echo "Actividades economicas de EM003 eliminadas."
  exit 0
fi

# Prerrequisitos: EM003 existe (04_), DB-0016 aplicado y no se ha cargado ya.
existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM empresas WHERE idEmpresa = 'EM003'")
[[ "$existe" == "1" ]] || { echo "No existe EM003. Ejecuta 04_seed_empresa_hidrocar.sh primero."; exit 1; }
db16=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM cat_av_catalogo_item WHERE catalogo = 'ACTIVIDAD_ECONOMICA_PF'")
[[ "$db16" != "0" ]] || { echo "Falta DB/0016_av_catalogos_actividad_pf_pm.sql (catalogo ACTIVIDAD_ECONOMICA_PF)."; exit 1; }
cargado=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM actividad_empresa WHERE cod_empresa = 'EM003'")
[[ "$cargado" == "0" ]] || { echo "EM003 ya tiene actividades en actividad_empresa. Usa --rollback primero si quieres recargar."; exit 1; }

"${MYSQL[@]}" < "$DIR/05_actividad_hidrocar.sql"

"${MYSQL[@]}" -t -e "
SELECT a.cod_empresa, COUNT(*) AS actividades, SUM(b.status = 1) AS activas
  FROM actividad_empresa a JOIN cat_actividad_economica b ON b.cod_actividad = a.cod_actividad
 WHERE a.cod_empresa = 'EM003' GROUP BY a.cod_empresa;"
