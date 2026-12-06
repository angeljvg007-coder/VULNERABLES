#!/usr/bin/env bash
# Carga en la BD LOCAL una matriz de riesgo de prueba para las operaciones de Actividades Vulnerables de EM003
# HIDROCAR y niveles de prueba en sus catalogos de riesgo. Ver 13_matriz_riesgo_av.sql.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/13_seed_matriz_riesgo_av.sh            # cargar
#       ./docker/seed/13_seed_matriz_riesgo_av.sh --rollback # quitar
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/13_rollback_matriz_riesgo_av.sql"
  echo "Matriz AV de EM003 quitada y niveles de sus catalogos de riesgo regresados a 0."
  exit 0
fi

existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM cat_empresa_campos_riesgo WHERE cod_empresa = 'EM003' AND tipo_servicio = 'AV'")
[[ "$existe" == "0" ]] || { echo "EM003 ya tiene matriz AV. Usa --rollback primero si quieres recrearla."; exit 1; }

# El rollback regresa los niveles a 0; si alguien ya los configuro, no los pisa.
configurados=$("${MYSQL[@]}" -N -e "
SELECT (SELECT COUNT(*) FROM divisas_empresa WHERE cod_empresa = 'EM003' AND cod_divisa IN ('MXN', 'USD') AND id_nivel <> 0)
     + (SELECT COUNT(*) FROM identificaciones_empresa WHERE cod_empresa = 'EM003' AND id_nivel <> 0)
     + (SELECT COUNT(*) FROM estados_empresa WHERE cod_empresa = 'EM003' AND id_nivel <> 0)
     + (SELECT COUNT(*) FROM actividad_empresa WHERE cod_empresa = 'EM003' AND id_nivel <> 0)")
[[ "$configurados" == "0" ]] || { echo "EM003 ya tiene niveles distintos de 0 en sus catalogos de riesgo; no se cargan los de prueba."; exit 1; }

"${MYSQL[@]}" < "$DIR/13_matriz_riesgo_av.sql"

"${MYSQL[@]}" -t -e "
SELECT tipo_servicio, tipo_operacion, id_nivel, COUNT(*) AS campos, SUM(porcentaje) AS porcentaje
  FROM cat_empresa_campos_riesgo WHERE cod_empresa = 'EM003' GROUP BY tipo_servicio, tipo_operacion, id_nivel;"
