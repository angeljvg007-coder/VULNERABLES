#!/usr/bin/env bash
# Asigna en la BD LOCAL la plantilla de niveles de riesgo 1 (3 niveles) a EM001/EM002/EM003 (10_plantilla_empresa.sql).
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/10_seed_plantilla_empresa.sh            # asignar
#       ./docker/seed/10_seed_plantilla_empresa.sh --rollback # quitar la asignacion
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/10_rollback_plantilla_empresa.sql"
  echo "Plantilla de niveles de riesgo quitada de EM001/EM002/EM003."
  exit 0
fi

# Prerrequisitos: empresas, plantilla 1 con sus 3 niveles, y que no tengan plantilla asignada.
ok=$("${MYSQL[@]}" -N -e "SELECT
  (SELECT COUNT(*) FROM empresas WHERE idEmpresa IN ('EM001','EM002','EM003')) = 3
  AND (SELECT COUNT(*) FROM plantilla_nivel_riesgo WHERE id = 1 AND status = 1) = 1
  AND (SELECT COUNT(*) FROM plantilla_niveles WHERE id_plantilla = 1) = 3")
[[ "$ok" == "1" ]] || { echo "Faltan las empresas EM001-EM003 o la plantilla 1 (carga los catalogos de Prod)."; exit 1; }
existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM plantilla_empresa WHERE id_empresa IN ('EM001','EM002','EM003')")
[[ "$existe" == "0" ]] || { echo "EM001-EM003 ya tienen plantilla. Usa --rollback primero si quieres reasignarla."; exit 1; }

"${MYSQL[@]}" < "$DIR/10_plantilla_empresa.sql"

"${MYSQL[@]}" -t -e "
SELECT a.id_empresa, a.id_plantilla, p.nombre AS plantilla, n.id_nivel, n.nombre AS nivel, n.color, n.rango_inf, n.rango_sup
  FROM plantilla_empresa a
  JOIN plantilla_nivel_riesgo p ON p.id = a.id_plantilla
  JOIN plantilla_niveles n ON n.id_plantilla = a.id_plantilla
 WHERE a.id_empresa IN ('EM001','EM002','EM003') ORDER BY 1,4;"
